/**
 * Work Item Service
 *
 * Core service for work item (ticket/task/issue) management including:
 * - CRUD with tenant isolation
 * - Key generation (PROJ-123)
 * - State transitions with validation
 * - Subtasks and checklist management
 */

import { prisma, Prisma } from '@kameleon/db';
import type { WorkItemLinkType } from '@kameleon/db';
import { TRPCError } from '@trpc/server';
import { AuditContext, audit } from '../helpers/audit.helper';
import { projectService } from './project.service';

// ================================
// Types
// ================================

export interface CreateWorkItemInput {
  tenantId: string;
  projectId: string;
  typeId: string;
  stateId?: string;
  containerId?: string;
  title: string;
  description?: string;
  priority?: number;
  assigneeId?: string;
  reporterId?: string;
  estimateMinutes?: number;
  dueDate?: Date;
  orderIndex?: number;
}

export interface UpdateWorkItemInput {
  workItemId: string;
  tenantId: string;
  title?: string;
  description?: string | null;
  typeId?: string;
  stateId?: string;
  priority?: number;
  containerId?: string | null;
  assigneeId?: string | null;
  estimateMinutes?: number | null;
  dueDate?: Date | null;
  orderIndex?: number;
}

export interface ListWorkItemsInput {
  tenantId: string;
  projectId: string;
  containerId?: string | null;
  typeId?: string;
  stateId?: string;
  assigneeId?: string;
  search?: string;
  includeArchived?: boolean;
  limit?: number;
  offset?: number;
}

export interface TransitionWorkItemInput {
  workItemId: string;
  tenantId: string;
  toStateId: string;
}

export interface AddTaskInput {
  workItemId: string;
  title: string;
}

export interface AddLinkInput {
  fromWorkItemId: string;
  toWorkItemId: string;
  linkType: WorkItemLinkType;
  createdById?: string;
}

// ================================
// Service
// ================================

export const workItemService = {
  /**
   * Create a new work item
   */
  async create(input: CreateWorkItemInput, auditCtx?: AuditContext) {
    // Verify project belongs to tenant
    const project = await prisma.project.findFirst({
      where: { id: input.projectId, tenantId: input.tenantId },
    });

    if (!project) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Project not found',
      });
    }

    // Get workflow's initial state for this type
    const workItemType = await prisma.workItemType.findUnique({
      where: { id: input.typeId },
      include: {
        workflow: {
          include: {
            states: { where: { isInitial: true }, take: 1 },
          },
        },
      },
    });

    if (!workItemType) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Work item type not found',
      });
    }

    let initialState = workItemType.workflow?.states[0];

    // Fallback: if type has no workflow, use global Default Kanban
    if (!initialState) {
      const defaultWorkflow = await prisma.workflow.findFirst({
        where: { tenantId: null, name: 'Default Kanban' },
        include: { states: { where: { isInitial: true }, take: 1 } },
      });
      initialState = defaultWorkflow?.states[0];
    }

    if (!initialState) {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message:
          'No initial workflow state found. Please configure a workflow with an initial state.',
      });
    }

    // Use provided stateId if valid, otherwise use initialState
    let targetStateId = initialState.id;
    if (input.stateId) {
      // Validate the provided stateId exists in any workflow (global or type-specific)
      const providedState = await prisma.workflowState.findUnique({
        where: { id: input.stateId },
      });
      if (providedState) {
        targetStateId = providedState.id;
      }
    }

    // Generate key
    const key = await projectService.getNextKey(input.projectId);

    const workItem = await prisma.workItem.create({
      data: {
        projectId: input.projectId,
        typeId: input.typeId,
        stateId: targetStateId,
        containerId: input.containerId,
        key,
        title: input.title,
        description: input.description,
        priority: input.priority ?? 2,
        orderIndex: input.orderIndex ?? 0,
        assigneeId: input.assigneeId,
        reporterId: input.reporterId,
        estimateMinutes: input.estimateMinutes,
        dueDate: input.dueDate,
      },
      include: this.getDefaultIncludes(),
    });

    // Add reporter as watcher
    if (input.reporterId) {
      await prisma.workItemWatcher
        .create({
          data: {
            workItemId: workItem.id,
            userId: input.reporterId,
          },
        })
        .catch(() => {}); // Ignore if already exists
    }

    if (auditCtx) {
      await audit(auditCtx, 'workitem.created', 'work_item', workItem.id, null, {
        key: workItem.key,
        title: workItem.title,
      });
    }

    return workItem;
  },

  /**
   * Get work item by ID
   */
  async getById(workItemId: string, tenantId: string) {
    return prisma.workItem.findFirst({
      where: {
        id: workItemId,
        project: { tenantId },
      },
      include: this.getDefaultIncludes(),
    });
  },

  /**
   * Get work item by key (e.g., PROJ-123)
   */
  async getByKey(key: string, projectId: string, tenantId: string) {
    return prisma.workItem.findFirst({
      where: {
        key,
        projectId,
        project: { tenantId },
      },
      include: this.getDefaultIncludes(),
    });
  },

  /**
   * List work items with filters
   */
  async list(input: ListWorkItemsInput) {
    const where: Prisma.WorkItemWhereInput = {
      projectId: input.projectId,
      project: { tenantId: input.tenantId },
      // Filter archived: by default exclude, include if flag set
      ...(input.includeArchived ? {} : { archivedAt: null }),
      ...(input.containerId !== undefined && { containerId: input.containerId }),
      ...(input.typeId && { typeId: input.typeId }),
      ...(input.stateId && { stateId: input.stateId }),
      ...(input.assigneeId && { assigneeId: input.assigneeId }),
      ...(input.search && {
        OR: [
          { title: { contains: input.search, mode: 'insensitive' as const } },
          { key: { contains: input.search, mode: 'insensitive' as const } },
          { description: { contains: input.search, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [workItems, total] = await Promise.all([
      prisma.workItem.findMany({
        where,
        include: {
          type: { select: { id: true, name: true, color: true, icon: true } },
          state: { select: { id: true, name: true, category: true, color: true } },
          assignee: { select: { id: true, name: true, email: true, avatarUrl: true } },
          container: { select: { id: true, name: true, containerType: true } },
          _count: { select: { tasks: true, comments: true, attachments: true } },
        },
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
        take: input.limit || 50,
        skip: input.offset || 0,
      }),
      prisma.workItem.count({ where }),
    ]);

    // Map to include archivedAt field
    const workItemsWithArchived = workItems.map((item) => ({
      ...item,
      archivedAt: (item as any).archivedAt || null,
    }));

    return { workItems: workItemsWithArchived, total };
  },

  /**
   * Get work items assigned to a specific user across all projects
   * Used for dashboard "My Assigned Items" widget
   */
  async myAssignedItems(userId: string, tenantId: string, limit: number = 5) {
    const workItems = await prisma.workItem.findMany({
      where: {
        assigneeId: userId,
        project: { tenantId },
        archivedAt: null, // Exclude archived items
      },
      include: {
        type: { select: { id: true, name: true, color: true, icon: true } },
        state: { select: { id: true, name: true, category: true, color: true } },
        project: { select: { id: true, name: true, codePrefix: true } },
        _count: { select: { tasks: true, comments: true, attachments: true } },
      },
      orderBy: [{ priority: 'desc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
      take: limit,
    });

    return { workItems, total: workItems.length };
  },

  /**
   * Update work item
   */
  async update(input: UpdateWorkItemInput, auditCtx?: AuditContext) {
    const existing = await this.getById(input.workItemId, input.tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Work item not found',
      });
    }

    const workItem = await prisma.workItem.update({
      where: { id: input.workItemId },
      data: {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.typeId !== undefined && { typeId: input.typeId }),
        ...(input.stateId !== undefined && { stateId: input.stateId }),
        ...(input.priority !== undefined && { priority: input.priority }),
        ...(input.containerId !== undefined && { containerId: input.containerId }),
        ...(input.assigneeId !== undefined && { assigneeId: input.assigneeId }),
        ...(input.estimateMinutes !== undefined && { estimateMinutes: input.estimateMinutes }),
        ...(input.dueDate !== undefined && { dueDate: input.dueDate }),
        ...(input.orderIndex !== undefined && { orderIndex: input.orderIndex }),
      },
      include: this.getDefaultIncludes(),
    });

    if (auditCtx) {
      await audit(auditCtx, 'workitem.updated', 'work_item', workItem.id, existing, workItem);
    }

    return workItem;
  },

  /**
   * Transition work item to new state
   */
  async transition(input: TransitionWorkItemInput, auditCtx?: AuditContext) {
    const workItem = await this.getById(input.workItemId, input.tenantId);

    if (!workItem) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Work item not found',
      });
    }

    const toState = await prisma.workflowState.findUnique({
      where: { id: input.toStateId },
    });

    if (!toState) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Target state not found',
      });
    }

    const updates: Prisma.WorkItemUpdateInput = {
      state: { connect: { id: input.toStateId } },
    };

    if ((toState.category === 'done' || toState.category === 'cancelled') && !workItem.resolvedAt) {
      updates.resolvedAt = new Date();
    }

    const updated = await prisma.workItem.update({
      where: { id: input.workItemId },
      data: updates,
      include: this.getDefaultIncludes(),
    });

    if (auditCtx) {
      await audit(
        auditCtx,
        'workitem.transitioned',
        'work_item',
        input.workItemId,
        { fromState: workItem.state.name },
        { toState: toState.name }
      );
    }

    return updated;
  },

  /**
   * Delete work item (permanent)
   * Note: WorkItem model doesn't have soft delete - this is a hard delete
   */
  async delete(workItemId: string, tenantId: string, auditCtx?: AuditContext): Promise<void> {
    const existing = await this.getById(workItemId, tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Work item not found',
      });
    }

    // Audit before deletion
    if (auditCtx) {
      await audit(
        auditCtx,
        'workitem.deleted',
        'work_item',
        existing.id,
        { key: existing.key, title: existing.title },
        null
      );
    }

    // Hard delete - cascades to tasks, links, watchers, comments, attachments
    await prisma.workItem.delete({
      where: { id: workItemId },
    });
  },

  // ================================
  // Subtasks / Checklist
  // ================================

  async addTask(input: AddTaskInput) {
    const maxOrder = await prisma.workItemTask.aggregate({
      where: { workItemId: input.workItemId },
      _max: { orderIndex: true },
    });

    return prisma.workItemTask.create({
      data: {
        workItemId: input.workItemId,
        title: input.title,
        orderIndex: (maxOrder._max.orderIndex || 0) + 1,
      },
    });
  },

  async toggleTask(taskId: string, isDone: boolean) {
    return prisma.workItemTask.update({
      where: { id: taskId },
      data: { isDone },
    });
  },

  async removeTask(taskId: string) {
    return prisma.workItemTask.delete({
      where: { id: taskId },
    });
  },

  async listTasks(workItemId: string) {
    return prisma.workItemTask.findMany({
      where: { workItemId },
      orderBy: { orderIndex: 'asc' },
    });
  },

  // ================================
  // Links / Dependencies
  // ================================

  async addLink(input: AddLinkInput) {
    // Check for cycles in blocks relationship
    if (input.linkType === 'blocks') {
      const wouldCycle = await this.checkBlocksCycle(input.fromWorkItemId, input.toWorkItemId);
      if (wouldCycle) {
        throw new TRPCError({
          code: 'PRECONDITION_FAILED',
          message: 'This link would create a circular dependency',
        });
      }
    }

    return prisma.workItemLink.create({
      data: {
        fromItemId: input.fromWorkItemId,
        toItemId: input.toWorkItemId,
        linkType: input.linkType,
      },
    });
  },

  async removeLink(linkId: string) {
    return prisma.workItemLink.delete({
      where: { id: linkId },
    });
  },

  async listLinks(workItemId: string) {
    const [linksFrom, linksTo] = await Promise.all([
      prisma.workItemLink.findMany({
        where: { fromItemId: workItemId },
        include: {
          toItem: { select: { id: true, key: true, title: true } },
        },
      }),
      prisma.workItemLink.findMany({
        where: { toItemId: workItemId },
        include: {
          fromItem: { select: { id: true, key: true, title: true } },
        },
      }),
    ]);

    return { linksFrom, linksTo };
  },

  // ================================
  // Watchers
  // ================================

  async addWatcher(workItemId: string, userId: string) {
    return prisma.workItemWatcher
      .create({
        data: { workItemId, userId },
      })
      .catch(() => null); // Ignore if already watching
  },

  async removeWatcher(workItemId: string, userId: string) {
    return prisma.workItemWatcher.deleteMany({
      where: { workItemId, userId },
    });
  },

  async listWatchers(workItemId: string) {
    return prisma.workItemWatcher.findMany({
      where: { workItemId },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true } },
      },
    });
  },

  // ================================
  // Helpers
  // ================================

  getDefaultIncludes() {
    return {
      type: { select: { id: true, name: true, color: true, icon: true, workflowId: true } },
      state: { select: { id: true, name: true, category: true, color: true } },
      assignee: { select: { id: true, name: true, email: true, avatarUrl: true } },
      reporter: { select: { id: true, name: true, email: true } },
      container: { select: { id: true, name: true, containerType: true } },
      tasks: { orderBy: { orderIndex: 'asc' as const } },
      _count: { select: { comments: true, attachments: true, watchers: true } },
    };
  },

  async checkBlocksCycle(fromId: string, toId: string): Promise<boolean> {
    // Simple cycle detection using BFS
    const visited = new Set<string>();
    const queue = [toId];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current === fromId) return true;
      if (visited.has(current)) continue;
      visited.add(current);

      const links = await prisma.workItemLink.findMany({
        where: { fromItemId: current, linkType: 'blocks' },
        select: { toItemId: true },
      });

      queue.push(...links.map((l) => l.toItemId));
    }

    return false;
  },

  /**
   * Update logged minutes (called after time entry approval)
   */
  async updateLoggedMinutes(workItemId: string) {
    const result = await prisma.timeEntry.aggregate({
      where: {
        workItemId,
        status: { in: ['approved', 'locked'] },
      },
      _sum: { durationMinutes: true },
    });

    await prisma.workItem.update({
      where: { id: workItemId },
      data: { loggedMinutes: result._sum.durationMinutes || 0 },
    });
  },

  /**
   * Archive a work item (soft delete)
   */
  async archive(workItemId: string, tenantId: string, auditCtx?: AuditContext) {
    const existing = await this.getById(workItemId, tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Work item not found',
      });
    }

    const workItem = await prisma.workItem.update({
      where: { id: workItemId },
      data: { archivedAt: new Date() },
      include: this.getDefaultIncludes(),
    });

    if (auditCtx) {
      await audit(auditCtx, 'workitem.archived', 'work_item', workItem.id, null, {
        key: workItem.key,
        title: workItem.title,
      });
    }

    return workItem;
  },

  /**
   * Restore an archived work item
   */
  async restore(workItemId: string, tenantId: string, auditCtx?: AuditContext) {
    const existing = await this.getById(workItemId, tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Work item not found',
      });
    }

    const workItem = await prisma.workItem.update({
      where: { id: workItemId },
      data: { archivedAt: null },
      include: this.getDefaultIncludes(),
    });

    if (auditCtx) {
      await audit(auditCtx, 'workitem.restored', 'work_item', workItem.id, null, {
        key: workItem.key,
        title: workItem.title,
      });
    }

    return workItem;
  },

  /**
   * Get available work item types and workflow states for a project
   * Types come from the project's methodology, states from the default workflow
   */
  async getProjectWorkflowConfig(projectId: string, tenantId: string) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, tenantId },
      include: {
        methodology: {
          include: {
            workItemTypes: {
              include: {
                workItemType: {
                  select: { id: true, name: true, color: true, icon: true },
                },
              },
            },
            defaultWorkflow: {
              include: {
                states: {
                  select: { id: true, name: true, category: true, color: true },
                  orderBy: { orderIndex: 'asc' },
                },
              },
            },
          },
        },
      },
    });

    if (!project) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Project not found',
      });
    }

    // Get types from methodology or global types
    let types = project.methodology?.workItemTypes.map((t) => t.workItemType) || [];

    if (types.length === 0) {
      // Fallback to global types
      types = await prisma.workItemType.findMany({
        where: { tenantId: null },
        select: { id: true, name: true, color: true, icon: true },
      });
    }

    // Get states from methodology's default workflow or global workflow
    let states = project.methodology?.defaultWorkflow?.states || [];

    if (states.length === 0) {
      // Fallback to global Default Kanban workflow
      const defaultWorkflow = await prisma.workflow.findFirst({
        where: { tenantId: null, name: 'Default Kanban' },
        include: {
          states: {
            select: { id: true, name: true, category: true, color: true },
            orderBy: { orderIndex: 'asc' },
          },
        },
      });
      states = defaultWorkflow?.states || [];
    }

    return { types, states };
  },
};

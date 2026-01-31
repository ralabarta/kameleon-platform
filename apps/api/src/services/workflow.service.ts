/**
 * Workflow Service
 *
 * Manages workflow definitions, states, and transitions.
 */

import { prisma } from '@kameleon/db';
import { TRPCError } from '@trpc/server';
import type { WorkItemStateCategory } from '@kameleon/db';

// ================================
// Types
// ================================

export interface CreateWorkflowInput {
  tenantId?: string;
  name: string;
  description?: string;
  isSystem?: boolean;
}

export interface CreateWorkflowStateInput {
  workflowId: string;
  name: string;
  category: WorkItemStateCategory;
  isInitial?: boolean;
  isTerminal?: boolean;
  color?: string;
}

export interface CreateTransitionInput {
  workflowId: string;
  fromStateId: string;
  toStateId: string;
  name?: string;
  permissionKey?: string;
}

// ================================
// Service
// ================================

export const workflowService = {
  /**
   * Create a new workflow
   */
  async create(input: CreateWorkflowInput) {
    // Check name uniqueness
    const existing = await prisma.workflow.findFirst({
      where: {
        tenantId: input.tenantId || null,
        name: input.name,
      },
    });

    if (existing) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: `Workflow "${input.name}" already exists`,
      });
    }

    return prisma.workflow.create({
      data: {
        tenantId: input.tenantId,
        name: input.name,
        description: input.description,
        isSystem: input.isSystem || false,
      },
      include: {
        states: { orderBy: { orderIndex: 'asc' } },
        transitions: true,
      },
    });
  },

  /**
   * Get workflow by ID
   */
  async getById(workflowId: string) {
    return prisma.workflow.findUnique({
      where: { id: workflowId },
      include: {
        states: { orderBy: { orderIndex: 'asc' } },
        transitions: {
          include: {
            fromState: { select: { id: true, name: true } },
            toState: { select: { id: true, name: true } },
          },
        },
      },
    });
  },

  /**
   * List workflows for a tenant (including global)
   */
  async list(tenantId?: string) {
    return prisma.workflow.findMany({
      where: {
        OR: [
          { tenantId: null }, // Global workflows
          { tenantId }, // Tenant-specific
        ],
      },
      include: {
        states: { orderBy: { orderIndex: 'asc' } },
        _count: { select: { workItemTypes: true } },
      },
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    });
  },

  /**
   * Add state to workflow
   */
  async addState(input: CreateWorkflowStateInput) {
    const maxOrder = await prisma.workflowState.aggregate({
      where: { workflowId: input.workflowId },
      _max: { orderIndex: true },
    });

    if (input.isInitial) {
      await prisma.workflowState.updateMany({
        where: { workflowId: input.workflowId, isInitial: true },
        data: { isInitial: false },
      });
    }

    const newState = await prisma.workflowState.create({
      data: {
        workflowId: input.workflowId,
        name: input.name,
        category: input.category,
        isInitial: input.isInitial || false,
        isTerminal: input.isTerminal || false,
        color: input.color,
        orderIndex: (maxOrder._max.orderIndex || 0) + 1,
      },
    });

    const existingStates = await prisma.workflowState.findMany({
      where: { workflowId: input.workflowId, id: { not: newState.id } },
    });

    if (existingStates.length > 0) {
      const transitions: Array<{
        workflowId: string;
        fromStateId: string;
        toStateId: string;
        name: string;
      }> = [];

      for (const state of existingStates) {
        transitions.push({
          workflowId: input.workflowId,
          fromStateId: state.id,
          toStateId: newState.id,
          name: `${state.name} → ${newState.name}`,
        });
        transitions.push({
          workflowId: input.workflowId,
          fromStateId: newState.id,
          toStateId: state.id,
          name: `${newState.name} → ${state.name}`,
        });
      }

      await prisma.workflowTransition.createMany({
        data: transitions,
      });
    }

    return newState;
  },

  /**
   * Update state
   */
  async updateState(stateId: string, data: Partial<CreateWorkflowStateInput>) {
    const state = await prisma.workflowState.findUnique({
      where: { id: stateId },
    });

    if (!state) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'State not found',
      });
    }

    // If setting as initial, unset others
    if (data.isInitial) {
      await prisma.workflowState.updateMany({
        where: { workflowId: state.workflowId, isInitial: true, NOT: { id: stateId } },
        data: { isInitial: false },
      });
    }

    return prisma.workflowState.update({
      where: { id: stateId },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.category && { category: data.category }),
        ...(data.isInitial !== undefined && { isInitial: data.isInitial }),
        ...(data.isTerminal !== undefined && { isTerminal: data.isTerminal }),
        ...(data.color !== undefined && { color: data.color }),
      },
    });
  },

  /**
   * Delete state (if not in use)
   */
  async deleteState(stateId: string) {
    const state = await prisma.workflowState.findUnique({
      where: { id: stateId },
      include: { _count: { select: { workItems: true } } },
    });

    if (!state) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'State not found',
      });
    }

    if (state._count.workItems > 0) {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Cannot delete state with work items. Move them first.',
      });
    }

    // Delete transitions involving this state
    await prisma.workflowTransition.deleteMany({
      where: {
        OR: [{ fromStateId: stateId }, { toStateId: stateId }],
      },
    });

    return prisma.workflowState.delete({
      where: { id: stateId },
    });
  },

  /**
   * Add transition between states
   */
  async addTransition(input: CreateTransitionInput) {
    // Validate states belong to workflow
    const [fromState, toState] = await Promise.all([
      prisma.workflowState.findFirst({
        where: { id: input.fromStateId, workflowId: input.workflowId },
      }),
      prisma.workflowState.findFirst({
        where: { id: input.toStateId, workflowId: input.workflowId },
      }),
    ]);

    if (!fromState || !toState) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'States must belong to the same workflow',
      });
    }

    // Check for duplicate
    const existing = await prisma.workflowTransition.findFirst({
      where: {
        workflowId: input.workflowId,
        fromStateId: input.fromStateId,
        toStateId: input.toStateId,
      },
    });

    if (existing) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: 'This transition already exists',
      });
    }

    return prisma.workflowTransition.create({
      data: {
        workflowId: input.workflowId,
        fromStateId: input.fromStateId,
        toStateId: input.toStateId,
        name: input.name,
        permissionKey: input.permissionKey,
      },
      include: {
        fromState: { select: { id: true, name: true } },
        toState: { select: { id: true, name: true } },
      },
    });
  },

  /**
   * Delete transition
   */
  async deleteTransition(transitionId: string) {
    return prisma.workflowTransition.delete({
      where: { id: transitionId },
    });
  },

  /**
   * Get available transitions from a state
   */
  async getAvailableTransitions(stateId: string) {
    return prisma.workflowTransition.findMany({
      where: { fromStateId: stateId },
      include: {
        toState: { select: { id: true, name: true, category: true, color: true } },
      },
    });
  },

  /**
   * Duplicate a workflow (for tenant customization)
   */
  async duplicate(workflowId: string, tenantId: string, newName: string) {
    const source = await this.getById(workflowId);

    if (!source) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Workflow not found',
      });
    }

    // Create new workflow
    const newWorkflow = await prisma.workflow.create({
      data: {
        tenantId,
        name: newName,
        description: source.description,
        isSystem: false,
      },
    });

    // Copy states
    const stateMap = new Map<string, string>();

    for (const state of source.states) {
      const newState = await prisma.workflowState.create({
        data: {
          workflowId: newWorkflow.id,
          name: state.name,
          category: state.category,
          orderIndex: state.orderIndex,
          isInitial: state.isInitial,
          isTerminal: state.isTerminal,
          color: state.color,
        },
      });
      stateMap.set(state.id, newState.id);
    }

    // Copy transitions
    for (const transition of source.transitions) {
      await prisma.workflowTransition.create({
        data: {
          workflowId: newWorkflow.id,
          fromStateId: stateMap.get(transition.fromStateId)!,
          toStateId: stateMap.get(transition.toStateId)!,
          name: transition.name,
          permissionKey: transition.permissionKey,
        },
      });
    }

    return this.getById(newWorkflow.id);
  },

  /**
   * Update workflow
   */
  async update(input: { workflowId: string; name?: string; description?: string | null }) {
    return prisma.workflow.update({
      where: { id: input.workflowId },
      data: {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.description !== undefined && { description: input.description }),
      },
    });
  },

  /**
   * Delete workflow
   */
  async delete(workflowId: string): Promise<void> {
    const workflow = await this.getById(workflowId);
    if (!workflow) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' });
    }
    if (workflow.isSystem) {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'Cannot delete system workflows' });
    }
    await prisma.workflow.delete({ where: { id: workflowId } });
  },

  /**
   * List work item types (global + tenant, deduplicated by name)
   * Tenant-specific types override global types with the same name
   */
  async listWorkItemTypes(tenantId?: string) {
    const allTypes = await prisma.workItemType.findMany({
      where: {
        OR: [{ tenantId: null }, { tenantId }],
      },
      include: {
        workflow: { select: { id: true, name: true } },
      },
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    });

    // Deduplicate: tenant-specific types take precedence over global types
    const typesByName = new Map<string, (typeof allTypes)[number]>();
    for (const type of allTypes) {
      const existing = typesByName.get(type.name);
      // Prefer tenant-specific (tenantId !== null) over global (tenantId === null)
      if (!existing || (existing.tenantId === null && type.tenantId !== null)) {
        typesByName.set(type.name, type);
      }
    }

    return Array.from(typesByName.values()).sort((a, b) => a.name.localeCompare(b.name));
  },

  /**
   * Create work item type
   */
  async createWorkItemType(input: {
    tenantId: string;
    name: string;
    icon?: string;
    color?: string;
    workflowId?: string;
  }) {
    return prisma.workItemType.create({
      data: {
        tenantId: input.tenantId,
        name: input.name,
        icon: input.icon,
        color: input.color,
        workflowId: input.workflowId,
      },
      include: {
        workflow: { select: { id: true, name: true } },
      },
    });
  },

  async generateAllTransitions(workflowId: string) {
    const workflow = await this.getById(workflowId);
    if (!workflow) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' });
    }

    await prisma.workflowTransition.deleteMany({
      where: { workflowId },
    });

    const states = workflow.states;
    const transitions: Array<{
      workflowId: string;
      fromStateId: string;
      toStateId: string;
      name: string;
    }> = [];

    for (const fromState of states) {
      for (const toState of states) {
        if (fromState.id !== toState.id) {
          transitions.push({
            workflowId,
            fromStateId: fromState.id,
            toStateId: toState.id,
            name: `${fromState.name} → ${toState.name}`,
          });
        }
      }
    }

    if (transitions.length > 0) {
      await prisma.workflowTransition.createMany({
        data: transitions,
      });
    }

    return this.getById(workflowId);
  },

  async syncTransitionsWithStates(workflowId: string) {
    const workflow = await this.getById(workflowId);
    if (!workflow) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' });
    }

    const existingTransitions = workflow.transitions;
    const states = workflow.states;
    const stateIds = new Set(states.map((s) => s.id));

    const transitionsToDelete = existingTransitions.filter(
      (t) => !stateIds.has(t.fromStateId) || !stateIds.has(t.toStateId)
    );

    if (transitionsToDelete.length > 0) {
      await prisma.workflowTransition.deleteMany({
        where: { id: { in: transitionsToDelete.map((t) => t.id) } },
      });
    }

    const existingPairs = new Set(
      existingTransitions.map((t) => `${t.fromStateId}:${t.toStateId}`)
    );

    const newTransitions: Array<{
      workflowId: string;
      fromStateId: string;
      toStateId: string;
      name: string;
    }> = [];

    for (const fromState of states) {
      for (const toState of states) {
        if (fromState.id !== toState.id) {
          const key = `${fromState.id}:${toState.id}`;
          if (!existingPairs.has(key)) {
            newTransitions.push({
              workflowId,
              fromStateId: fromState.id,
              toStateId: toState.id,
              name: `${fromState.name} → ${toState.name}`,
            });
          }
        }
      }
    }

    if (newTransitions.length > 0) {
      await prisma.workflowTransition.createMany({
        data: newTransitions,
      });
    }

    return this.getById(workflowId);
  },

  async reorderStates(workflowId: string, stateIds: string[]) {
    const workflow = await this.getById(workflowId);
    if (!workflow) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Workflow not found' });
    }

    const updates = stateIds.map((id, index) =>
      prisma.workflowState.update({
        where: { id },
        data: { orderIndex: index },
      })
    );

    await prisma.$transaction(updates);
    return this.getById(workflowId);
  },
};

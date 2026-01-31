/**
 * Container Service
 *
 * Manages containers (phases, sprints, epics, columns) for projects.
 */

import { prisma, Prisma, ContainerType } from '@kameleon/db';
import { TRPCError } from '@trpc/server';
import { AuditContext, audit } from '../helpers/audit.helper';

// ================================
// Types
// ================================

export interface CreateContainerInput {
  projectId: string;
  parentId?: string;
  containerType: ContainerType;
  name: string;
  description?: string;
  startPlan?: Date;
  endPlan?: Date;
}

export interface UpdateContainerInput {
  containerId: string;
  name?: string;
  description?: string | null;
  isClosed?: boolean;
  startPlan?: Date | null;
  endPlan?: Date | null;
  startActual?: Date | null;
  endActual?: Date | null;
}

export interface ListContainersInput {
  projectId: string;
  containerType?: ContainerType;
  parentId?: string | null;
  isClosed?: boolean;
}

export interface ReorderContainersInput {
  projectId: string;
  containerIds: string[];
}

// ================================
// Service
// ================================

export const containerService = {
  /**
   * Create a new container
   */
  async create(
    input: CreateContainerInput,
    auditCtx?: AuditContext
  ) {
    // Get max order index for siblings
    const maxOrder = await prisma.container.aggregate({
      where: {
        projectId: input.projectId,
        parentId: input.parentId || null,
      },
      _max: { orderIndex: true },
    });

    const container = await prisma.container.create({
      data: {
        projectId: input.projectId,
        parentId: input.parentId,
        containerType: input.containerType,
        name: input.name,
        description: input.description,
        startPlan: input.startPlan,
        endPlan: input.endPlan,
        orderIndex: (maxOrder._max.orderIndex || 0) + 1,
      },
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { workItems: true, children: true } },
      },
    });

    if (auditCtx) {
      await audit(auditCtx, 'container.created', 'container', container.id, null, { name: container.name, containerType: container.containerType });
    }

    return container;
  },

  /**
   * Get container by ID
   */
  async getById(containerId: string) {
    return prisma.container.findFirst({
      where: { id: containerId },
      include: {
        parent: { select: { id: true, name: true } },
        children: { 
          orderBy: { orderIndex: 'asc' },
          select: { id: true, name: true, containerType: true, isClosed: true }
        },
        _count: { select: { workItems: true, children: true } },
      },
    });
  },

  /**
   * List containers for a project
   */
  async list(input: ListContainersInput) {
    const where: Prisma.ContainerWhereInput = {
      projectId: input.projectId,
      ...(input.containerType && { containerType: input.containerType }),
      ...(input.isClosed !== undefined && { isClosed: input.isClosed }),
      ...(input.parentId !== undefined && { parentId: input.parentId }),
    };

    return prisma.container.findMany({
      where,
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { workItems: true, children: true } },
      },
      orderBy: { orderIndex: 'asc' },
    });
  },

  /**
   * Get container tree (hierarchical)
   */
  async getTree(projectId: string) {
    const containers = await prisma.container.findMany({
      where: { projectId },
      include: {
        _count: { select: { workItems: true } },
      },
      orderBy: { orderIndex: 'asc' },
    });

    // Build tree structure
    const containerMap = new Map(containers.map(c => [c.id, { ...c, children: [] as typeof containers }]));
    const roots: typeof containers = [];

    for (const container of containers) {
      if (container.parentId && containerMap.has(container.parentId)) {
        containerMap.get(container.parentId)!.children.push(containerMap.get(container.id)!);
      } else {
        roots.push(containerMap.get(container.id)!);
      }
    }

    return roots;
  },

  /**
   * Update container
   */
  async update(input: UpdateContainerInput, auditCtx?: AuditContext) {
    const existing = await this.getById(input.containerId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Container not found',
      });
    }

    const container = await prisma.container.update({
      where: { id: input.containerId },
      data: {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.isClosed !== undefined && { isClosed: input.isClosed }),
        ...(input.startPlan !== undefined && { startPlan: input.startPlan }),
        ...(input.endPlan !== undefined && { endPlan: input.endPlan }),
        ...(input.startActual !== undefined && { startActual: input.startActual }),
        ...(input.endActual !== undefined && { endActual: input.endActual }),
      },
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { workItems: true, children: true } },
      },
    });

    if (auditCtx) {
      await audit(auditCtx, 'container.updated', 'container', container.id, existing, container);
    }

    return container;
  },

  /**
   * Close a container (sprint, phase, etc.)
   */
  async close(containerId: string, auditCtx?: AuditContext) {
    const existing = await this.getById(containerId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Container not found',
      });
    }

    const container = await prisma.container.update({
      where: { id: containerId },
      data: {
        isClosed: true,
        endActual: new Date(),
      },
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { workItems: true, children: true } },
      },
    });

    if (auditCtx) {
      await audit(auditCtx, 'container.closed', 'container', container.id, null, { isClosed: true, endActual: container.endActual });
    }

    return container;
  },

  /**
   * Reorder containers
   */
  async reorder(input: ReorderContainersInput): Promise<void> {
    const updates = input.containerIds.map((id, index) =>
      prisma.container.update({
        where: { id },
        data: { orderIndex: index },
      })
    );

    await prisma.$transaction(updates);
  },

  /**
   * Delete container
   */
  async delete(containerId: string, auditCtx?: AuditContext): Promise<void> {
    const existing = await this.getById(containerId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Container not found',
      });
    }

    // Check for work items
    if (existing._count.workItems > 0) {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Cannot delete container with work items. Move or delete them first.',
      });
    }

    // Move children to parent
    if (existing._count.children > 0) {
      await prisma.container.updateMany({
        where: { parentId: containerId },
        data: { parentId: existing.parentId },
      });
    }

    await prisma.container.delete({
      where: { id: containerId },
    });

    if (auditCtx) {
      await audit(auditCtx, 'container.deleted', 'container', existing.id, { name: existing.name }, null);
    }
  },
};

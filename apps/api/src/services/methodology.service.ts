/**
 * Methodology Service
 *
 * Manages methodology templates (Scrum, Kanban, Waterfall, etc.)
 * for project structure configuration.
 */

import { prisma, ContainerType } from '@kameleon/db';
import { TRPCError } from '@trpc/server';

// ================================
// Types
// ================================

export interface CreateMethodologyInput {
  tenantId?: string;
  name: string;
  description?: string;
  isSystem?: boolean;
  defaultWorkflowId?: string;
}

export interface UpdateMethodologyInput {
  methodologyId: string;
  name?: string;
  description?: string | null;
  defaultWorkflowId?: string | null;
}

export interface AddWorkItemTypeInput {
  methodologyId: string;
  workItemTypeId: string;
}

export interface AddContainerTypeInput {
  methodologyId: string;
  containerType: ContainerType;
}

// ================================
// Service
// ================================

export const methodologyService = {
  /**
   * Create a new methodology
   */
  async create(input: CreateMethodologyInput) {
    // Check name uniqueness per tenant
    const existing = await prisma.methodology.findFirst({
      where: {
        tenantId: input.tenantId || null,
        name: input.name,
      },
    });

    if (existing) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: `Methodology "${input.name}" already exists`,
      });
    }

    return prisma.methodology.create({
      data: {
        tenantId: input.tenantId,
        name: input.name,
        description: input.description,
        isSystem: input.isSystem || false,
        defaultWorkflowId: input.defaultWorkflowId,
      },
      include: this.getDefaultIncludes(),
    });
  },

  /**
   * Get methodology by ID
   */
  async getById(methodologyId: string) {
    return prisma.methodology.findUnique({
      where: { id: methodologyId },
      include: this.getDefaultIncludes(),
    });
  },

  /**
   * List methodologies for tenant (includes global ones)
   */
  async list(tenantId?: string) {
    return prisma.methodology.findMany({
      where: {
        OR: [
          { tenantId: null }, // Global/system methodologies
          { tenantId }, // Tenant-specific
        ],
      },
      include: {
        _count: {
          select: { projects: true },
        },
      },
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    });
  },

  /**
   * Update methodology
   */
  async update(input: UpdateMethodologyInput) {
    const existing = await this.getById(input.methodologyId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Methodology not found',
      });
    }

    if (existing.isSystem) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Cannot modify system methodologies',
      });
    }

    return prisma.methodology.update({
      where: { id: input.methodologyId },
      data: {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.defaultWorkflowId !== undefined && { defaultWorkflowId: input.defaultWorkflowId }),
      },
      include: this.getDefaultIncludes(),
    });
  },

  /**
   * Delete methodology (non-system only)
   */
  async delete(methodologyId: string): Promise<void> {
    const existing = await this.getById(methodologyId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Methodology not found',
      });
    }

    if (existing.isSystem) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Cannot delete system methodologies',
      });
    }

    await prisma.methodology.delete({
      where: { id: methodologyId },
    });
  },

  // ================================
  // Work Item Type Management
  // ================================

  async addWorkItemType(input: AddWorkItemTypeInput) {
    return prisma.methodologyWorkItemType.create({
      data: {
        methodologyId: input.methodologyId,
        workItemTypeId: input.workItemTypeId,
      },
    });
  },

  async removeWorkItemType(methodologyId: string, workItemTypeId: string) {
    await prisma.methodologyWorkItemType.deleteMany({
      where: { methodologyId, workItemTypeId },
    });
  },

  // ================================
  // Container Type Management
  // ================================

  async addContainerType(input: AddContainerTypeInput) {
    return prisma.methodologyContainerType.create({
      data: {
        methodologyId: input.methodologyId,
        containerType: input.containerType,
      },
    });
  },

  async removeContainerType(methodologyId: string, containerType: ContainerType) {
    await prisma.methodologyContainerType.deleteMany({
      where: { methodologyId, containerType },
    });
  },

  // ================================
  // Duplicate/Copy
  // ================================

  /**
   * Duplicate a methodology for tenant customization
   */
  async duplicate(methodologyId: string, tenantId: string, newName: string) {
    const source = await this.getById(methodologyId);

    if (!source) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Methodology not found',
      });
    }

    // Create new methodology
    const newMethodology = await prisma.methodology.create({
      data: {
        tenantId,
        name: newName,
        description: source.description,
        isSystem: false,
        defaultWorkflowId: source.defaultWorkflowId,
      },
    });

    // Copy allowed work item types
    for (const mwit of source.workItemTypes) {
      await prisma.methodologyWorkItemType.create({
        data: {
          methodologyId: newMethodology.id,
          workItemTypeId: mwit.workItemTypeId,
        },
      });
    }

    // Copy allowed container types
    for (const mct of source.containerTypes) {
      await prisma.methodologyContainerType.create({
        data: {
          methodologyId: newMethodology.id,
          containerType: mct.containerType,
        },
      });
    }

    return this.getById(newMethodology.id);
  },

  // ================================
  // Helpers
  // ================================

  getDefaultIncludes() {
    return {
      workItemTypes: {
        include: {
          workItemType: { select: { id: true, name: true, icon: true, color: true } },
        },
      },
      containerTypes: true,
      defaultWorkflow: { select: { id: true, name: true } },
    };
  },
};

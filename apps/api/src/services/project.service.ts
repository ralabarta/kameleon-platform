/**
 * Project Service
 *
 * Core service for project management operations including:
 * - CRUD operations with tenant isolation
 * - Membership management
 * - Key sequence generation for work items
 */

import { prisma, Prisma } from '@kameleon/db';
import { TRPCError } from '@trpc/server';
import { AuditContext, audit } from '../helpers/audit.helper';

// ================================
// Types
// ================================

export interface CreateProjectInput {
  tenantId: string;
  name: string;
  description?: string;
  codePrefix: string;
  methodologyId?: string;
  currency?: string;
  timezone?: string;
  startDate?: Date;
  endDate?: Date;
}

export interface UpdateProjectInput {
  projectId: string;
  tenantId: string;
  name?: string;
  description?: string | null;
  methodologyId?: string | null;
  currency?: string;
  timezone?: string;
  startDate?: Date | null;
  endDate?: Date | null;
}

export interface ListProjectsInput {
  tenantId: string;
  userId?: string; // Current user's ID for membership filtering
  isAdmin?: boolean; // True if user is Tenant Admin (can see all tenant projects)
  search?: string;
  methodologyId?: string;
  includeArchived?: boolean;
  limit?: number;
  offset?: number;
}

export interface AddProjectMemberInput {
  projectId: string;
  userId: string;
  roleId?: string;
}

export interface ProjectWithRelations {
  id: string;
  tenantId: string;
  name: string;
  description: string | null;
  codePrefix: string;
  nextNumber: number;
  methodologyId: string | null;
  currency: string;
  timezone: string;
  startDate: Date | null;
  endDate: Date | null;
  status: string;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  methodology?: { id: string; name: string } | null;
  _count?: {
    workItems: number;
    members: number;
    containers: number;
  };
}

// ================================
// Service
// ================================

export const projectService = {
  /**
   * Create a new project
   */
  async create(input: CreateProjectInput, auditCtx?: AuditContext): Promise<ProjectWithRelations> {
    // Validate code prefix uniqueness
    const existing = await prisma.project.findFirst({
      where: {
        tenantId: input.tenantId,
        codePrefix: input.codePrefix.toUpperCase(),
      },
    });

    if (existing) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: `Project with code prefix "${input.codePrefix}" already exists`,
      });
    }

    const project = await prisma.project.create({
      data: {
        tenantId: input.tenantId,
        name: input.name,
        description: input.description,
        codePrefix: input.codePrefix.toUpperCase(),
        methodologyId: input.methodologyId,
        currency: input.currency || 'USD',
        timezone: input.timezone || 'UTC',
        startDate: input.startDate,
        endDate: input.endDate,
      },
      include: {
        methodology: { select: { id: true, name: true } },
        _count: {
          select: { workItems: true, members: true, containers: true },
        },
      },
    });

    // Audit log
    if (auditCtx) {
      await audit(auditCtx, 'project.created', 'project', project.id, null, {
        name: project.name,
        codePrefix: project.codePrefix,
      });
    }

    return project as ProjectWithRelations;
  },

  /**
   * Get project by ID
   */
  async getById(projectId: string, tenantId: string): Promise<ProjectWithRelations | null> {
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        tenantId,
      },
      include: {
        methodology: {
          select: {
            id: true,
            name: true,
            defaultWorkflowId: true,
            defaultWorkflow: {
              select: {
                id: true,
                name: true,
                states: {
                  orderBy: { orderIndex: 'asc' },
                },
                transitions: true,
              },
            },
          },
        },
        _count: {
          select: { workItems: true, members: true, containers: true },
        },
      },
    });

    return project as ProjectWithRelations | null;
  },

  /**
   * List projects with filters and pagination
   */
  async list(
    input: ListProjectsInput
  ): Promise<{ projects: ProjectWithRelations[]; total: number }> {
    // Build base where clause with tenant filter and optional filters
    const where: Prisma.ProjectWhereInput = {
      tenantId: input.tenantId,
      ...(input.includeArchived ? {} : { archivedAt: null }),
      ...(input.methodologyId && { methodologyId: input.methodologyId }),
      ...(input.search && {
        OR: [
          { name: { contains: input.search, mode: 'insensitive' as const } },
          { description: { contains: input.search, mode: 'insensitive' as const } },
          { codePrefix: { contains: input.search, mode: 'insensitive' as const } },
        ],
      }),
    };

    // For non-admin users (Members), only show projects they are members of
    if (input.isAdmin === false && input.userId) {
      where.members = {
        some: {
          userId: input.userId,
        },
      };
    }

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        where,
        include: {
          methodology: { select: { id: true, name: true } },
          _count: {
            select: { workItems: true, members: true, containers: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: input.limit || 25,
        skip: input.offset || 0,
      }),
      prisma.project.count({ where }),
    ]);

    return { projects: projects as ProjectWithRelations[], total };
  },

  /**
   * Update project
   */
  async update(input: UpdateProjectInput, auditCtx?: AuditContext): Promise<ProjectWithRelations> {
    const existing = await this.getById(input.projectId, input.tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Project not found',
      });
    }

    const project = await prisma.project.update({
      where: { id: input.projectId },
      data: {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.methodologyId !== undefined && { methodologyId: input.methodologyId }),
        ...(input.currency !== undefined && { currency: input.currency }),
        ...(input.timezone !== undefined && { timezone: input.timezone }),
        ...(input.startDate !== undefined && { startDate: input.startDate }),
        ...(input.endDate !== undefined && { endDate: input.endDate }),
      },
      include: {
        methodology: { select: { id: true, name: true } },
        _count: {
          select: { workItems: true, members: true, containers: true },
        },
      },
    });

    if (auditCtx) {
      await audit(auditCtx, 'project.updated', 'project', project.id, existing, project);
    }

    return project as ProjectWithRelations;
  },

  /**
   * Archive project (soft archive)
   */
  async archive(
    projectId: string,
    tenantId: string,
    auditCtx?: AuditContext
  ): Promise<ProjectWithRelations> {
    const existing = await this.getById(projectId, tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Project not found',
      });
    }

    const project = await prisma.project.update({
      where: { id: projectId },
      data: {
        archivedAt: new Date(),
        status: 'archived',
      },
      include: {
        methodology: { select: { id: true, name: true } },
        _count: {
          select: { workItems: true, members: true, containers: true },
        },
      },
    });

    if (auditCtx) {
      await audit(auditCtx, 'project.archived', 'project', project.id, null, {
        archivedAt: project.archivedAt,
      });
    }

    return project as ProjectWithRelations;
  },

  /**
   * Restore archived project
   */
  async restore(
    projectId: string,
    tenantId: string,
    auditCtx?: AuditContext
  ): Promise<ProjectWithRelations> {
    const project = await prisma.project.findFirst({
      where: { id: projectId, tenantId },
    });

    if (!project) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Project not found',
      });
    }

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: {
        archivedAt: null,
        status: 'active',
      },
      include: {
        methodology: { select: { id: true, name: true } },
        _count: {
          select: { workItems: true, members: true, containers: true },
        },
      },
    });

    if (auditCtx) {
      await audit(auditCtx, 'project.restored', 'project', updated.id, null, { archivedAt: null });
    }

    return updated as ProjectWithRelations;
  },

  /**
   * Delete project (permanent delete - use archive for soft delete)
   */
  async delete(projectId: string, tenantId: string, auditCtx?: AuditContext): Promise<void> {
    const existing = await this.getById(projectId, tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Project not found',
      });
    }

    await prisma.project.delete({
      where: { id: projectId },
    });

    if (auditCtx) {
      await audit(
        auditCtx,
        'project.deleted',
        'project',
        existing.id,
        { name: existing.name },
        null
      );
    }
  },

  /**
   * Get next work item key for project
   */
  async getNextKey(projectId: string): Promise<string> {
    const project = await prisma.project.update({
      where: { id: projectId },
      data: { nextNumber: { increment: 1 } },
      select: { codePrefix: true, nextNumber: true },
    });

    return `${project.codePrefix}-${project.nextNumber}`;
  },

  // ================================
  // Membership Operations
  // ================================

  /**
   * Add member to project
   */
  async addMember(input: AddProjectMemberInput, auditCtx?: AuditContext): Promise<void> {
    const existing = await prisma.projectMember.findFirst({
      where: {
        projectId: input.projectId,
        userId: input.userId,
      },
    });

    if (existing) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: 'User is already a member of this project',
      });
    }

    await prisma.projectMember.create({
      data: {
        projectId: input.projectId,
        userId: input.userId,
        roleId: input.roleId,
      },
    });

    if (auditCtx) {
      await audit(auditCtx, 'project.member_added', 'project_member', input.projectId, null, {
        userId: input.userId,
      });
    }
  },

  /**
   * Remove member from project
   */
  async removeMember(projectId: string, userId: string, auditCtx?: AuditContext): Promise<void> {
    const existing = await prisma.projectMember.findFirst({
      where: { projectId, userId },
    });

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Member not found in project',
      });
    }

    await prisma.projectMember.delete({
      where: { id: existing.id },
    });

    if (auditCtx) {
      await audit(
        auditCtx,
        'project.member_removed',
        'project_member',
        projectId,
        { userId },
        null
      );
    }
  },

  /**
   * List project members
   */
  async listMembers(projectId: string): Promise<
    Array<{
      id: string;
      userId: string;
      roleId: string | null;
      user: { id: string; name: string; email: string };
      role: { id: string; name: string } | null;
    }>
  > {
    const members = await prisma.projectMember.findMany({
      where: { projectId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        role: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    return members;
  },

  /**
   * Check if user is member of project
   */
  async isMember(projectId: string, userId: string): Promise<boolean> {
    const member = await prisma.projectMember.findFirst({
      where: { projectId, userId },
    });
    return !!member;
  },
};

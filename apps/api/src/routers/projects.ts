/**
 * Projects Router
 *
 * tRPC router for project management operations.
 */

import { z } from 'zod';
import { router, permissionProcedure } from '../trpc';
import { projectService } from '../services/project.service';
import { containerService } from '../services/container.service';
import { TRPCError } from '@trpc/server';

// ================================
// Input Schemas
// ================================

const createProjectSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  codePrefix: z
    .string()
    .min(2)
    .max(10)
    .regex(/^[A-Za-z]+$/, 'Code prefix must contain only letters'),
  methodologyId: z.string().uuid().optional(),
  currency: z.string().length(3).default('USD'),
  timezone: z.string().max(50).default('UTC'),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

const updateProjectSchema = z.object({
  projectId: z.string().uuid(),
  name: z.string().min(1).max(255).optional(),
  description: z.string().nullish(),
  methodologyId: z.string().uuid().nullish(),
  currency: z.string().length(3).optional(),
  timezone: z.string().max(50).optional(),
  startDate: z.coerce.date().nullish(),
  endDate: z.coerce.date().nullish(),
});

const listProjectsSchema = z.object({
  search: z.string().optional(),
  methodologyId: z.string().uuid().optional(),
  includeArchived: z.boolean().default(false),
  limit: z.number().min(1).max(100).default(25),
  offset: z.number().min(0).default(0),
});

const containerSchema = z.object({
  projectId: z.string().uuid(),
  parentId: z.string().uuid().optional(),
  containerType: z.enum([
    'phase',
    'stage',
    'epic',
    'sprint',
    'board_column',
    'milestone',
    'custom',
  ]),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  startPlan: z.date().optional(),
  endPlan: z.date().optional(),
});

const updateContainerSchema = z.object({
  containerId: z.string().uuid(),
  name: z.string().min(1).max(255).optional(),
  description: z.string().nullish(),
  isClosed: z.boolean().optional(),
  startPlan: z.date().nullish(),
  endPlan: z.date().nullish(),
  startActual: z.date().nullish(),
  endActual: z.date().nullish(),
});

const memberSchema = z.object({
  projectId: z.string().uuid(),
  userId: z.string().uuid(),
  roleId: z.string().uuid().optional(),
});

// ================================
// Router
// ================================

export const projectsRouter = router({
  // ================================
  // Project CRUD
  // ================================

  create: permissionProcedure('projects.project.create')
    .input(createProjectSchema)
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        ipAddress: ctx.request.ip || null,
        userAgent: ctx.request.userAgent || null,
      };

      return projectService.create(
        {
          tenantId: ctx.tenant!.tenantId,
          ...input,
        },
        auditCtx
      );
    }),

  list: permissionProcedure('projects.project.view')
    .input(listProjectsSchema)
    .query(async ({ ctx, input }) => {
      // Check if user has PROJECT_EDIT permission (Admin)
      // If they don't have it, they're a Member and should only see their projects
      const isAdmin = (ctx.auth?.permissions || []).some(
        (p) => p.key === 'projects.project.edit' && p.scope === 'all'
      );

      return projectService.list({
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth!.user!.id,
        isAdmin,
        ...input,
      });
    }),

  getById: permissionProcedure('projects.project.view')
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const project = await projectService.getById(input.projectId, ctx.tenant!.tenantId);

      if (!project) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Project not found',
        });
      }

      // Check if user has PROJECT_EDIT permission (Admin)
      const isAdmin = (ctx.auth?.permissions || []).some(
        (p) => p.key === 'projects.project.edit' && p.scope === 'all'
      );

      // If not admin, check if user is a member of this project
      if (!isAdmin) {
        const membership = await ctx.prisma.projectMember.findFirst({
          where: {
            projectId: input.projectId,
            userId: ctx.auth!.user!.id,
          },
        });

        if (!membership) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'You do not have access to this project',
          });
        }
      }

      return project;
    }),

  update: permissionProcedure('projects.project.edit')
    .input(updateProjectSchema)
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return projectService.update(
        {
          tenantId: ctx.tenant!.tenantId,
          ...input,
        },
        auditCtx
      );
    }),

  archive: permissionProcedure('projects.project.archive')
    .input(z.object({ projectId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return projectService.archive(input.projectId, ctx.tenant!.tenantId, auditCtx);
    }),

  restore: permissionProcedure('projects.project.archive')
    .input(z.object({ projectId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return projectService.restore(input.projectId, ctx.tenant!.tenantId, auditCtx);
    }),

  delete: permissionProcedure('projects.project.delete')
    .input(z.object({ projectId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      await projectService.delete(input.projectId, ctx.tenant!.tenantId, auditCtx);

      return { success: true };
    }),

  // ================================
  // Members
  // ================================

  addMember: permissionProcedure('projects.members.manage')
    .input(memberSchema)
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      await projectService.addMember(input, auditCtx);
      return { success: true };
    }),

  removeMember: permissionProcedure('projects.members.manage')
    .input(z.object({ projectId: z.string().uuid(), userId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      await projectService.removeMember(input.projectId, input.userId, auditCtx);
      return { success: true };
    }),

  listMembers: permissionProcedure('projects.project.view')
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ input }) => {
      return projectService.listMembers(input.projectId);
    }),

  // ================================
  // Containers
  // ================================

  createContainer: permissionProcedure('projects.container.create')
    .input(containerSchema)
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return containerService.create(input, auditCtx);
    }),

  listContainers: permissionProcedure('projects.project.view')
    .input(
      z.object({
        projectId: z.string().uuid(),
        containerType: z
          .enum(['phase', 'stage', 'epic', 'sprint', 'board_column', 'milestone', 'custom'])
          .optional(),
        parentId: z.string().uuid().nullish(),
        isClosed: z.boolean().optional(),
      })
    )
    .query(async ({ input }) => {
      return containerService.list({
        ...input,
        parentId: input.parentId ?? undefined,
      });
    }),

  getContainerTree: permissionProcedure('projects.project.view')
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ input }) => {
      return containerService.getTree(input.projectId);
    }),

  updateContainer: permissionProcedure('projects.container.edit')
    .input(updateContainerSchema)
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return containerService.update(input, auditCtx);
    }),

  closeContainer: permissionProcedure('projects.container.edit')
    .input(z.object({ containerId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return containerService.close(input.containerId, auditCtx);
    }),

  reorderContainers: permissionProcedure('projects.container.edit')
    .input(
      z.object({
        projectId: z.string().uuid(),
        containerIds: z.array(z.string().uuid()),
      })
    )
    .mutation(async ({ input }) => {
      await containerService.reorder(input);
      return { success: true };
    }),

  deleteContainer: permissionProcedure('projects.container.delete')
    .input(z.object({ containerId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      await containerService.delete(input.containerId, auditCtx);

      return { success: true };
    }),

  // ================================
  // Enhanced Project Features
  // ================================

  /**
   * Toggle pin status for a project (user-specific)
   */
  togglePin: permissionProcedure('projects.project.view')
    .input(z.object({ projectId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const { prisma } = await import('@kameleon/db');
      const userId = ctx.auth?.user?.id;

      if (!userId) {
        throw new TRPCError({ code: 'UNAUTHORIZED', message: 'User not authenticated' });
      }

      // Get or create user preference
      const existing = await prisma.userProjectPreference.findUnique({
        where: { userId_projectId: { userId, projectId: input.projectId } },
      });

      if (existing) {
        const updated = await prisma.userProjectPreference.update({
          where: { id: existing.id },
          data: { isPinned: !existing.isPinned },
        });
        return { isPinned: updated.isPinned };
      } else {
        const created = await prisma.userProjectPreference.create({
          data: {
            userId,
            projectId: input.projectId,
            isPinned: true,
          },
        });
        return { isPinned: created.isPinned };
      }
    }),

  /**
   * Change project color
   */
  changeColor: permissionProcedure('projects.project.edit')
    .input(
      z.object({
        projectId: z.string().uuid(),
        color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid hex color'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { prisma } = await import('@kameleon/db');

      const project = await prisma.project.update({
        where: {
          id: input.projectId,
          tenantId: ctx.tenant!.tenantId,
        },
        data: { color: input.color },
      });

      return { id: project.id, color: project.color };
    }),

  /**
   * Duplicate a project
   */
  duplicate: permissionProcedure('projects.project.create')
    .input(
      z.object({
        projectId: z.string().uuid(),
        newName: z.string().min(1).max(255),
        newCodePrefix: z
          .string()
          .min(2)
          .max(10)
          .regex(/^[A-Za-z]+$/, 'Code prefix must contain only letters'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { prisma } = await import('@kameleon/db');
      const tenantId = ctx.tenant!.tenantId;

      // Get original project
      const original = await prisma.project.findFirst({
        where: { id: input.projectId, tenantId },
        include: { containers: true },
      });

      if (!original) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Project not found' });
      }

      // Check if code prefix is unique
      const existingPrefix = await prisma.project.findFirst({
        where: { tenantId, codePrefix: input.newCodePrefix.toUpperCase() },
      });

      if (existingPrefix) {
        throw new TRPCError({ code: 'CONFLICT', message: 'Code prefix already exists' });
      }

      // Create new project
      const newProject = await prisma.project.create({
        data: {
          tenantId,
          name: input.newName,
          description: original.description,
          codePrefix: input.newCodePrefix.toUpperCase(),
          methodologyId: original.methodologyId,
          status: 'active',
          color: original.color,
          currency: original.currency,
          timezone: original.timezone,
        },
      });

      return newProject;
    }),

  /**
   * Record project access (for "Recently Accessed" section)
   */
  recordAccess: permissionProcedure('projects.project.view')
    .input(z.object({ projectId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const { prisma } = await import('@kameleon/db');
      const userId = ctx.auth?.user?.id;

      if (!userId) return { success: false };

      await prisma.userProjectPreference.upsert({
        where: { userId_projectId: { userId, projectId: input.projectId } },
        create: {
          userId,
          projectId: input.projectId,
          lastAccessedAt: new Date(),
        },
        update: {
          lastAccessedAt: new Date(),
        },
      });

      return { success: true };
    }),

  /**
   * List projects with enhanced sections (recent, pinned, all)
   */
  listEnhanced: permissionProcedure('projects.project.view')
    .input(
      z.object({
        search: z.string().optional(),
        includeArchived: z.boolean().default(false),
        dateFrom: z.date().optional(),
        dateTo: z.date().optional(),
        sortBy: z.enum(['newest', 'oldest', 'name', 'lastAccessed']).default('newest'),
      })
    )
    .query(async ({ ctx, input }) => {
      const { prisma } = await import('@kameleon/db');
      const tenantId = ctx.tenant!.tenantId;
      const userId = ctx.auth?.user?.id;

      // Check if user has PROJECT_EDIT permission (Admin)
      // If they don't have it, they're a Member and should only see their projects
      const isAdmin = (ctx.auth?.permissions || []).some(
        (p) => p.key === 'projects.project.edit' && p.scope === 'all'
      );

      // Base where clause
      const whereBase: Record<string, unknown> = {
        tenantId,
        ...(input.search && {
          OR: [
            { name: { contains: input.search, mode: 'insensitive' } },
            { description: { contains: input.search, mode: 'insensitive' } },
            { codePrefix: { contains: input.search, mode: 'insensitive' } },
          ],
        }),
        ...(input.dateFrom && { createdAt: { gte: input.dateFrom } }),
        ...(input.dateTo && { createdAt: { lte: input.dateTo } }),
      };

      if (!input.includeArchived) {
        whereBase.archivedAt = null;
      }

      // For non-admin users (Members), only show projects they are members of
      if (!isAdmin && userId) {
        whereBase.members = {
          some: {
            userId: userId,
          },
        };
      }

      // Get all projects with preferences
      const projects = await prisma.project.findMany({
        where: whereBase,
        include: {
          methodology: { select: { id: true, name: true } },
          _count: { select: { workItems: true, members: true } },
          userPreferences: userId
            ? {
                where: { userId },
                select: { isPinned: true, lastAccessedAt: true },
              }
            : false,
        },
        orderBy:
          input.sortBy === 'newest'
            ? { createdAt: 'desc' }
            : input.sortBy === 'oldest'
              ? { createdAt: 'asc' }
              : input.sortBy === 'name'
                ? { name: 'asc' }
                : { createdAt: 'desc' },
      });

      // Get task stats for each project
      const projectsWithStats = await Promise.all(
        projects.map(async (project) => {
          // Count total tasks
          const totalTasks = await prisma.workItem.count({
            where: { projectId: project.id },
          });

          // Count completed tasks (where state.isTerminal is true)
          const completedTasks = await prisma.workItem.count({
            where: {
              projectId: project.id,
              state: { isTerminal: true },
            },
          });

          // Count overdue tasks (past due date and not completed)
          const overdueTasks = await prisma.workItem.count({
            where: {
              projectId: project.id,
              dueDate: { lt: new Date() },
              state: { isTerminal: false },
            },
          });

          const pref = project.userPreferences?.[0];

          return {
            ...project,
            isPinned: pref?.isPinned || false,
            lastAccessedAt: pref?.lastAccessedAt || null,
            stats: {
              totalTasks,
              completedTasks,
              overdueTasks,
              completionPercentage:
                totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
            },
          };
        })
      );

      // Separate into sections
      const recentProjects = projectsWithStats
        .filter((p) => p.lastAccessedAt)
        .sort(
          (a, b) => new Date(b.lastAccessedAt!).getTime() - new Date(a.lastAccessedAt!).getTime()
        )
        .slice(0, 5);

      const pinnedProjects = projectsWithStats.filter((p) => p.isPinned);

      return {
        recent: recentProjects,
        pinned: pinnedProjects,
        all: projectsWithStats,
        total: projectsWithStats.length,
        archivedCount: projectsWithStats.filter((p) => p.archivedAt).length,
      };
    }),

  /**
   * Get project statistics
   */
  getStats: permissionProcedure('projects.project.view')
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const { prisma } = await import('@kameleon/db');

      const project = await prisma.project.findFirst({
        where: { id: input.projectId, tenantId: ctx.tenant!.tenantId },
      });

      if (!project) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Project not found' });
      }

      // Count total tasks
      const totalTasks = await prisma.workItem.count({
        where: { projectId: input.projectId },
      });

      // Count completed tasks (where state.isTerminal is true)
      const completedTasks = await prisma.workItem.count({
        where: {
          projectId: input.projectId,
          state: { isTerminal: true },
        },
      });

      // Count in-progress tasks (not completed, not new)
      const inProgressTasks = await prisma.workItem.count({
        where: {
          projectId: input.projectId,
          state: { isTerminal: false, isInitial: false },
        },
      });

      // Count overdue tasks
      const overdueTasks = await prisma.workItem.count({
        where: {
          projectId: input.projectId,
          dueDate: { lt: new Date() },
          state: { isTerminal: false },
        },
      });

      return {
        totalTasks,
        completedTasks,
        inProgressTasks,
        overdueTasks,
        completionPercentage: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      };
    }),
});

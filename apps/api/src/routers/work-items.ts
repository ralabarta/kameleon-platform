/**
 * Work Items Router
 *
 * tRPC router for work item (ticket/task) management.
 */

import { z } from 'zod';
import { router, permissionProcedure } from '../trpc';
import { workItemService } from '../services/work-item.service';
import type { WorkItemLinkType } from '@kameleon/db';
import { TRPCError } from '@trpc/server';

// ================================
// Input Schemas
// ================================

const createWorkItemSchema = z.object({
  projectId: z.string().uuid(),
  typeId: z.string().uuid(),
  stateId: z.string().uuid().optional(),
  containerId: z.string().uuid().optional(),
  parentId: z.string().uuid().optional(),
  title: z.string().min(1).max(500),
  description: z.string().optional(),
  priority: z.number().min(0).max(10).default(0),
  severity: z.number().min(0).max(10).optional(),
  assigneeId: z.string().uuid().optional(),
  reporterId: z.string().uuid().optional(),
  estimateMinutes: z.number().min(0).optional(),
  dueDate: z.coerce.date().optional(),
  startPlan: z.coerce.date().optional(),
  endPlan: z.coerce.date().optional(),
  meetingUrl: z.string().url().optional(),
});

const updateWorkItemSchema = z.object({
  workItemId: z.string().uuid(),
  title: z.string().min(1).max(500).optional(),
  description: z.string().nullish(),
  typeId: z.string().uuid().optional(),
  stateId: z.string().uuid().optional(),
  priority: z.number().min(0).max(10).optional(),
  severity: z.number().min(0).max(10).nullish(),
  containerId: z.string().uuid().nullish(),
  assigneeId: z.string().uuid().nullish(),
  estimateMinutes: z.number().min(0).nullish(),
  dueDate: z.coerce.date().nullish(),
  startPlan: z.coerce.date().nullish(),
  endPlan: z.coerce.date().nullish(),
  startReal: z.coerce.date().nullish(),
  endReal: z.coerce.date().nullish(),
  meetingUrl: z.string().url().nullish(),
});

const listWorkItemsSchema = z.object({
  projectId: z.string().uuid(),
  containerId: z.string().uuid().nullish(),
  typeId: z.string().uuid().optional(),
  stateId: z.string().uuid().optional(),
  assigneeId: z.string().uuid().optional(),
  search: z.string().optional(),
  includeArchived: z.boolean().default(false),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0),
});

const taskSchema = z.object({
  workItemId: z.string().uuid(),
  title: z.string().min(1).max(500),
  assigneeId: z.string().uuid().optional(),
  dueDate: z.coerce.date().optional(),
});

const linkSchema = z.object({
  fromWorkItemId: z.string().uuid(),
  toWorkItemId: z.string().uuid(),
  linkType: z.enum(['blocks', 'relates', 'duplicates', 'child_of']),
});

// ================================
// Router
// ================================

export const workItemsRouter = router({
  // ================================
  // Work Item CRUD
  // ================================

  create: permissionProcedure('projects.workitem.create', 'own')
    .input(createWorkItemSchema)
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return workItemService.create(
        {
          tenantId: ctx.tenant!.tenantId,
          reporterId: input.reporterId || ctx.auth?.user?.id,
          ...input,
        },
        auditCtx
      );
    }),

  list: permissionProcedure('projects.workitem.view', 'own')
    .input(listWorkItemsSchema)
    .query(async ({ ctx, input }) => {
      return workItemService.list({
        tenantId: ctx.tenant!.tenantId,
        ...input,
        containerId: input.containerId ?? undefined,
      });
    }),

  getById: permissionProcedure('projects.workitem.view', 'own')
    .input(z.object({ workItemId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      console.log(
        '[getById] Fetching work item:',
        input.workItemId,
        'for tenant:',
        ctx.tenant!.tenantId
      );

      const workItem = await workItemService.getById(input.workItemId, ctx.tenant!.tenantId);

      console.log('[getById] Result:', workItem ? 'Found' : 'NOT FOUND');

      if (!workItem) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Work item not found',
        });
      }

      return workItem;
    }),

  myAssignedItems: permissionProcedure('projects.workitem.view', 'own')
    .input(
      z.object({
        limit: z.number().min(1).max(20).default(5),
      })
    )
    .query(async ({ ctx, input }) => {
      return workItemService.myAssignedItems(
        ctx.auth?.user?.id || '',
        ctx.tenant!.tenantId,
        input.limit
      );
    }),

  getByKey: permissionProcedure('projects.workitem.view', 'own')
    .input(z.object({ key: z.string(), projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const workItem = await workItemService.getByKey(
        input.key,
        input.projectId,
        ctx.tenant!.tenantId
      );

      if (!workItem) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Work item not found',
        });
      }

      return workItem;
    }),

  update: permissionProcedure('projects.workitem.edit', 'own')
    .input(updateWorkItemSchema)
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return workItemService.update(
        {
          tenantId: ctx.tenant!.tenantId,
          ...input,
        },
        auditCtx
      );
    }),

  transition: permissionProcedure('projects.workitem.transition', 'own')
    .input(
      z.object({
        workItemId: z.string().uuid(),
        toStateId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return workItemService.transition(
        {
          tenantId: ctx.tenant!.tenantId,
          ...input,
        },
        auditCtx
      );
    }),

  delete: permissionProcedure('projects.workitem.delete')
    .input(z.object({ workItemId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      await workItemService.delete(input.workItemId, ctx.tenant!.tenantId, auditCtx);

      return { success: true };
    }),

  // ================================
  // Tasks (Subtasks/Checklist)
  // ================================

  addTask: permissionProcedure('projects.workitem.edit', 'own')
    .input(taskSchema)
    .mutation(async ({ input }) => {
      return workItemService.addTask(input);
    }),

  toggleTask: permissionProcedure('projects.workitem.edit', 'own')
    .input(z.object({ taskId: z.string().uuid(), isDone: z.boolean() }))
    .mutation(async ({ input }) => {
      return workItemService.toggleTask(input.taskId, input.isDone);
    }),

  removeTask: permissionProcedure('projects.workitem.edit', 'own')
    .input(z.object({ taskId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      await workItemService.removeTask(input.taskId);
      return { success: true };
    }),

  listTasks: permissionProcedure('projects.workitem.view', 'own')
    .input(z.object({ workItemId: z.string().uuid() }))
    .query(async ({ input }) => {
      return workItemService.listTasks(input.workItemId);
    }),

  // ================================
  // Links (Dependencies)
  // ================================

  addLink: permissionProcedure('projects.workitem.edit', 'own')
    .input(linkSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.auth?.user?.id;
      return workItemService.addLink({
        fromWorkItemId: input.fromWorkItemId,
        toWorkItemId: input.toWorkItemId,
        linkType: input.linkType as WorkItemLinkType,
        createdById: userId,
      });
    }),

  removeLink: permissionProcedure('projects.workitem.edit', 'own')
    .input(z.object({ linkId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      await workItemService.removeLink(input.linkId);
      return { success: true };
    }),

  listLinks: permissionProcedure('projects.workitem.view', 'own')
    .input(z.object({ workItemId: z.string().uuid() }))
    .query(async ({ input }) => {
      return workItemService.listLinks(input.workItemId);
    }),

  // ================================
  // Watchers
  // ================================

  addWatcher: permissionProcedure('projects.workitem.view', 'own')
    .input(z.object({ workItemId: z.string().uuid(), userId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      await workItemService.addWatcher(input.workItemId, input.userId);
      return { success: true };
    }),

  removeWatcher: permissionProcedure('projects.workitem.view', 'own')
    .input(z.object({ workItemId: z.string().uuid(), userId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      await workItemService.removeWatcher(input.workItemId, input.userId);
      return { success: true };
    }),

  listWatchers: permissionProcedure('projects.workitem.view', 'own')
    .input(z.object({ workItemId: z.string().uuid() }))
    .query(async ({ input }) => {
      return workItemService.listWatchers(input.workItemId);
    }),

  watch: permissionProcedure('projects.workitem.view', 'own')
    .input(z.object({ workItemId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await workItemService.addWatcher(input.workItemId, ctx.auth?.user?.id || '');
      return { success: true };
    }),

  unwatch: permissionProcedure('projects.workitem.view', 'own')
    .input(z.object({ workItemId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await workItemService.removeWatcher(input.workItemId, ctx.auth?.user?.id || '');
      return { success: true };
    }),

  // ================================
  // Archive / Restore
  // ================================

  archive: permissionProcedure('projects.workitem.delete')
    .input(z.object({ workItemId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return workItemService.archive(input.workItemId, ctx.tenant!.tenantId, auditCtx);
    }),

  restore: permissionProcedure('projects.workitem.edit', 'own')
    .input(z.object({ workItemId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return workItemService.restore(input.workItemId, ctx.tenant!.tenantId, auditCtx);
    }),

  // ================================
  // Workflow Config
  // ================================

  getProjectWorkflowConfig: permissionProcedure('projects.workitem.view', 'own')
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return workItemService.getProjectWorkflowConfig(input.projectId, ctx.tenant!.tenantId);
    }),
});

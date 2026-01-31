/**
 * Time Entries Router
 *
 * tRPC router for time tracking operations.
 */

import { z } from 'zod';
import { router, permissionProcedure } from '../trpc';
import { timeEntryService } from '../services/time-entry.service';
import { TRPCError } from '@trpc/server';

// ================================
// Input Schemas
// ================================

const createTimeEntrySchema = z.object({
  projectId: z.string().uuid(),
  workItemId: z.string().uuid().optional(),
  taskId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  description: z.string().optional(),
  date: z.coerce.date(),
  startTime: z.coerce.date().optional(),
  endTime: z.coerce.date().optional(),
  durationMinutes: z.number().min(1),
  isBillable: z.boolean().default(true),
});

const updateTimeEntrySchema = z.object({
  timeEntryId: z.string().uuid(),
  description: z.string().nullish(),
  date: z.coerce.date().optional(),
  startTime: z.coerce.date().nullish(),
  endTime: z.coerce.date().nullish(),
  durationMinutes: z.number().min(1).optional(),
  isBillable: z.boolean().optional(),
});

const listTimeEntriesSchema = z.object({
  projectId: z.string().uuid().optional(),
  workItemId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  status: z.enum(['draft', 'submitted', 'approved', 'rejected', 'locked']).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0),
});

// ================================
// Router
// ================================

export const timeEntriesRouter = router({
  // ================================
  // CRUD
  // ================================

  create: permissionProcedure('projects.timeentry.create', 'own')
    .input(createTimeEntrySchema)
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      const targetUserId = input.userId || ctx.auth?.user?.id || '';

      return timeEntryService.create(
        {
          tenantId: ctx.tenant!.tenantId,
          userId: targetUserId,
          projectId: input.projectId,
          workItemId: input.workItemId,
          taskId: input.taskId,
          description: input.description,
          date: input.date,
          startTime: input.startTime,
          endTime: input.endTime,
          durationMinutes: input.durationMinutes,
          isBillable: input.isBillable,
        },
        auditCtx
      );
    }),

  list: permissionProcedure('projects.timeentry.view', 'own')
    .input(listTimeEntriesSchema)
    .query(async ({ ctx, input }) => {
      return timeEntryService.list({
        tenantId: ctx.tenant!.tenantId,
        ...input,
      });
    }),

  getById: permissionProcedure('projects.timeentry.view', 'own')
    .input(z.object({ timeEntryId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const entry = await timeEntryService.getById(input.timeEntryId, ctx.tenant!.tenantId);

      if (!entry) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Time entry not found',
        });
      }

      return entry;
    }),

  myEntries: permissionProcedure('projects.timeentry.view', 'own')
    .input(
      z.object({
        dateFrom: z.coerce.date().optional(),
        dateTo: z.coerce.date().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      return timeEntryService.myEntries(
        ctx.auth?.user?.id || '',
        ctx.tenant!.tenantId,
        input.dateFrom,
        input.dateTo
      );
    }),

  update: permissionProcedure('projects.timeentry.edit', 'own')
    .input(updateTimeEntrySchema)
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return timeEntryService.update(
        {
          tenantId: ctx.tenant!.tenantId,
          ...input,
        },
        auditCtx
      );
    }),

  delete: permissionProcedure('projects.timeentry.edit', 'own')
    .input(z.object({ timeEntryId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      await timeEntryService.delete(input.timeEntryId, ctx.tenant!.tenantId, auditCtx);

      return { success: true };
    }),

  // ================================
  // Approval Workflow
  // ================================

  submit: permissionProcedure('projects.timeentry.submit')
    .input(z.object({ timeEntryId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return timeEntryService.submit(input.timeEntryId, ctx.tenant!.tenantId, auditCtx);
    }),

  approve: permissionProcedure('projects.timeentry.approve')
    .input(z.object({ timeEntryId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return timeEntryService.approve(
        input.timeEntryId,
        ctx.tenant!.tenantId,
        ctx.auth?.user?.id || '',
        auditCtx
      );
    }),

  reject: permissionProcedure('projects.timeentry.approve')
    .input(z.object({ timeEntryId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return timeEntryService.reject(input.timeEntryId, ctx.tenant!.tenantId, auditCtx);
    }),

  resubmit: permissionProcedure('projects.timeentry.submit')
    .input(z.object({ timeEntryId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return timeEntryService.resubmit(input.timeEntryId, ctx.tenant!.tenantId, auditCtx);
    }),

  pendingApproval: permissionProcedure('projects.timeentry.approve')
    .input(z.object({ projectId: z.string().uuid().optional() }))
    .query(async ({ ctx, input }) => {
      return timeEntryService.pendingApproval(ctx.tenant!.tenantId, input.projectId);
    }),

  // ================================
  // Reports
  // ================================

  projectSummary: permissionProcedure('projects.timeentry.view', 'own')
    .input(
      z.object({
        projectId: z.string().uuid(),
        workItemId: z.string().uuid().optional(),
        userId: z.string().uuid().optional(), // Optional - filter stats to specific user
      })
    )
    .query(async ({ ctx, input }) => {
      return timeEntryService.getProjectSummary(
        input.projectId,
        ctx.tenant!.tenantId,
        input.workItemId,
        input.userId
      );
    }),
});

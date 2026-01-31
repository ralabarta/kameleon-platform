/**
 * Financials Router
 *
 * tRPC router for financial entries and categories.
 */

import { z } from 'zod';
import { router, permissionProcedure } from '../trpc';
import { financialService } from '../services/financial.service';
import { TRPCError } from '@trpc/server';

// ================================
// Input Schemas
// ================================

const createEntrySchema = z.object({
  projectId: z.string().uuid(),
  categoryId: z.string().uuid().optional(),
  direction: z.enum(['expense', 'revenue']),
  bucket: z.enum(['budget', 'plan', 'committed', 'actual']),
  amount: z.number().min(0),
  currency: z.string().length(3),
  date: z.coerce.date(),
  description: z.string().optional(),
  externalRef: z.string().optional(),
  vendorName: z.string().optional(),
});

const updateEntrySchema = z.object({
  entryId: z.string().uuid(),
  categoryId: z.string().uuid().nullish(),
  amount: z.number().min(0).optional(),
  date: z.coerce.date().optional(),
  description: z.string().nullish(),
  externalRef: z.string().nullish(),
  vendorName: z.string().nullish(),
});

const listEntriesSchema = z.object({
  projectId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  direction: z.enum(['expense', 'revenue']).optional(),
  bucket: z.enum(['budget', 'plan', 'committed', 'actual']).optional(),
  status: z.enum(['draft', 'pending', 'approved', 'paid']).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0),
});

const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
  code: z.string().max(20),
  direction: z.enum(['expense', 'revenue']),
});

// ================================
// Router
// ================================

export const financialsRouter = router({
  // ================================
  // Entries
  // ================================

  createEntry: permissionProcedure('projects.financial.create')
    .input(createEntrySchema)
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return financialService.createEntry(
        {
          tenantId: ctx.tenant!.tenantId,
          createdById: ctx.auth?.user?.id,
          ...input,
        },
        auditCtx
      );
    }),

  listEntries: permissionProcedure('projects.financial.view')
    .input(listEntriesSchema)
    .query(async ({ ctx, input }) => {
      return financialService.listEntries({
        tenantId: ctx.tenant!.tenantId,
        ...input,
      });
    }),

  getEntry: permissionProcedure('projects.financial.view')
    .input(z.object({ entryId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const entry = await financialService.getEntryById(input.entryId, ctx.tenant!.tenantId);

      if (!entry) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Financial entry not found',
        });
      }

      return entry;
    }),

  updateEntry: permissionProcedure('projects.financial.edit')
    .input(updateEntrySchema)
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return financialService.updateEntry(
        {
          tenantId: ctx.tenant!.tenantId,
          ...input,
        },
        auditCtx
      );
    }),

  approveEntry: permissionProcedure('projects.financial.approve')
    .input(z.object({ entryId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return financialService.approveEntry(input.entryId, ctx.tenant!.tenantId, auditCtx);
    }),

  markPaid: permissionProcedure('projects.financial.approve')
    .input(z.object({ entryId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      return financialService.markPaid(input.entryId, ctx.tenant!.tenantId, auditCtx);
    }),

  deleteEntry: permissionProcedure('projects.financial.edit')
    .input(z.object({ entryId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const auditCtx = {
        tenantId: ctx.tenant!.tenantId,
        userId: ctx.auth?.user?.id || null,
        requestId: 'req-' + Date.now(),
        userAgent: ctx.request.userAgent || null,
        ipAddress: ctx.request.ip || null,
      };

      await financialService.deleteEntry(input.entryId, ctx.tenant!.tenantId, auditCtx);

      return { success: true };
    }),

  // ================================
  // Categories
  // ================================

  createCategory: permissionProcedure('projects.financial.edit')
    .input(createCategorySchema)
    .mutation(async ({ ctx, input }) => {
      return financialService.createCategory({
        tenantId: ctx.tenant!.tenantId,
        ...input,
      });
    }),

  listCategories: permissionProcedure('projects.financial.view')
    .input(z.object({ activeOnly: z.boolean().default(true) }))
    .query(async ({ ctx, input }) => {
      return financialService.listCategories(ctx.tenant!.tenantId, input.activeOnly);
    }),

  updateCategory: permissionProcedure('projects.financial.edit')
    .input(
      z.object({
        categoryId: z.string().uuid(),
        name: z.string().min(1).max(100).optional(),
        code: z.string().max(20).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return financialService.updateCategory(input.categoryId, ctx.tenant!.tenantId, {
        name: input.name,
        code: input.code,
      });
    }),

  deactivateCategory: permissionProcedure('projects.financial.edit')
    .input(z.object({ categoryId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return financialService.deactivateCategory(input.categoryId, ctx.tenant!.tenantId);
    }),

  // ================================
  // Reports
  // ================================

  projectSummary: permissionProcedure('projects.financial.view')
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return financialService.getProjectSummary(input.projectId, ctx.tenant!.tenantId);
    }),

  byCategory: permissionProcedure('projects.financial.view')
    .input(
      z.object({
        projectId: z.string().uuid(),
        bucket: z.enum(['budget', 'plan', 'committed', 'actual']).default('actual'),
      })
    )
    .query(async ({ ctx, input }) => {
      return financialService.getByCategory(input.projectId, ctx.tenant!.tenantId, input.bucket);
    }),

  byMonth: permissionProcedure('projects.financial.view')
    .input(
      z.object({
        projectId: z.string().uuid(),
        year: z.number().min(2000).max(2100),
      })
    )
    .query(async ({ ctx, input }) => {
      return financialService.getByMonth(input.projectId, ctx.tenant!.tenantId, input.year);
    }),
});

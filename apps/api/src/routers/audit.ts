/**
 * Audit Router
 *
 * tRPC procedures for querying audit logs.
 */

import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure, permissionProcedure } from '../trpc';
import { auditService } from '../services/audit.service';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';

/**
 * Filter schema for audit logs
 */
const auditFilterSchema = z.object({
  action: z.string().optional(),
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  userId: z.string().optional(),
  dateFrom: z.date().optional(),
  dateTo: z.date().optional(),
});

/**
 * Audit Router
 */
export const auditRouter = router({
  /**
   * List audit logs with pagination and filters
   *
   * Requires: platform.audit.view permission
   */
  list: permissionProcedure(PLATFORM_PERMISSIONS.AUDIT_VIEW)
    .input(
      z.object({
        page: z.number().int().positive().default(1),
        pageSize: z.number().int().min(1).max(100).default(25),
        filters: auditFilterSchema.optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      return auditService.listLogs(
        ctx.tenant.tenantId,
        input.page,
        input.pageSize,
        input.filters || {}
      );
    }),

  /**
   * Get single audit log entry
   *
   * Requires: platform.audit.view permission
   */
  get: permissionProcedure(PLATFORM_PERMISSIONS.AUDIT_VIEW)
    .input(
      z.object({
        logId: z.string().uuid(),
      })
    )
    .query(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      const log = await auditService.getLog(ctx.tenant.tenantId, input.logId);

      if (!log) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Audit log entry not found',
        });
      }

      return log;
    }),

  /**
   * Get available actions for filtering
   */
  getActions: authedProcedure.query(() => {
    return auditService.getAvailableActions();
  }),

  /**
   * Get available entity types for filtering
   */
  getEntityTypes: authedProcedure.query(() => {
    return auditService.getAvailableEntityTypes();
  }),

  /**
   * Export audit logs as CSV
   *
   * Requires: platform.audit.view permission
   * Returns CSV string for client-side download
   */
  exportCsv: permissionProcedure(PLATFORM_PERMISSIONS.AUDIT_VIEW)
    .input(
      z.object({
        filters: auditFilterSchema.optional(),
        maxRows: z.number().int().min(1).max(10000).default(1000),
      })
    )
    .query(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      // Fetch logs (paginated to maxRows)
      const result = await auditService.listLogs(
        ctx.tenant.tenantId,
        1,
        input.maxRows,
        input.filters || {}
      );

      // Generate CSV header
      const headers = [
        'Timestamp',
        'Action',
        'Entity Type',
        'Entity ID',
        'User ID',
        'Request ID',
        'Before',
        'After',
      ];

      // Generate CSV rows
      const rows = result.logs.map((log) => [
        log.createdAt.toISOString(),
        log.action,
        log.entityType,
        log.entityId || '',
        log.userId || '',
        log.requestId || '',
        log.before ? JSON.stringify(log.before) : '',
        log.after ? JSON.stringify(log.after) : '',
      ]);

      // Escape CSV values
      const escapeCsv = (value: string) => {
        if (value.includes(',') || value.includes('"') || value.includes('\n')) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      };

      // Build CSV string
      const csvLines = [
        headers.map(escapeCsv).join(','),
        ...rows.map((row) => row.map(escapeCsv).join(',')),
      ];

      return {
        csv: csvLines.join('\n'),
        filename: `audit-logs-${ctx.tenant.tenantSlug}-${new Date().toISOString().split('T')[0]}.csv`,
        rowCount: result.logs.length,
        totalAvailable: result.total,
      };
    }),
});

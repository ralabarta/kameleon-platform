/**
 * Backup Router
 *
 * tRPC procedures for database backup operations.
 * Requires SuperAdmin privileges.
 */

import { z } from 'zod';
import { router, superAdminProcedure } from '../trpc';
import { backupService, BACKUP_SCHEDULE_PRESETS } from '../services/backup.service';

export const backupRouter = router({
  /**
   * List all backup jobs with pagination
   */
  list: superAdminProcedure
    .input(
      z.object({
        page: z.number().min(1).optional(),
        pageSize: z.number().min(1).max(100).optional(),
        status: z.enum(['pending', 'running', 'completed', 'failed']).optional(),
      }).optional()
    )
    .query(async ({ input }) => {
      return backupService.listBackups(input);
    }),

  /**
   * Get a single backup by ID
   */
  getById: superAdminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input }) => {
      const backup = await backupService.getBackupById(input.id);
      if (!backup) {
        throw new Error('Backup not found');
      }
      return backup;
    }),

  /**
   * Create a manual backup
   */
  create: superAdminProcedure
    .mutation(async ({ ctx }) => {
      return backupService.createBackup({
        type: 'manual',
        createdById: ctx.auth?.user?.id,
      });
    }),

  /**
   * Delete a backup
   */
  delete: superAdminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input }) => {
      return backupService.deleteBackup(input.id);
    }),

  /**
   * Get backup file download info
   */
  getDownloadInfo: superAdminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input }) => {
      const info = await backupService.getBackupFilePath(input.id);
      if (!info) {
        throw new Error('Backup file not available');
      }
      // Return download URL (handled by a separate endpoint)
      return {
        available: true,
        filename: info.filename,
        downloadUrl: `/api/backup/download/${input.id}`,
      };
    }),

  /**
   * Get backup schedule configuration
   */
  getSchedule: superAdminProcedure
    .query(async () => {
      return backupService.getBackupSchedule();
    }),

  /**
   * Update backup schedule configuration
   */
  updateSchedule: superAdminProcedure
    .input(
      z.object({
        enabled: z.boolean(),
        cronExpression: z.string().min(9).max(100), // Basic cron validation
        retentionDays: z.number().min(1).max(365),
      })
    )
    .mutation(async ({ input }) => {
      return backupService.updateBackupSchedule(input);
    }),

  /**
   * Get available schedule presets
   */
  getSchedulePresets: superAdminProcedure
    .query(() => {
      return Object.entries(BACKUP_SCHEDULE_PRESETS).map(([key, value]) => ({
        key,
        label: value.label,
        cron: value.cron,
      }));
    }),

  /**
   * Manually trigger retention cleanup
   */
  runCleanup: superAdminProcedure
    .input(z.object({ retentionDays: z.number().min(1).max(365).optional() }))
    .mutation(async ({ input }) => {
      const schedule = await backupService.getBackupSchedule();
      const days = input.retentionDays ?? schedule?.retentionDays ?? 30;
      return backupService.cleanupOldBackups(days);
    }),

  /**
   * Get backup statistics
   */
  getStats: superAdminProcedure
    .query(async () => {
      const result = await backupService.listBackups({ pageSize: 100 });
      const completed = result.data.filter(b => b.status === 'completed');
      const totalSize = completed.reduce((sum, b) => sum + Number(b.size || 0), 0);
      
      return {
        totalBackups: result.total,
        completedBackups: completed.length,
        failedBackups: result.data.filter(b => b.status === 'failed').length,
        totalSize,
        totalSizeFormatted: formatBytes(totalSize),
        lastBackup: completed.length > 0 ? completed[0].createdAt : null,
      };
    }),

  /**
   * Verify backup integrity using SHA-256 checksum
   */
  verify: superAdminProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input }) => {
      return backupService.verifyBackup(input.id);
    }),
});

/**
 * Format bytes to human readable format
 */
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

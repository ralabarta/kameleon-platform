/**
 * Bulk Import Service
 *
 * Handles bulk user/data import with:
 * - CSV parsing
 * - Validation
 * - Async processing via worker
 * - Error reporting
 */

import { z } from 'zod';
import { prisma } from '@kameleon/db';
import { TRPCError } from '@trpc/server';

/**
 * Import job status
 */
export type ImportStatus = 'pending' | 'processing' | 'completed' | 'failed';

/**
 * Import row schema
 */
export const UserImportRowSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).optional(),
  role: z.string().optional(),
});

export type UserImportRow = z.infer<typeof UserImportRowSchema>;

/**
 * Import result
 */
export interface ImportResult {
  total: number;
  successful: number;
  failed: number;
  errors: Array<{
    row: number;
    email?: string;
    error: string;
  }>;
}

/**
 * Parse CSV content
 */
export function parseCSV(content: string): string[][] {
  const lines = content.trim().split('\n');
  return lines.map((line) => {
    const values: string[] = [];
    let current = '';
    let inQuotes = false;

    for (const char of line) {
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    return values;
  });
}

/**
 * Validate import data
 */
export function validateImportData(
  rows: string[][],
  headers: string[]
): { valid: UserImportRow[]; errors: ImportResult['errors'] } {
  const valid: UserImportRow[] = [];
  const errors: ImportResult['errors'] = [];

  // Find column indices
  const emailIdx = headers.findIndex((h) => h.toLowerCase() === 'email');
  const nameIdx = headers.findIndex((h) => h.toLowerCase() === 'name');
  const roleIdx = headers.findIndex((h) => h.toLowerCase() === 'role');

  if (emailIdx === -1) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'CSV must have an "email" column',
    });
  }

  // Process rows (skip header)
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0 || (row.length === 1 && !row[0])) continue;

    try {
      const data: Partial<UserImportRow> = {
        email: row[emailIdx],
        name: nameIdx >= 0 ? row[nameIdx] : undefined,
        role: roleIdx >= 0 ? row[roleIdx] : undefined,
      };

      const parsed = UserImportRowSchema.parse(data);
      valid.push(parsed);
    } catch (err) {
      errors.push({
        row: i + 1,
        email: row[emailIdx],
        error: err instanceof z.ZodError ? err.errors[0].message : 'Invalid data',
      });
    }
  }

  return { valid, errors };
}

/**
 * Bulk import service
 */
export class BulkImportService {
  /**
   * Start import job
   */
  async startImport(params: {
    tenantId: string;
    userId: string;
    csvContent: string;
    roleId?: string;
  }): Promise<{ jobId: string; preview: { total: number; valid: number; errors: number } }> {
    const { tenantId, userId, csvContent, roleId } = params;

    // Parse CSV
    const rows = parseCSV(csvContent);
    if (rows.length < 2) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'CSV must have at least a header row and one data row',
      });
    }

    const headers = rows[0];
    const { valid, errors } = validateImportData(rows, headers);

    // Create import job record
    const job = await prisma.importJob.create({
      data: {
        tenantId,
        userId,
        type: 'users',
        status: 'pending',
        totalRows: valid.length + errors.length,
        processedRows: 0,
        successfulRows: 0,
        failedRows: errors.length,
        data: JSON.stringify(valid),
        errors: JSON.stringify(errors),
        roleId,
      },
    });

    // Queue job for async processing
    // await queueBulkImport({ jobId: job.id, tenantId });

    return {
      jobId: job.id,
      preview: {
        total: valid.length + errors.length,
        valid: valid.length,
        errors: errors.length,
      },
    };
  }

  /**
   * Process import job (called by worker)
   */
  async processImport(jobId: string): Promise<ImportResult> {
    const job = await prisma.importJob.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      throw new Error(`Import job ${jobId} not found`);
    }

    // Update status
    await prisma.importJob.update({
      where: { id: jobId },
      data: { status: 'processing' },
    });

    const users: UserImportRow[] = JSON.parse(job.data as string || '[]');
    const existingErrors: ImportResult['errors'] = JSON.parse(job.errors as string || '[]');

    const result: ImportResult = {
      total: users.length + existingErrors.length,
      successful: 0,
      failed: existingErrors.length,
      errors: [...existingErrors],
    };

    // Process each user
    for (let i = 0; i < users.length; i++) {
      const userData = users[i];

      try {
        // Check if user already exists in tenant
        const existing = await prisma.membership.findFirst({
          where: {
            tenantId: job.tenantId,
            user: { email: userData.email },
          },
        });

        if (existing) {
          result.errors.push({
            row: i + 2, // +2 for header and 0-index
            email: userData.email,
            error: 'User already exists in organization',
          });
          result.failed++;
          continue;
        }

        // Create or find user
        let user = await prisma.user.findUnique({
          where: { email: userData.email },
        });

        if (!user) {
          user = await prisma.user.create({
            data: {
              email: userData.email,
              name: userData.name || userData.email.split('@')[0],
              hashedPassword: '', // Will be set on first login/password reset
            },
          });
        }

        // Create membership
        await prisma.membership.create({
          data: {
            tenantId: job.tenantId,
            userId: user.id,
            roleId: job.roleId || undefined,
            status: 'invited',
          },
        });

        result.successful++;

        // Update progress
        await prisma.importJob.update({
          where: { id: jobId },
          data: {
            processedRows: i + 1,
            successfulRows: result.successful,
          },
        });
      } catch (err) {
        result.errors.push({
          row: i + 2,
          email: userData.email,
          error: err instanceof Error ? err.message : 'Unknown error',
        });
        result.failed++;
      }
    }

    // Update final status
    await prisma.importJob.update({
      where: { id: jobId },
      data: {
        status: result.failed === result.total ? 'failed' : 'completed',
        processedRows: users.length,
        successfulRows: result.successful,
        failedRows: result.failed,
        errors: JSON.stringify(result.errors),
        completedAt: new Date(),
      },
    });

    return result;
  }

  /**
   * Get import job status
   */
  async getJobStatus(jobId: string, tenantId: string): Promise<{
    status: ImportStatus;
    progress: number;
    result?: ImportResult;
  }> {
    const job = await prisma.importJob.findFirst({
      where: { id: jobId, tenantId },
    });

    if (!job) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Import job not found',
      });
    }

    const progress = job.totalRows > 0
      ? Math.round((job.processedRows / job.totalRows) * 100)
      : 0;

    return {
      status: job.status as ImportStatus,
      progress,
      result: job.status === 'completed' || job.status === 'failed'
        ? {
            total: job.totalRows,
            successful: job.successfulRows,
            failed: job.failedRows,
            errors: JSON.parse(job.errors as string || '[]'),
          }
        : undefined,
    };
  }
}

// Singleton
export const bulkImportService = new BulkImportService();

export default bulkImportService;

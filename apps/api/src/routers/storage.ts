/**
 * Storage Router
 *
 * tRPC procedures for file upload/download operations.
 */

import { z } from 'zod';
import { router, tenantProcedure } from '../trpc';
import { storageService, UPLOAD_CONFIG, validateFile, STORAGE_BUCKETS } from '@kameleon/storage';
import { prisma } from '@kameleon/db';
import { TRPCError } from '@trpc/server';

export const storageRouter = router({
  /**
   * Get upload URL for direct browser upload
   */
  getUploadUrl: tenantProcedure
    .input(
      z.object({
        filename: z.string().min(1).max(255),
        mimeType: z.string(),
        size: z.number().positive(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Validate file
      const validation = validateFile({
        name: input.filename,
        type: input.mimeType,
        size: input.size,
      });

      if (!validation.valid) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: validation.error,
        });
      }

      // For now, return info for client-side upload
      // In production, generate a presigned upload URL
      return {
        bucket: STORAGE_BUCKETS.TENANT_FILES,
        path: `${ctx.tenant.tenantId}/${Date.now()}-${input.filename}`,
        maxSize: UPLOAD_CONFIG.maxFileSize,
      };
    }),

  /**
   * Confirm upload and save metadata
   */
  confirmUpload: tenantProcedure
    .input(
      z.object({
        path: z.string(),
        filename: z.string(),
        mimeType: z.string(),
        size: z.number(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Create file record in database
      const file = await prisma.file.create({
        data: {
          tenantId: ctx.tenant.tenantId,
          userId: ctx.user.id,
          filename: input.filename,
          mimeType: input.mimeType,
          size: input.size,
          path: input.path,
          bucket: STORAGE_BUCKETS.TENANT_FILES,
        },
      });

      return {
        id: file.id,
        filename: file.filename,
        size: file.size,
      };
    }),

  /**
   * Get download URL for file
   */
  getDownloadUrl: tenantProcedure
    .input(
      z.object({
        fileId: z.string().uuid(),
      })
    )
    .query(async ({ ctx, input }) => {
      // Get file from database
      const file = await prisma.file.findFirst({
        where: {
          id: input.fileId,
          tenantId: ctx.tenant.tenantId,
          deletedAt: null,
        },
      });

      if (!file) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'File not found',
        });
      }

      // Get signed URL
      const url = await storageService.getDownloadUrl({
        tenantId: ctx.tenant.tenantId,
        path: file.path,
        bucket: file.bucket,
      });

      return {
        url,
        filename: file.filename,
        mimeType: file.mimeType,
        size: file.size,
      };
    }),

  /**
   * List files for current tenant
   */
  list: tenantProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      const [files, total] = await Promise.all([
        prisma.file.findMany({
          where: {
            tenantId: ctx.tenant.tenantId,
            deletedAt: null,
          },
          orderBy: { createdAt: 'desc' },
          take: input.limit,
          skip: input.offset,
          select: {
            id: true,
            filename: true,
            mimeType: true,
            size: true,
            createdAt: true,
            user: {
              select: { name: true },
            },
          },
        }),
        prisma.file.count({
          where: {
            tenantId: ctx.tenant.tenantId,
            deletedAt: null,
          },
        }),
      ]);

      return {
        files,
        total,
        hasMore: input.offset + files.length < total,
      };
    }),

  /**
   * Delete file
   */
  delete: tenantProcedure
    .input(
      z.object({
        fileId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Get file from database
      const file = await prisma.file.findFirst({
        where: {
          id: input.fileId,
          tenantId: ctx.tenant.tenantId,
          deletedAt: null,
        },
      });

      if (!file) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'File not found',
        });
      }

      // Delete from storage
      await storageService.deleteFile({
        tenantId: ctx.tenant.tenantId,
        path: file.path,
        bucket: file.bucket,
      });

      // Soft delete from database
      await prisma.file.update({
        where: { id: input.fileId },
        data: { deletedAt: new Date() },
      });

      return { success: true };
    }),

  /**
   * Get storage usage
   */
  usage: tenantProcedure.query(async ({ ctx }) => {
    const stats = await prisma.file.aggregate({
      where: {
        tenantId: ctx.tenant.tenantId,
        deletedAt: null,
      },
      _sum: { size: true },
      _count: true,
    });

    return {
      totalBytes: stats._sum.size || 0,
      fileCount: stats._count || 0,
      // Could add quota limits based on plan
    };
  }),
});

/**
 * Storage Service
 *
 * File upload/download with tenant isolation using Supabase Storage.
 */

import { getSupabaseAdminClient, STORAGE_BUCKETS, isSupabaseConfigured } from './supabase-client';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';

/**
 * File metadata schema
 */
export const FileMetadataSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  userId: z.string().uuid(),
  filename: z.string(),
  originalName: z.string(),
  mimeType: z.string(),
  size: z.number(),
  bucket: z.string(),
  path: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type FileMetadata = z.infer<typeof FileMetadataSchema>;

/**
 * Upload configuration
 */
export const UPLOAD_CONFIG = {
  /** Max file size in bytes (10MB) */
  maxFileSize: 10 * 1024 * 1024,
  /** Allowed MIME types */
  allowedMimeTypes: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv',
  ],
  /** Signed URL expiry in seconds */
  signedUrlExpiry: 3600, // 1 hour
};

/**
 * Generate tenant-isolated storage path
 */
export function getTenantPath(tenantId: string, filename: string): string {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  const safeFilename = filename.replace(/[^a-zA-Z0-9.-]/g, '_');
  return `${tenantId}/${timestamp}-${randomSuffix}-${safeFilename}`;
}

/**
 * Validate file before upload
 */
export function validateFile(
  file: { size: number; type: string; name: string },
  options?: {
    maxSize?: number;
    allowedTypes?: string[];
  }
): { valid: boolean; error?: string } {
  const maxSize = options?.maxSize ?? UPLOAD_CONFIG.maxFileSize;
  const allowedTypes = options?.allowedTypes ?? UPLOAD_CONFIG.allowedMimeTypes;

  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File too large. Max size: ${Math.round(maxSize / 1024 / 1024)}MB`,
    };
  }

  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type not allowed: ${file.type}`,
    };
  }

  return { valid: true };
}

/**
 * Storage Service class
 */
export class StorageService {
  private supabase = getSupabaseAdminClient();

  /**
   * Upload file to storage
   */
  async uploadFile(params: {
    tenantId: string;
    userId: string;
    file: Buffer | Blob;
    filename: string;
    mimeType: string;
    bucket?: string;
  }): Promise<{
    path: string;
    url: string;
  }> {
    if (!isSupabaseConfigured()) {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Storage not configured',
      });
    }

    const bucket = params.bucket ?? STORAGE_BUCKETS.TENANT_FILES;
    const path = getTenantPath(params.tenantId, params.filename);

    const { data, error } = await this.supabase.storage
      .from(bucket)
      .upload(path, params.file, {
        contentType: params.mimeType,
        upsert: false,
      });

    if (error) {
      console.error('[Storage] Upload failed:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to upload file',
      });
    }

    // Generate signed URL
    const { data: urlData } = await this.supabase.storage
      .from(bucket)
      .createSignedUrl(path, UPLOAD_CONFIG.signedUrlExpiry);

    return {
      path: data.path,
      url: urlData?.signedUrl || '',
    };
  }

  /**
   * Get signed download URL
   */
  async getDownloadUrl(params: {
    tenantId: string;
    path: string;
    bucket?: string;
    expirySeconds?: number;
  }): Promise<string> {
    if (!isSupabaseConfigured()) {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Storage not configured',
      });
    }

    // Validate tenant ownership
    if (!params.path.startsWith(params.tenantId + '/')) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Access denied to this file',
      });
    }

    const bucket = params.bucket ?? STORAGE_BUCKETS.TENANT_FILES;
    const expiry = params.expirySeconds ?? UPLOAD_CONFIG.signedUrlExpiry;

    const { data, error } = await this.supabase.storage
      .from(bucket)
      .createSignedUrl(params.path, expiry);

    if (error || !data?.signedUrl) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'File not found',
      });
    }

    return data.signedUrl;
  }

  /**
   * Delete file from storage
   */
  async deleteFile(params: {
    tenantId: string;
    path: string;
    bucket?: string;
  }): Promise<void> {
    if (!isSupabaseConfigured()) {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Storage not configured',
      });
    }

    // Validate tenant ownership
    if (!params.path.startsWith(params.tenantId + '/')) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Access denied to this file',
      });
    }

    const bucket = params.bucket ?? STORAGE_BUCKETS.TENANT_FILES;

    const { error } = await this.supabase.storage
      .from(bucket)
      .remove([params.path]);

    if (error) {
      console.error('[Storage] Delete failed:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete file',
      });
    }
  }

  /**
   * List files for tenant
   */
  async listFiles(params: {
    tenantId: string;
    bucket?: string;
    path?: string;
    limit?: number;
    offset?: number;
  }): Promise<Array<{
    name: string;
    id: string;
    size: number;
    createdAt: string;
  }>> {
    if (!isSupabaseConfigured()) {
      return [];
    }

    const bucket = params.bucket ?? STORAGE_BUCKETS.TENANT_FILES;
    const folderPath = params.path
      ? `${params.tenantId}/${params.path}`
      : params.tenantId;

    const { data, error } = await this.supabase.storage
      .from(bucket)
      .list(folderPath, {
        limit: params.limit ?? 100,
        offset: params.offset ?? 0,
      });

    if (error) {
      console.error('[Storage] List failed:', error);
      return [];
    }

    return (data || []).map((file) => ({
      name: file.name,
      id: file.id,
      size: file.metadata?.size || 0,
      createdAt: file.created_at,
    }));
  }

  /**
   * Get storage usage for tenant
   */
  async getUsage(tenantId: string): Promise<{
    totalBytes: number;
    fileCount: number;
  }> {
    const files = await this.listFiles({ tenantId, limit: 1000 });

    return {
      totalBytes: files.reduce((sum, f) => sum + f.size, 0),
      fileCount: files.length,
    };
  }
}

// Singleton instance
export const storageService = new StorageService();

export default storageService;

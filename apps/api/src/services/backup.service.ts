/**
 * Backup Service
 *
 * Handles database backup operations for SuperAdmin.
 * Supports manual and scheduled backups with retention policies.
 * Uses Prisma-based data export (compatible with Supabase and any PostgreSQL).
 * 
 * Security Features:
 * - AES-256-GCM encryption for backup files
 * - SHA-256 checksum for integrity validation
 */

import { prisma, enableTenantBypass, disableTenantBypass } from '@kameleon/db';
import * as fs from 'fs';
import * as path from 'path';
import * as zlib from 'zlib';
import * as crypto from 'crypto';


// ================================
// Configuration
// ================================

const BACKUP_DIR = process.env.BACKUP_DIR || path.join(process.cwd(), 'backups');
const DEFAULT_RETENTION_DAYS = parseInt(process.env.BACKUP_RETENTION_DAYS || '30', 10);
const ENCRYPTION_KEY = process.env.BACKUP_ENCRYPTION_KEY || '';
const ENCRYPTION_ALGORITHM = 'aes-256-gcm';

// Validate encryption key length (must be 32 bytes for AES-256)
function getEncryptionKey(): Buffer | null {
  if (!ENCRYPTION_KEY) {
    return null;
  }
  try {
    const key = Buffer.from(ENCRYPTION_KEY, 'base64');
    if (key.length !== 32) {
      console.warn('BACKUP_ENCRYPTION_KEY must be 32 bytes (256 bits). Encryption disabled.');
      return null;
    }
    return key;
  } catch {
    console.warn('Invalid BACKUP_ENCRYPTION_KEY format. Encryption disabled.');
    return null;
  }
}

// Cron expression presets for user-friendly selection
export const BACKUP_SCHEDULE_PRESETS = {
  hourly: { label: 'Every Hour', cron: '0 * * * *' },
  daily: { label: 'Daily at 2:00 AM', cron: '0 2 * * *' },
  weekly: { label: 'Weekly (Sunday 2:00 AM)', cron: '0 2 * * 0' },
  monthly: { label: 'Monthly (1st at 2:00 AM)', cron: '0 2 1 * *' },
};

// ================================
// Helper Functions
// ================================

function ensureBackupDir(): void {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

function generateBackupFilename(): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return `backup_${timestamp}.sql.gz`;
}

function getBackupPath(filename: string): string {
  return path.join(BACKUP_DIR, filename);
}

// Calculate next run time from cron expression (simple implementation)
function calculateNextRun(cronExpression: string): Date {
  // For simplicity, we'll calculate a rough next run based on the cron
  const now = new Date();
  const parts = cronExpression.split(' ');
  if (parts.length !== 5) return new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const [minute, hour] = parts.map(p => p === '*' ? -1 : parseInt(p, 10));
  const next = new Date(now);
  
  if (hour >= 0) {
    next.setHours(hour, minute >= 0 ? minute : 0, 0, 0);
    if (next <= now) {
      next.setDate(next.getDate() + 1);
    }
  } else if (minute >= 0) {
    next.setMinutes(minute, 0, 0);
    if (next <= now) {
      next.setHours(next.getHours() + 1);
    }
  } else {
    next.setTime(now.getTime() + 60 * 60 * 1000);
  }

  return next;
}

// ================================
// Encryption & Security Functions
// ================================

interface EncryptionResult {
  encrypted: Buffer;
  iv: string;
  authTag: string;
}

/**
 * Encrypt data using AES-256-GCM
 */
function encryptData(data: Buffer): EncryptionResult | null {
  const key = getEncryptionKey();
  if (!key) {
    return null;
  }

  const iv = crypto.randomBytes(12); // 96-bit IV for GCM
  const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    encrypted,
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex'),
  };
}

/**
 * Decrypt data using AES-256-GCM
 */
function decryptData(encrypted: Buffer, ivHex: string, authTagHex: string): Buffer | null {
  const key = getEncryptionKey();
  if (!key) {
    return null;
  }

  try {
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    return Buffer.concat([decipher.update(encrypted), decipher.final()]);
  } catch {
    return null;
  }
}

/**
 * Calculate SHA-256 checksum
 */
function calculateChecksum(data: Buffer): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Verify checksum matches
 */
function verifyChecksum(data: Buffer, expectedChecksum: string): boolean {
  const actualChecksum = calculateChecksum(data);
  return actualChecksum === expectedChecksum;
}

// ================================
// Backup Operations
// ================================

export interface CreateBackupOptions {
  type?: 'manual' | 'scheduled';
  createdById?: string;
}

export interface BackupJobResult {
  id: string;
  filename: string;
  status: string;
  size: bigint | null;
  createdAt: Date;
  completedAt: Date | null;
  error: string | null;
  type: string;
  checksum: string | null;
  encryptionIv: string | null;
  authTag: string | null;
  isEncrypted: boolean;
}

/**
 * Create a new database backup using Prisma data export
 * Works with Supabase and any PostgreSQL environment
 */
export async function createBackup(options: CreateBackupOptions = {}): Promise<BackupJobResult> {
  ensureBackupDir();
  
  const filename = generateBackupFilename();
  const backupPath = getBackupPath(filename);
  
  enableTenantBypass();
  try {
    // Create backup job record
    const job = await prisma.backupJob.create({
      data: {
        filename,
        status: 'running',
        type: options.type || 'manual',
        createdById: options.createdById,
      },
    });

    try {
      // Export all tables using Prisma queries
      const backupData = await exportAllTables();
      
      // Convert to JSON and compress
      const jsonData = JSON.stringify(backupData, (_key, value) => {
        // Handle BigInt serialization
        if (typeof value === 'bigint') {
          return value.toString();
        }
        return value;
      }, 2);
      
      const gzipped = zlib.gzipSync(Buffer.from(jsonData, 'utf-8'));
      
      // Calculate checksum of compressed data before encryption
      const checksum = calculateChecksum(gzipped);
      
      // Encrypt if encryption key is available
      const encryptionResult = encryptData(gzipped);
      let finalData: Buffer;
      let encryptionIv: string | null = null;
      let authTag: string | null = null;
      const isEncrypted = encryptionResult !== null;
      
      if (encryptionResult) {
        finalData = encryptionResult.encrypted;
        encryptionIv = encryptionResult.iv;
        authTag = encryptionResult.authTag;
      } else {
        finalData = gzipped;
      }
      
      fs.writeFileSync(backupPath, finalData);
      const stats = fs.statSync(backupPath);

      // Update job as completed with security fields
      const completedJob = await prisma.backupJob.update({
        where: { id: job.id },
        data: {
          status: 'completed',
          size: BigInt(stats.size),
          completedAt: new Date(),
          checksum,
          encryptionIv,
          authTag,
          isEncrypted,
        },
      });

      return completedJob;
    } catch (error) {
      // Update job as failed
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      const failedJob = await prisma.backupJob.update({
        where: { id: job.id },
        data: {
          status: 'failed',
          error: errorMessage,
          completedAt: new Date(),
        },
      });

      // Clean up partial file if exists
      if (fs.existsSync(backupPath)) {
        fs.unlinkSync(backupPath);
      }

      return failedJob;
    }
  } finally {
    disableTenantBypass();
  }
}

/**
 * Export all database tables using Prisma
 */
async function exportAllTables(): Promise<Record<string, unknown[]>> {
  const backup: Record<string, unknown[]> = {};
  
  // Export each table - order matters for foreign key relationships
  // Core tables first, then dependent tables
  
  try {
    backup.users = await prisma.user.findMany();
  } catch { backup.users = []; }
  
  try {
    backup.tenants = await prisma.tenant.findMany();
  } catch { backup.tenants = []; }
  
  try {
    backup.memberships = await prisma.membership.findMany();
  } catch { backup.memberships = []; }
  
  try {
    backup.roles = await prisma.role.findMany();
  } catch { backup.roles = []; }
  
  try {
    backup.permissions = await prisma.permission.findMany();
  } catch { backup.permissions = []; }
  
  try {
    backup.rolePermissions = await prisma.rolePermission.findMany();
  } catch { backup.rolePermissions = []; }
  
  try {
    backup.subscriptionPlans = await prisma.subscriptionPlan.findMany();
  } catch { backup.subscriptionPlans = []; }
  
  try {
    backup.subscriptions = await prisma.subscription.findMany();
  } catch { backup.subscriptions = []; }
  
  try {
    backup.platformModules = await prisma.platformModule.findMany();
  } catch { backup.platformModules = []; }
  
  try {
    backup.tenantModules = await prisma.tenantModule.findMany();
  } catch { backup.tenantModules = []; }
  
  try {
    backup.platformSettings = await prisma.platformSettings.findMany();
  } catch { backup.platformSettings = []; }
  
  try {
    backup.currencies = await prisma.currency.findMany();
  } catch { backup.currencies = []; }
  
  try {
    backup.countries = await prisma.country.findMany();
  } catch { backup.countries = []; }
  
  try {
    backup.countryStates = await prisma.countryState.findMany();
  } catch { backup.countryStates = []; }
  
  try {
    backup.contacts = await prisma.contact.findMany();
  } catch { backup.contacts = []; }
  
  try {
    backup.contactTags = await prisma.contactTag.findMany();
  } catch { backup.contactTags = []; }
  
  try {
    backup.contactAddresses = await prisma.contactAddress.findMany();
  } catch { backup.contactAddresses = []; }
  
  try {
    backup.contactNotes = await prisma.contactNote.findMany();
  } catch { backup.contactNotes = []; }
  
  try {
    backup.auditLogs = await prisma.auditLog.findMany({ take: 10000 }); // Limit audit logs
  } catch { backup.auditLogs = []; }
  
  try {
    backup.userGroups = await prisma.userGroup.findMany();
  } catch { backup.userGroups = []; }
  
  try {
    backup.userGroupMemberships = await prisma.userGroupMembership.findMany();
  } catch { backup.userGroupMemberships = []; }
  
  try {
    backup.userPreferences = await prisma.userPreferences.findMany();
  } catch { backup.userPreferences = []; }
  
  // Add metadata
  backup._metadata = [{
    version: '1.0',
    createdAt: new Date().toISOString(),
    tableCount: Object.keys(backup).filter(k => k !== '_metadata').length,
    totalRecords: Object.entries(backup)
      .filter(([k]) => k !== '_metadata')
      .reduce((sum, [, v]) => sum + (v as unknown[]).length, 0),
  }];
  
  return backup;
}


/**
 * List all backup jobs with pagination
 */
export async function listBackups(options?: {
  page?: number;
  pageSize?: number;
  status?: string;
}): Promise<{ data: BackupJobResult[]; total: number; page: number; pageSize: number; totalPages: number }> {
  const page = options?.page ?? 1;
  const pageSize = options?.pageSize ?? 10;
  const skip = (page - 1) * pageSize;

  enableTenantBypass();
  try {
    const where = options?.status ? { status: options.status } : {};

    const [jobs, total] = await Promise.all([
      prisma.backupJob.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.backupJob.count({ where }),
    ]);

    return {
      data: jobs,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Get a single backup job by ID
 */
export async function getBackupById(id: string): Promise<BackupJobResult | null> {
  enableTenantBypass();
  try {
    return await prisma.backupJob.findUnique({ where: { id } });
  } finally {
    disableTenantBypass();
  }
}

/**
 * Delete a backup (file and record)
 */
export async function deleteBackup(id: string): Promise<{ success: boolean }> {
  enableTenantBypass();
  try {
    const job = await prisma.backupJob.findUnique({ where: { id } });
    
    if (!job) {
      throw new Error('Backup not found');
    }

    // Delete file if exists
    const backupPath = getBackupPath(job.filename);
    if (fs.existsSync(backupPath)) {
      fs.unlinkSync(backupPath);
    }

    // Delete record
    await prisma.backupJob.delete({ where: { id } });

    return { success: true };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Get backup file path for download
 */
export async function getBackupFilePath(id: string): Promise<{ path: string; filename: string } | null> {
  enableTenantBypass();
  try {
    const job = await prisma.backupJob.findUnique({ where: { id } });
    
    if (!job || job.status !== 'completed') {
      return null;
    }

    const backupPath = getBackupPath(job.filename);
    if (!fs.existsSync(backupPath)) {
      return null;
    }

    return { path: backupPath, filename: job.filename };
  } finally {
    disableTenantBypass();
  }
}

// ================================
// Schedule Management
// ================================

/**
 * Get backup schedule configuration
 */
export async function getBackupSchedule(): Promise<{
  enabled: boolean;
  cronExpression: string;
  retentionDays: number;
  lastRunAt: Date | null;
  nextRunAt: Date | null;
} | null> {
  enableTenantBypass();
  try {
    const schedule = await prisma.backupSchedule.findFirst({
      orderBy: { createdAt: 'desc' },
    });

    if (!schedule) {
      return {
        enabled: false,
        cronExpression: BACKUP_SCHEDULE_PRESETS.daily.cron,
        retentionDays: DEFAULT_RETENTION_DAYS,
        lastRunAt: null,
        nextRunAt: null,
      };
    }

    return {
      enabled: schedule.enabled,
      cronExpression: schedule.cronExpression,
      retentionDays: schedule.retentionDays,
      lastRunAt: schedule.lastRunAt,
      nextRunAt: schedule.nextRunAt,
    };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Update backup schedule configuration
 */
export async function updateBackupSchedule(input: {
  enabled: boolean;
  cronExpression: string;
  retentionDays: number;
}): Promise<{ success: boolean }> {
  enableTenantBypass();
  try {
    const existing = await prisma.backupSchedule.findFirst({
      orderBy: { createdAt: 'desc' },
    });

    const nextRunAt = input.enabled ? calculateNextRun(input.cronExpression) : null;

    if (existing) {
      await prisma.backupSchedule.update({
        where: { id: existing.id },
        data: {
          enabled: input.enabled,
          cronExpression: input.cronExpression,
          retentionDays: input.retentionDays,
          nextRunAt,
        },
      });
    } else {
      await prisma.backupSchedule.create({
        data: {
          enabled: input.enabled,
          cronExpression: input.cronExpression,
          retentionDays: input.retentionDays,
          nextRunAt,
        },
      });
    }

    return { success: true };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Run scheduled backup (called by cron job)
 */
export async function runScheduledBackup(): Promise<BackupJobResult | null> {
  enableTenantBypass();
  try {
    const schedule = await prisma.backupSchedule.findFirst({
      where: { enabled: true },
    });

    if (!schedule) {
      return null;
    }

    // Create backup
    const result = await createBackup({ type: 'scheduled' });

    // Update schedule timestamps
    const nextRunAt = calculateNextRun(schedule.cronExpression);
    await prisma.backupSchedule.update({
      where: { id: schedule.id },
      data: {
        lastRunAt: new Date(),
        nextRunAt,
      },
    });

    // Cleanup old backups based on retention policy
    await cleanupOldBackups(schedule.retentionDays);

    return result;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Clean up backups older than retention period
 */
export async function cleanupOldBackups(retentionDays: number): Promise<{ deleted: number }> {
  enableTenantBypass();
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    const oldBackups = await prisma.backupJob.findMany({
      where: {
        createdAt: { lt: cutoffDate },
        status: 'completed',
      },
    });

    let deleted = 0;
    for (const backup of oldBackups) {
      try {
        const backupPath = getBackupPath(backup.filename);
        if (fs.existsSync(backupPath)) {
          fs.unlinkSync(backupPath);
        }
        await prisma.backupJob.delete({ where: { id: backup.id } });
        deleted++;
      } catch (error) {
        console.error(`Failed to delete backup ${backup.id}:`, error);
      }
    }

    return { deleted };
  } finally {
    disableTenantBypass();
  }
}

// ================================
// Export
// ================================

export interface VerifyBackupResult {
  valid: boolean;
  checksum: string | null;
  expectedChecksum: string | null;
  isEncrypted: boolean;
  message: string;
}

/**
 * Verify backup integrity using SHA-256 checksum
 */
export async function verifyBackup(id: string): Promise<VerifyBackupResult> {
  enableTenantBypass();
  try {
    const job = await prisma.backupJob.findUnique({ where: { id } });
    
    if (!job) {
      return {
        valid: false,
        checksum: null,
        expectedChecksum: null,
        isEncrypted: false,
        message: 'Backup not found',
      };
    }

    if (job.status !== 'completed') {
      return {
        valid: false,
        checksum: null,
        expectedChecksum: job.checksum,
        isEncrypted: job.isEncrypted,
        message: `Backup status is "${job.status}", cannot verify`,
      };
    }

    const backupPath = getBackupPath(job.filename);
    if (!fs.existsSync(backupPath)) {
      return {
        valid: false,
        checksum: null,
        expectedChecksum: job.checksum,
        isEncrypted: job.isEncrypted,
        message: 'Backup file not found on disk',
      };
    }

    const fileData = fs.readFileSync(backupPath);
    let dataToVerify: Buffer;

    // Decrypt if encrypted
    if (job.isEncrypted && job.encryptionIv && job.authTag) {
      const decrypted = decryptData(fileData, job.encryptionIv, job.authTag);
      if (!decrypted) {
        return {
          valid: false,
          checksum: null,
          expectedChecksum: job.checksum,
          isEncrypted: true,
          message: 'Failed to decrypt backup (invalid key or corrupted data)',
        };
      }
      dataToVerify = decrypted;
    } else {
      dataToVerify = fileData;
    }

    // Calculate and verify checksum
    const actualChecksum = calculateChecksum(dataToVerify);
    const isValid = job.checksum ? verifyChecksum(dataToVerify, job.checksum) : true;

    return {
      valid: isValid,
      checksum: actualChecksum,
      expectedChecksum: job.checksum,
      isEncrypted: job.isEncrypted,
      message: isValid ? 'Backup integrity verified' : 'Checksum mismatch - backup may be corrupted',
    };
  } finally {
    disableTenantBypass();
  }
}

export const backupService = {
  createBackup,
  listBackups,
  getBackupById,
  deleteBackup,
  getBackupFilePath,
  getBackupSchedule,
  updateBackupSchedule,
  runScheduledBackup,
  cleanupOldBackups,
  verifyBackup,
  BACKUP_SCHEDULE_PRESETS,
};

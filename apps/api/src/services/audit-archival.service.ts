/**
 * Audit Log Archival Service
 *
 * Manages audit log retention and archival:
 * - Configurable retention periods
 * - Archival to cold storage (file/S3)
 * - Automated cleanup of old logs
 */

import { prisma } from '@kameleon/db';
import { logger } from '../lib/logger';

/**
 * Archival configuration
 */
export interface ArchivalConfig {
  /** Days to keep logs before archival */
  retentionDays: number;
  /** Days to keep archived logs before deletion */
  archiveRetentionDays: number;
  /** Batch size for archival operations */
  batchSize: number;
}

/**
 * Default configuration
 */
const DEFAULT_CONFIG: ArchivalConfig = {
  retentionDays: 90,        // 3 months active
  archiveRetentionDays: 365, // 1 year archived
  batchSize: 1000,
};

/**
 * Archival result
 */
export interface ArchivalResult {
  archived: number;
  deleted: number;
  errors: string[];
  duration: number;
}

/**
 * Archive format for storage
 */
interface ArchivedAuditLog {
  id: string;
  tenantId: string;
  userId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  requestId: string | null;
  timestamp: string;
}

/**
 * Audit Log Archival Service
 */
export class AuditArchivalService {
  private config: ArchivalConfig;

  constructor(config: Partial<ArchivalConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Get logs ready for archival (older than retention period)
   */
  async getLogsForArchival(tenantId?: string): Promise<{
    count: number;
    oldestDate: Date | null;
    newestDate: Date | null;
  }> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - this.config.retentionDays);

    const where = {
      timestamp: { lt: cutoffDate },
      ...(tenantId && { tenantId }),
    };

    const [count, oldest, newest] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findFirst({
        where,
        orderBy: { timestamp: 'asc' },
        select: { timestamp: true },
      }),
      prisma.auditLog.findFirst({
        where,
        orderBy: { timestamp: 'desc' },
        select: { timestamp: true },
      }),
    ]);

    return {
      count,
      oldestDate: oldest?.timestamp || null,
      newestDate: newest?.timestamp || null,
    };
  }

  /**
   * Archive old logs to JSON format
   *
   * Returns logs as JSON for storage in file/S3/etc.
   */
  async archiveToJson(tenantId?: string): Promise<{
    data: string;
    count: number;
    dateRange: { from: Date; to: Date } | null;
  }> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - this.config.retentionDays);

    const where = {
      timestamp: { lt: cutoffDate },
      ...(tenantId && { tenantId }),
    };

    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: { timestamp: 'asc' },
      take: this.config.batchSize,
    });

    if (logs.length === 0) {
      return { data: '[]', count: 0, dateRange: null };
    }

    const archivedLogs: ArchivedAuditLog[] = logs.map((log) => ({
      id: log.id,
      tenantId: log.tenantId,
      userId: log.userId,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      before: log.before,
      after: log.after,
      requestId: log.requestId,
      timestamp: log.timestamp.toISOString(),
    }));

    return {
      data: JSON.stringify(archivedLogs, null, 2),
      count: logs.length,
      dateRange: {
        from: logs[0].timestamp,
        to: logs[logs.length - 1].timestamp,
      },
    };
  }

  /**
   * Delete archived logs from database
   *
   * Call this AFTER successfully storing the archive.
   */
  async deleteArchivedLogs(
    tenantId?: string,
    beforeDate?: Date
  ): Promise<number> {
    const cutoffDate = beforeDate || new Date();
    if (!beforeDate) {
      cutoffDate.setDate(cutoffDate.getDate() - this.config.retentionDays);
    }

    const where = {
      timestamp: { lt: cutoffDate },
      ...(tenantId && { tenantId }),
    };

    const result = await prisma.auditLog.deleteMany({
      where,
    });

    logger.info({ count: result.count }, 'Deleted archived audit logs');
    return result.count;
  }

  /**
   * Run full archival process
   *
   * 1. Identify logs for archival
   * 2. Create archive (returns JSON)
   * 3. Caller should store archive, then call deleteArchivedLogs
   */
  async runArchival(tenantId?: string): Promise<ArchivalResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let archived = 0;
    let deleted = 0;

    try {
      // Get stats
      const stats = await this.getLogsForArchival(tenantId);
      logger.info({ count: stats.count, tenantId }, 'Found logs for archival');

      if (stats.count === 0) {
        return {
          archived: 0,
          deleted: 0,
          errors: [],
          duration: Date.now() - startTime,
        };
      }

      // Create archive
      const archive = await this.archiveToJson(tenantId);
      archived = archive.count;

      // In a real implementation, you would:
      // 1. Write archive.data to S3/file storage
      // 2. Only after successful write, delete from DB
      //
      // For now, we just log
      logger.info(
        {
          count: archive.count,
          dateFrom: archive.dateRange?.from?.toISOString(),
          dateTo: archive.dateRange?.to?.toISOString(),
        },
        'Created audit log archive'
      );

      // Note: In production, uncomment after storing archive:
      // deleted = await this.deleteArchivedLogs(tenantId, archive.dateRange?.to);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : 'Unknown error');
      logger.error({ err: error }, 'Error during audit log archival');
    }

    return {
      archived,
      deleted,
      errors,
      duration: Date.now() - startTime,
    };
  }

  /**
   * Get archival statistics for monitoring
   */
  async getStats(): Promise<{
    totalLogs: number;
    logsToArchive: number;
    oldestLog: Date | null;
    averageLogsPerDay: number;
    estimatedStorageMB: number;
  }> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - this.config.retentionDays);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [totalLogs, logsToArchive, oldest, recentLogs] = await Promise.all([
      prisma.auditLog.count(),
      prisma.auditLog.count({
        where: { timestamp: { lt: cutoffDate } },
      }),
      prisma.auditLog.findFirst({
        orderBy: { timestamp: 'asc' },
        select: { timestamp: true },
      }),
      prisma.auditLog.count({
        where: { timestamp: { gte: thirtyDaysAgo } },
      }),
    ]);

    const averageLogsPerDay = recentLogs / 30;
    // Rough estimate: average log entry ~1KB
    const estimatedStorageMB = (totalLogs * 1024) / (1024 * 1024);

    return {
      totalLogs,
      logsToArchive,
      oldestLog: oldest?.timestamp || null,
      averageLogsPerDay: Math.round(averageLogsPerDay),
      estimatedStorageMB: Math.round(estimatedStorageMB * 100) / 100,
    };
  }
}

// Export default instance
export const auditArchivalService = new AuditArchivalService();

export default AuditArchivalService;

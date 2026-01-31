/**
 * Audit Service
 *
 * Business logic for audit log queries and filtering.
 */

import { prisma } from '@kameleon/db';
import { AuditEvent, AUDIT_ACTIONS, ENTITY_TYPES } from '@kameleon/platform-types';

/**
 * Audit log entry as returned from database
 */
export interface AuditLogEntry {
  id: string;
  tenantId: string;
  userId: string | null;
  userName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  before: any;
  after: any;
  requestId: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
}

/**
 * Pagination result for audit logs
 */
export interface AuditLogPageResult {
  logs: AuditLogEntry[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Filter options for audit logs
 */
export interface AuditLogFilters {
  action?: string;
  entityType?: string;
  entityId?: string;
  userId?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

/**
 * Audit service
 */
export const auditService = {
  /**
   * List audit logs with pagination and filters
   */
  async listLogs(
    tenantId: string,
    page: number = 1,
    pageSize: number = 25,
    filters: AuditLogFilters = {}
  ): Promise<AuditLogPageResult> {
    const where: any = { tenantId };

    if (filters.action) {
      where.action = filters.action;
    }
    if (filters.entityType) {
      where.entityType = filters.entityType;
    }
    if (filters.entityId) {
      where.entityId = filters.entityId;
    }
    if (filters.userId) {
      where.userId = filters.userId;
    }
    if (filters.dateFrom || filters.dateTo) {
      where.timestamp = {};
      if (filters.dateFrom) {
        where.timestamp.gte = filters.dateFrom;
      }
      if (filters.dateTo) {
        where.timestamp.lte = filters.dateTo;
      }
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          user: {
            select: {
              name: true,
            },
          },
        },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      logs: logs.map((log) => ({
        id: log.id,
        tenantId: log.tenantId,
        userId: log.userId,
        userName: log.user?.name || null,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        before: log.before,
        after: log.after,
        requestId: log.requestId,
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        createdAt: log.timestamp,
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  },

  /**
   * Get single audit log entry
   */
  async getLog(tenantId: string, logId: string): Promise<AuditLogEntry | null> {
    const log = await prisma.auditLog.findFirst({
      where: { id: logId, tenantId },
      include: {
        user: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!log) return null;

    return {
      id: log.id,
      tenantId: log.tenantId,
      userId: log.userId,
      userName: log.user?.name || null,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      before: log.before,
      after: log.after,
      requestId: log.requestId,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      createdAt: log.timestamp,
    };
  },

  /**
   * Write an audit event to the database
   */
  async writeEvent(event: AuditEvent): Promise<void> {
    await prisma.auditLog.create({
      data: {
        tenantId: event.tenantId,
        userId: event.userId,
        action: event.action,
        entityType: event.entityType,
        entityId: event.entityId,
        before: event.before,
        after: event.after,
        requestId: event.requestId,
        ipAddress: event.ipAddress || null,
        userAgent: event.userAgent || null,
        timestamp: event.timestamp,
      },
    });
  },

  /**
   * Write multiple audit events in batch
   */
  async writeEventsBatch(events: AuditEvent[]): Promise<void> {
    await prisma.auditLog.createMany({
      data: events.map((event) => ({
        tenantId: event.tenantId,
        userId: event.userId,
        action: event.action,
        entityType: event.entityType,
        entityId: event.entityId,
        before: event.before,
        after: event.after,
        requestId: event.requestId,
        ipAddress: event.ipAddress || null,
        userAgent: event.userAgent || null,
        timestamp: event.timestamp,
      })),
    });
  },

  /**
   * Get available actions for filtering
   */
  getAvailableActions(): typeof AUDIT_ACTIONS {
    return AUDIT_ACTIONS;
  },

  /**
   * Get available entity types for filtering
   */
  getAvailableEntityTypes(): typeof ENTITY_TYPES {
    return ENTITY_TYPES;
  },
};

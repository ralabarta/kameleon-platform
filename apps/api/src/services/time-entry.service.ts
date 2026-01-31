/**
 * Time Entry Service
 *
 * Manages time tracking entries with approval workflow.
 */

import { prisma } from '@kameleon/db';
import { TRPCError } from '@trpc/server';
import type { Prisma, TimeEntryStatus } from '@kameleon/db';
import { AuditContext, audit } from '../helpers/audit.helper';
import { workItemService } from './work-item.service';

// ================================
// Types
// ================================

export interface CreateTimeEntryInput {
  tenantId: string;
  projectId: string;
  workItemId?: string;
  taskId?: string;
  userId: string;
  description?: string;
  date: Date;
  startTime?: Date;
  endTime?: Date;
  durationMinutes: number;
  isBillable?: boolean;
}

export interface UpdateTimeEntryInput {
  timeEntryId: string;
  tenantId: string;
  description?: string | null;
  date?: Date;
  startTime?: Date | null;
  endTime?: Date | null;
  durationMinutes?: number;
  isBillable?: boolean;
}

export interface ListTimeEntriesInput {
  tenantId: string;
  projectId?: string;
  workItemId?: string;
  userId?: string;
  status?: TimeEntryStatus | TimeEntryStatus[];
  dateFrom?: Date;
  dateTo?: Date;
  limit?: number;
  offset?: number;
}

// ================================
// Service
// ================================

export const timeEntryService = {
  /**
   * Create a new time entry
   */
  async create(input: CreateTimeEntryInput, auditCtx?: AuditContext) {
    // Validate duration
    if (input.durationMinutes <= 0) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Duration must be greater than 0',
      });
    }

    // Calculate duration from start/end if provided
    let durationMinutes = input.durationMinutes;
    if (input.startTime && input.endTime) {
      const diff = input.endTime.getTime() - input.startTime.getTime();
      durationMinutes = Math.round(diff / 60000);
      if (durationMinutes <= 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'End time must be after start time',
        });
      }
    }

    const timeEntry = await prisma.timeEntry.create({
      data: {
        tenantId: input.tenantId,
        projectId: input.projectId,
        workItemId: input.workItemId,
        userId: input.userId,
        description: input.description,
        date: input.date,
        durationMinutes,
        isBillable: input.isBillable ?? true,
        status: 'draft',
      },
      include: this.getDefaultIncludes(),
    });

    if (auditCtx) {
      await audit(auditCtx, 'timeentry.created', 'time_entry', timeEntry.id, null, {
        date: timeEntry.date,
        durationMinutes: timeEntry.durationMinutes,
      });
    }

    return timeEntry;
  },

  /**
   * Get time entry by ID
   */
  async getById(timeEntryId: string, tenantId: string) {
    return prisma.timeEntry.findFirst({
      where: { id: timeEntryId, tenantId },
      include: this.getDefaultIncludes(),
    });
  },

  /**
   * List time entries with filters
   */
  async list(input: ListTimeEntriesInput) {
    const statusArray = input.status
      ? Array.isArray(input.status)
        ? input.status
        : [input.status]
      : undefined;

    const where: Prisma.TimeEntryWhereInput = {
      tenantId: input.tenantId,
      ...(input.projectId && { projectId: input.projectId }),
      ...(input.workItemId && { workItemId: input.workItemId }),
      ...(input.userId && { userId: input.userId }),
      ...(statusArray && { status: { in: statusArray } }),
      ...(input.dateFrom && { date: { gte: input.dateFrom } }),
      ...(input.dateTo && { date: { lte: input.dateTo } }),
    };

    const [entries, total] = await Promise.all([
      prisma.timeEntry.findMany({
        where,
        include: this.getDefaultIncludes(),
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        take: input.limit || 50,
        skip: input.offset || 0,
      }),
      prisma.timeEntry.count({ where }),
    ]);

    return { entries, total };
  },

  /**
   * Get user's time entries
   */
  async myEntries(userId: string, tenantId: string, dateFrom?: Date, dateTo?: Date) {
    return this.list({
      tenantId,
      userId,
      dateFrom,
      dateTo,
    });
  },

  /**
   * Get entries pending approval
   */
  async pendingApproval(tenantId: string, projectId?: string) {
    return this.list({
      tenantId,
      projectId,
      status: 'submitted',
    });
  },

  /**
   * Update time entry (only draft entries can be updated)
   */
  async update(input: UpdateTimeEntryInput, auditCtx?: AuditContext) {
    const existing = await this.getById(input.timeEntryId, input.tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Time entry not found',
      });
    }

    if (existing.status !== 'draft') {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Only draft entries can be edited',
      });
    }

    // Calculate duration if times provided
    let durationMinutes = input.durationMinutes;
    if (input.startTime && input.endTime) {
      const diff = input.endTime.getTime() - input.startTime.getTime();
      durationMinutes = Math.round(diff / 60000);
    }

    const timeEntry = await prisma.timeEntry.update({
      where: { id: input.timeEntryId },
      data: {
        ...(input.description !== undefined && { description: input.description }),
        ...(input.date && { date: input.date }),
        ...(input.startTime !== undefined && { startTime: input.startTime }),
        ...(input.endTime !== undefined && { endTime: input.endTime }),
        ...(durationMinutes !== undefined && { durationMinutes }),
        ...(input.isBillable !== undefined && { isBillable: input.isBillable }),
      },
      include: this.getDefaultIncludes(),
    });

    if (auditCtx) {
      await audit(auditCtx, 'timeentry.updated', 'time_entry', timeEntry.id, existing, timeEntry);
    }

    return timeEntry;
  },

  /**
   * Submit time entry for approval
   */
  async submit(timeEntryId: string, tenantId: string, auditCtx?: AuditContext) {
    const existing = await this.getById(timeEntryId, tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Time entry not found',
      });
    }

    if (existing.status !== 'draft') {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Only draft entries can be submitted',
      });
    }

    const timeEntry = await prisma.timeEntry.update({
      where: { id: timeEntryId },
      data: { status: 'submitted' },
      include: this.getDefaultIncludes(),
    });

    if (auditCtx) {
      await audit(auditCtx, 'timeentry.submitted', 'time_entry', timeEntry.id, null, {
        status: 'submitted',
      });
    }

    return timeEntry;
  },

  /**
   * Approve time entry
   */
  async approve(
    timeEntryId: string,
    tenantId: string,
    approvedById: string,
    auditCtx?: AuditContext
  ) {
    const existing = await this.getById(timeEntryId, tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Time entry not found',
      });
    }

    if (existing.status !== 'submitted') {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Only submitted entries can be approved',
      });
    }

    const timeEntry = await prisma.timeEntry.update({
      where: { id: timeEntryId },
      data: {
        status: 'approved',
        approvedById,
        approvedAt: new Date(),
      },
      include: this.getDefaultIncludes(),
    });

    // Update work item logged minutes
    if (existing.workItemId) {
      await workItemService.updateLoggedMinutes(existing.workItemId);
    }

    if (auditCtx) {
      await audit(auditCtx, 'timeentry.approved', 'time_entry', timeEntry.id, null, {
        status: 'approved',
        approvedById,
      });
    }

    return timeEntry;
  },

  /**
   * Reject time entry
   */
  async reject(timeEntryId: string, tenantId: string, auditCtx?: AuditContext) {
    const existing = await this.getById(timeEntryId, tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Time entry not found',
      });
    }

    if (existing.status !== 'submitted') {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Only submitted entries can be rejected',
      });
    }

    const timeEntry = await prisma.timeEntry.update({
      where: { id: timeEntryId },
      data: { status: 'rejected' },
      include: this.getDefaultIncludes(),
    });

    if (auditCtx) {
      await audit(auditCtx, 'timeentry.rejected', 'time_entry', timeEntry.id, null, {
        status: 'rejected',
      });
    }

    return timeEntry;
  },

  /**
   * Resubmit rejected entry (moves back to draft)
   */
  async resubmit(timeEntryId: string, tenantId: string, auditCtx?: AuditContext) {
    const existing = await this.getById(timeEntryId, tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Time entry not found',
      });
    }

    if (existing.status !== 'rejected') {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Only rejected entries can be resubmitted',
      });
    }

    const timeEntry = await prisma.timeEntry.update({
      where: { id: timeEntryId },
      data: { status: 'draft' },
      include: this.getDefaultIncludes(),
    });

    if (auditCtx) {
      await audit(auditCtx, 'timeentry.resubmitted', 'time_entry', timeEntry.id, null, {
        status: 'draft',
      });
    }

    return timeEntry;
  },

  /**
   * Lock time entries (for monthly close)
   */
  async lockPeriod(tenantId: string, projectId: string, dateTo: Date) {
    await prisma.timeEntry.updateMany({
      where: {
        tenantId,
        projectId,
        status: 'approved',
        date: { lte: dateTo },
      },
      data: { status: 'locked' },
    });
  },

  /**
   * Delete time entry (only draft)
   */
  async delete(timeEntryId: string, tenantId: string, auditCtx?: AuditContext) {
    const existing = await this.getById(timeEntryId, tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Time entry not found',
      });
    }

    if (existing.status !== 'draft') {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Only draft entries can be deleted',
      });
    }

    await prisma.timeEntry.delete({
      where: { id: timeEntryId },
    });

    if (auditCtx) {
      await audit(
        auditCtx,
        'timeentry.deleted',
        'time_entry',
        existing.id,
        { date: existing.date, durationMinutes: existing.durationMinutes },
        null
      );
    }
  },

  /**
   * Get time summary for a project or work item
   */
  async getProjectSummary(
    projectId: string,
    tenantId: string,
    workItemId?: string,
    userId?: string
  ) {
    // Build where clause with optional filters
    const baseWhere = {
      projectId,
      tenantId,
      ...(workItemId && { workItemId }),
      ...(userId && { userId }), // Filter to specific user if provided
    };

    const [total, byStatus, byUser] = await Promise.all([
      prisma.timeEntry.aggregate({
        where: { ...baseWhere, status: { in: ['approved', 'locked'] } },
        _sum: { durationMinutes: true },
      }),
      prisma.timeEntry.groupBy({
        by: ['status'],
        where: baseWhere,
        _sum: { durationMinutes: true },
        _count: true,
      }),
      prisma.timeEntry.groupBy({
        by: ['userId'],
        where: { ...baseWhere, status: { in: ['approved', 'locked'] } },
        _sum: { durationMinutes: true },
      }),
    ]);

    return {
      totalApprovedMinutes: total._sum.durationMinutes || 0,
      byStatus: byStatus.map((s) => ({
        status: s.status,
        totalMinutes: s._sum.durationMinutes || 0,
        count: s._count,
      })),
      byUser,
    };
  },

  // ================================
  // Helpers
  // ================================

  getDefaultIncludes() {
    return {
      project: { select: { id: true, name: true, codePrefix: true } },
      workItem: { select: { id: true, key: true, title: true } },
      user: { select: { id: true, name: true, email: true, avatarUrl: true } },
      approvedBy: { select: { id: true, name: true } },
    };
  },
};

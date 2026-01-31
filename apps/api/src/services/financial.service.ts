/**
 * Financial Service
 *
 * Manages budget, plan, committed, and actual financial entries.
 */

import { prisma, Prisma } from '@kameleon/db';
import { TRPCError } from '@trpc/server';
import type { FinancialDirection, FinancialBucket, FinancialEntryStatus } from '@kameleon/db';
import { AuditContext, audit } from '../helpers/audit.helper';

// ================================
// Types
// ================================

export interface CreateFinancialEntryInput {
  tenantId: string;
  projectId: string;
  categoryId?: string;
  direction: FinancialDirection;
  bucket: FinancialBucket;
  amount: number;
  currency: string;
  date: Date;
  description?: string;
  externalRef?: string;
  vendorName?: string;
  createdById?: string;
}

export interface UpdateFinancialEntryInput {
  entryId: string;
  tenantId: string;
  categoryId?: string | null;
  amount?: number;
  date?: Date;
  description?: string | null;
  externalRef?: string | null;
  vendorName?: string | null;
}

export interface ListFinancialEntriesInput {
  tenantId: string;
  projectId?: string;
  workItemId?: string;
  categoryId?: string;
  direction?: FinancialDirection;
  bucket?: FinancialBucket;
  status?: FinancialEntryStatus;
  dateFrom?: Date;
  dateTo?: Date;
  limit?: number;
  offset?: number;
}

export interface CreateCategoryInput {
  tenantId: string;
  name: string;
  code: string;
  direction: FinancialDirection;
}

// ================================
// Service
// ================================

export const financialService = {
  // ================================
  // Entries
  // ================================

  /**
   * Create a financial entry
   */
  async createEntry(input: CreateFinancialEntryInput, auditCtx?: AuditContext) {
    const entry = await prisma.financialEntry.create({
      data: {
        tenantId: input.tenantId,
        projectId: input.projectId,
        categoryId: input.categoryId,
        direction: input.direction,
        bucket: input.bucket,
        amount: input.amount,
        currency: input.currency,
        date: input.date,
        description: input.description,
        externalRef: input.externalRef,
        vendorName: input.vendorName,
        createdById: input.createdById,
        status: 'draft',
      },
      include: this.getEntryIncludes(),
    });

    if (auditCtx) {
      await audit(auditCtx, 'financial.created', 'financial_entry', entry.id, null, {
        amount: entry.amount,
        bucket: entry.bucket,
      });
    }

    return entry;
  },

  /**
   * Get entry by ID
   */
  async getEntryById(entryId: string, tenantId: string) {
    return prisma.financialEntry.findFirst({
      where: { id: entryId, tenantId },
      include: this.getEntryIncludes(),
    });
  },

  /**
   * List financial entries
   */
  async listEntries(input: ListFinancialEntriesInput) {
    const where: Prisma.FinancialEntryWhereInput = {
      tenantId: input.tenantId,
      ...(input.projectId && { projectId: input.projectId }),
      ...(input.workItemId && { workItemId: input.workItemId }),
      ...(input.categoryId && { categoryId: input.categoryId }),
      ...(input.direction && { direction: input.direction }),
      ...(input.bucket && { bucket: input.bucket }),
      ...(input.status && { status: input.status }),
      ...(input.dateFrom && { date: { gte: input.dateFrom } }),
      ...(input.dateTo && { date: { lte: input.dateTo } }),
    };

    const [entries, total] = await Promise.all([
      prisma.financialEntry.findMany({
        where,
        include: this.getEntryIncludes(),
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        take: input.limit || 50,
        skip: input.offset || 0,
      }),
      prisma.financialEntry.count({ where }),
    ]);

    return { entries, total };
  },

  /**
   * Update entry (only draft)
   */
  async updateEntry(input: UpdateFinancialEntryInput, auditCtx?: AuditContext) {
    const existing = await this.getEntryById(input.entryId, input.tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Financial entry not found',
      });
    }

    if (existing.status !== 'draft') {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Only draft entries can be edited',
      });
    }

    const entry = await prisma.financialEntry.update({
      where: { id: input.entryId },
      data: {
        ...(input.categoryId !== undefined && { categoryId: input.categoryId }),
        ...(input.amount !== undefined && { amount: input.amount }),
        ...(input.date && { date: input.date }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.externalRef !== undefined && { externalRef: input.externalRef }),
        ...(input.vendorName !== undefined && { vendorName: input.vendorName }),
      },
      include: this.getEntryIncludes(),
    });

    if (auditCtx) {
      await audit(auditCtx, 'financial.updated', 'financial_entry', entry.id, existing, entry);
    }

    return entry;
  },

  /**
   * Approve entry
   */
  async approveEntry(entryId: string, tenantId: string, auditCtx?: AuditContext) {
    const existing = await this.getEntryById(entryId, tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Financial entry not found',
      });
    }

    if (existing.status !== 'draft') {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Only draft entries can be approved',
      });
    }

    const entry = await prisma.financialEntry.update({
      where: { id: entryId },
      data: { status: 'approved' },
      include: this.getEntryIncludes(),
    });

    if (auditCtx) {
      await audit(auditCtx, 'financial.approved', 'financial_entry', entry.id, null, {
        status: 'approved',
      });
    }

    return entry;
  },

  /**
   * Mark as paid
   */
  async markPaid(entryId: string, _tenantId: string, auditCtx?: AuditContext) {
    const entry = await prisma.financialEntry.update({
      where: { id: entryId },
      data: { status: 'paid' },
      include: this.getEntryIncludes(),
    });

    if (auditCtx) {
      await audit(auditCtx, 'financial.paid', 'financial_entry', entry.id, null, {
        status: 'paid',
      });
    }

    return entry;
  },

  /**
   * Delete entry (only draft)
   */
  async deleteEntry(entryId: string, tenantId: string, auditCtx?: AuditContext) {
    const existing = await this.getEntryById(entryId, tenantId);

    if (!existing) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Financial entry not found',
      });
    }

    if (existing.status !== 'draft') {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'Only draft entries can be deleted',
      });
    }

    await prisma.financialEntry.delete({
      where: { id: entryId },
    });

    if (auditCtx) {
      await audit(
        auditCtx,
        'financial.deleted',
        'financial_entry',
        existing.id,
        { amount: existing.amount },
        null
      );
    }
  },

  // ================================
  // Categories
  // ================================

  async createCategory(input: CreateCategoryInput) {
    return prisma.financialCategory.create({
      data: {
        tenantId: input.tenantId,
        name: input.name,
        code: input.code,
        direction: input.direction,
      },
    });
  },

  async listCategories(tenantId: string, activeOnly = true) {
    return prisma.financialCategory.findMany({
      where: {
        tenantId,
        ...(activeOnly && { isActive: true }),
      },
      include: {
        _count: { select: { entries: true } },
      },
      orderBy: { name: 'asc' },
    });
  },

  async updateCategory(
    categoryId: string,
    _tenantId: string,
    data: { name?: string; code?: string }
  ) {
    return prisma.financialCategory.update({
      where: { id: categoryId },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.code !== undefined && { code: data.code }),
      },
    });
  },

  async deactivateCategory(categoryId: string, _tenantId: string) {
    return prisma.financialCategory.update({
      where: { id: categoryId },
      data: { isActive: false },
    });
  },

  // ================================
  // Reports / Aggregations
  // ================================

  /**
   * Get project budget summary
   *
   * Budget logic:
   * - budget/plan buckets: Count ALL entries regardless of status (projections)
   * - committed/actual buckets: Only count approved/paid entries (real transactions)
   */
  async getProjectSummary(projectId: string, tenantId: string) {
    const projectionEntries = await prisma.financialEntry.groupBy({
      by: ['direction', 'bucket'],
      where: {
        projectId,
        tenantId,
        bucket: { in: ['budget', 'plan'] },
      },
      _sum: { amount: true },
    });

    const actualEntries = await prisma.financialEntry.groupBy({
      by: ['direction', 'bucket'],
      where: {
        projectId,
        tenantId,
        bucket: { in: ['committed', 'actual'] },
        status: { in: ['approved', 'paid'] },
      },
      _sum: { amount: true },
    });

    // Initialize summary
    const summary = {
      expense: { budget: 0, plan: 0, committed: 0, actual: 0 },
      revenue: { budget: 0, plan: 0, committed: 0, actual: 0 },
    };

    // Merge both result sets
    for (const entry of [...projectionEntries, ...actualEntries]) {
      const amount = Number(entry._sum.amount) || 0;
      summary[entry.direction][entry.bucket] += amount;
    }

    return {
      ...summary,
      profit: {
        budget: summary.revenue.budget - summary.expense.budget,
        plan: summary.revenue.plan - summary.expense.plan,
        actual: summary.revenue.actual - summary.expense.actual,
      },
    };
  },

  /**
   * Get entries grouped by category
   */
  async getByCategory(projectId: string, tenantId: string, bucket: FinancialBucket = 'actual') {
    return prisma.financialEntry.groupBy({
      by: ['categoryId', 'direction'],
      where: {
        projectId,
        tenantId,
        bucket,
        status: { in: ['approved', 'paid'] },
      },
      _sum: { amount: true },
      _count: true,
    });
  },

  /**
   * Get entries by month
   */
  async getByMonth(projectId: string, tenantId: string, year: number) {
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31);

    const entries = await prisma.financialEntry.findMany({
      where: {
        projectId,
        tenantId,
        date: { gte: startDate, lte: endDate },
        status: { in: ['approved', 'paid'] },
      },
      select: {
        date: true,
        direction: true,
        bucket: true,
        amount: true,
      },
    });

    // Group by month
    const byMonth: Record<number, { expense: number; revenue: number }> = {};

    for (let i = 0; i < 12; i++) {
      byMonth[i] = { expense: 0, revenue: 0 };
    }

    for (const entry of entries) {
      const month = entry.date.getMonth();
      if (entry.bucket === 'actual') {
        byMonth[month][entry.direction] += Number(entry.amount);
      }
    }

    return Object.entries(byMonth).map(([month, data]) => ({
      month: parseInt(month),
      ...data,
    }));
  },

  // ================================
  // Helpers
  // ================================

  getEntryIncludes() {
    return {
      project: { select: { id: true, name: true, codePrefix: true } },
      category: { select: { id: true, name: true, code: true } },
    };
  },
};

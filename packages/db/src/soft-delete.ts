/**
 * Soft Delete Middleware
 *
 * Prisma middleware that:
 * - Converts delete to update with deletedAt timestamp
 * - Filters soft-deleted records from queries
 */

import { Prisma, PrismaClient } from '@prisma/client';

/**
 * Models that support soft delete
 */
const SOFT_DELETE_MODELS = [
  'User',
  'Tenant',
  'Membership',
  'Role',
  // Add other models as needed
] as const;

type SoftDeleteModel = typeof SOFT_DELETE_MODELS[number];

/**
 * Check if model supports soft delete
 */
function isSoftDeleteModel(model: string | undefined): model is SoftDeleteModel {
  return SOFT_DELETE_MODELS.includes(model as SoftDeleteModel);
}

/**
 * Soft delete middleware
 *
 * Intercepts delete operations and converts them to soft deletes.
 */
export function softDeleteMiddleware(): Prisma.Middleware {
  return async (params, next) => {
    // Only process soft-delete models
    if (!isSoftDeleteModel(params.model)) {
      return next(params);
    }

    // Handle delete operations
    if (params.action === 'delete') {
      // Convert delete to update
      params.action = 'update';
      params.args.data = { deletedAt: new Date() };
    }

    if (params.action === 'deleteMany') {
      // Convert deleteMany to updateMany
      params.action = 'updateMany';
      if (params.args.data !== undefined) {
        params.args.data.deletedAt = new Date();
      } else {
        params.args.data = { deletedAt: new Date() };
      }
    }

    return next(params);
  };
}

/**
 * Soft delete filter middleware
 *
 * Automatically filters out soft-deleted records from queries.
 */
export function softDeleteFilterMiddleware(includeDeleted = false): Prisma.Middleware {
  return async (params, next) => {
    // Skip if not a soft-delete model
    if (!isSoftDeleteModel(params.model)) {
      return next(params);
    }

    // Skip if explicitly including deleted
    if (includeDeleted) {
      return next(params);
    }

    // Filter operations
    const filterActions = ['findUnique', 'findFirst', 'findMany', 'count', 'aggregate'];

    if (filterActions.includes(params.action)) {
      // Add deletedAt filter
      if (!params.args) {
        params.args = {};
      }

      if (params.args.where) {
        if (params.args.where.deletedAt === undefined) {
          params.args.where.deletedAt = null;
        }
      } else {
        params.args.where = { deletedAt: null };
      }
    }

    // Update operations
    if (params.action === 'update' || params.action === 'updateMany') {
      if (!params.args) {
        params.args = {};
      }

      if (params.args.where) {
        if (params.args.where.deletedAt === undefined) {
          params.args.where.deletedAt = null;
        }
      } else {
        params.args.where = { deletedAt: null };
      }
    }

    return next(params);
  };
}

/**
 * Apply soft delete middlewares to Prisma client
 */
export function applySoftDeleteMiddlewares(prisma: PrismaClient): void {
  prisma.$use(softDeleteMiddleware());
  prisma.$use(softDeleteFilterMiddleware());
}

/**
 * Helper to include deleted records in query
 */
export function withDeleted<T extends { where?: any }>(
  args: T
): T & { where: { deletedAt?: undefined } } {
  return {
    ...args,
    where: {
      ...args.where,
      deletedAt: undefined, // Remove the filter
    },
  };
}

/**
 * Helper to get only deleted records
 */
export function onlyDeleted<T extends { where?: any }>(
  args: T
): T & { where: { deletedAt: { not: null } } } {
  return {
    ...args,
    where: {
      ...args.where,
      deletedAt: { not: null },
    },
  };
}

/**
 * Hard delete helper - actually removes from database
 */
export async function hardDelete(
  prisma: PrismaClient,
  model: string,
  where: any
): Promise<void> {
  // Use raw query to bypass middleware
  const modelName = model.toLowerCase();
  
  await prisma.$executeRawUnsafe(
    `DELETE FROM "${modelName}" WHERE id = $1`,
    where.id
  );
}

/**
 * Restore soft-deleted record
 */
export async function restore(
  prisma: PrismaClient,
  model: SoftDeleteModel,
  where: { id: string }
): Promise<void> {
  const modelDelegate = (prisma as any)[model.charAt(0).toLowerCase() + model.slice(1)];
  
  if (!modelDelegate) {
    throw new Error(`Model ${model} not found`);
  }

  await modelDelegate.update({
    where: {
      ...where,
      deletedAt: { not: null },
    },
    data: {
      deletedAt: null,
    },
  });
}

export default {
  softDeleteMiddleware,
  softDeleteFilterMiddleware,
  applySoftDeleteMiddlewares,
  withDeleted,
  onlyDeleted,
  hardDelete,
  restore,
};

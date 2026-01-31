/**
 * Tenant-Aware Prisma Middleware
 *
 * Automatically filters all queries by tenant_id and injects tenant_id on create operations.
 * This is critical for multi-tenant data isolation.
 *
 * IMPORTANT: Tenant context must be set before any database operations.
 */

import { Prisma } from '@prisma/client';
import { AsyncLocalStorage } from 'async_hooks';

// Tenant-scoped models (all models except User and Permission which are global)
const TENANT_SCOPED_MODELS = [
  'Tenant',
  'Membership',
  'Role',
  'RolePermission',
  'TenantModule',
  'Subscription',
  'AuditLog',
] as const;

type TenantScopedModel = (typeof TENANT_SCOPED_MODELS)[number];

/**
 * Async Local Storage for tenant context
 * This ensures each async context (request) has its own isolated tenant ID
 * Prevents data leaks between concurrent requests in multi-tenant environments
 */
const tenantStorage = new AsyncLocalStorage<string>();

/**
 * Async Local Storage for bypass mode
 * Separate storage for bypass flag to maintain isolation
 */
const bypassStorage = new AsyncLocalStorage<boolean>();

/**
 * Set the current tenant context
 * Uses AsyncLocalStorage to ensure request-level isolation
 */
export function setTenantContext(tenantId: string | null): void {
  if (tenantId) {
    tenantStorage.enterWith(tenantId);
  }
}

/**
 * Get the current tenant context
 * Safely retrieves tenant ID from current async context
 */
export function getTenantContext(): string | null {
  return tenantStorage.getStore() ?? null;
}

/**
 * Clear the current tenant context
 * Note: With AsyncLocalStorage, this is usually not needed as context
 * is automatically scoped to the async chain
 */
export function clearTenantContext(): void {
  // AsyncLocalStorage context is automatically cleared at end of async chain
  // This function is kept for backward compatibility
  // If you need to explicitly clear, you can use exitWith
  tenantStorage.enterWith(undefined as any);
}

/**
 * Enable bypass mode for admin operations (like test cleanup)
 * Use with caution!
 */
export function enableTenantBypass(): void {
  bypassStorage.enterWith(true);
}

/**
 * Disable bypass mode
 */
export function disableTenantBypass(): void {
  bypassStorage.enterWith(false);
}

/**
 * Check if bypass mode is enabled in current context
 */
function isBypassEnabled(): boolean {
  return bypassStorage.getStore() ?? false;
}

/**
 * Check if a model is tenant-scoped
 */
function isTenantScopedModel(model: string | undefined): model is TenantScopedModel {
  if (!model) return false;
  return TENANT_SCOPED_MODELS.includes(model as TenantScopedModel);
}

/**
 * Tenant-aware Prisma middleware
 *
 * Usage:
 * ```typescript
 * import { prisma } from '@kameleon/db';
 * import { tenantMiddleware, setTenantContext } from '@kameleon/db/tenant-middleware';
 *
 * prisma.$use(tenantMiddleware);
 *
 * // In your request handler:
 * setTenantContext(resolvedTenantId);
 * const users = await prisma.membership.findMany(); // Auto-filtered by tenant_id
 * ```
 */
export const tenantMiddleware: Prisma.Middleware = async (params, next) => {
  const { model, action } = params;

  // Skip if model is not tenant-scoped
  if (!isTenantScopedModel(model)) {
    return next(params);
  }

  // Get current tenant context
  const tenantId = getTenantContext();

  // Allow bypass for admin operations (test cleanup, migrations, etc.)
  if (isBypassEnabled()) {
    return next(params);
  }

  // For tenant-scoped models, require tenant context (except for Tenant itself on some operations)
  const isCreatingTenant = model === 'Tenant' && action === 'create';
  const isUpdatingTenant = model === 'Tenant' && (action === 'update' || action === 'updateMany');
  const isDeletingAny = action === 'deleteMany' || action === 'delete';
  const isTenantOp = model === 'Tenant';
  
  // Allow all read operations on Tenant model without context (needed for initial tenant resolution)
  const isTenantRead = isTenantOp && ['findFirst', 'findMany', 'findUnique', 'count'].includes(action);

  // Allow deleteMany on Tenant model without context (for cleanup)
  // Also allow if we're deleting with explicit where clause containing tenantId
  if (!tenantId && !isCreatingTenant && !isUpdatingTenant) {
    // Allow read operations on Tenant model (for initial tenant resolution by slug)
    if (isTenantRead) {
      return next(params);
    }
    
    // Allow deleteMany on Tenant model for cleanup
    if (isDeletingAny && isTenantOp) {
      return next(params);
    }

    // Allow if explicit tenantId is provided in where clause
    if (params.args?.where?.tenantId) {
      return next(params);
    }

    // Allow Membership queries with userId filter (for cross-tenant user lookups like getCurrentUser)
    // This is safe because we're looking up memberships FOR a specific user, not BY tenant
    if (model === 'Membership' && params.args?.where?.userId) {
      return next(params);
    }

    throw new Error(
      `Tenant context is required for ${model}.${action}. Call setTenantContext() first.`
    );
  }

  // Ensure params.args exists
  if (!params.args) {
    params.args = {};
  }

  // Auto-inject tenant_id on create operations (except for Tenant itself)
  if (action === 'create' && model !== 'Tenant' && tenantId) {
    if (!params.args.data) {
      params.args.data = {};
    }
    params.args.data.tenantId = tenantId;
  }

  if (action === 'createMany' && model !== 'Tenant' && tenantId) {
    if (Array.isArray(params.args.data)) {
      params.args.data = params.args.data.map((item: any) => ({
        ...item,
        tenantId,
      }));
    }
  }

  // Auto-filter by tenant_id on read/update/delete operations (except for Tenant)
  if (
    ['findFirst', 'findMany', 'findUnique', 'update', 'updateMany', 'delete', 'deleteMany', 'count', 'aggregate'].includes(
      action
    ) &&
    model !== 'Tenant' &&
    tenantId
  ) {
    if (!params.args.where) {
      params.args.where = {};
    }
    params.args.where.tenantId = tenantId;
  }

  return next(params);
};

/**
 * Utility to run a function with tenant context
 *
 * Usage:
 * ```typescript
 * const result = await withTenant('tenant-uuid', async () => {
 *   return await prisma.membership.findMany();
 * });
 * ```
 */
export async function withTenant<T>(
  tenantId: string,
  fn: () => Promise<T>
): Promise<T> {
  return tenantStorage.run(tenantId, fn);
}

/**
 * Run a function bypassing tenant checks (for admin operations)
 * Use with extreme caution!
 */
export async function withBypass<T>(fn: () => Promise<T>): Promise<T> {
  return bypassStorage.run(true, fn);
}

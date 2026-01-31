/**
 * tRPC Server Configuration
 *
 * Defines the tRPC context, procedures, and error handling.
 */

import { initTRPC, TRPCError } from '@trpc/server';
import { CreateExpressContextOptions } from '@trpc/server/adapters/express';
import { prisma, setTenantContext } from '@kameleon/db';
import { resolveTenantContext } from '@kameleon/platform-tenancy';
import type { TenantContext } from '@kameleon/platform-tenancy';
import { populateAuthContext, loadUserPermissions } from './middleware/auth';
import type { AuthContext } from './middleware/auth';

/**
 * tRPC Context
 *
 * Available in all procedures via ctx parameter.
 */
export interface Context {
  /**
   * Request ID for tracing
   */
  requestId: string;

  /**
   * Tenant context (resolved from subdomain or header)
   * Null if tenant could not be resolved
   */
  tenant: TenantContext | null;

  /**
   * Authentication context
   * Null if user is not authenticated
   */
  auth: AuthContext | null;

  /**
   * Prisma client (with tenant middleware)
   */
  prisma: typeof prisma;

  /**
   * Request metadata (IP, user agent)
   */
  request: {
    ip: string | null;
    userAgent: string | null;
  };
}

/**
 * Create tRPC context from Express request
 *
 * This runs for every request and resolves:
 * 1. Request ID
 * 2. Tenant context (from subdomain or header)
 * 3. User authentication (from session)
 * 4. User permissions (based on role in current tenant)
 * 5. Request metadata
 */
export async function createContext({
  req,
  res: _res,
}: CreateExpressContextOptions): Promise<Context> {
  // Generate request ID
  const requestId = req.headers['x-request-id'] as string ||
    `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Resolve tenant context (with caching)
  const partialTenantContext = resolveTenantContext(
    req.headers.host,
    req.headers
  );

  let tenantContext: TenantContext | null = null;

  // If tenant slug was resolved, look up tenant (with cache)
  if (partialTenantContext) {
    // Import cache lazily
    const { tenantCache } = await import('./lib/context-cache');
    
    // Check cache first
    const cached = tenantCache.get(partialTenantContext.tenantSlug);
    if (cached) {
      tenantContext = cached;
      setTenantContext(cached.tenantId);
    } else {
      // Cache miss - query database
      const tenant = await prisma.tenant.findUnique({
        where: { slug: partialTenantContext.tenantSlug },
        include: {
          subscription: {
            include: {
              plan: true, // Include SubscriptionPlan relation
            },
          },
        },
      });

      if (tenant && tenant.subscription) {
        // Backward compatible plan resolution:
        // 1. Use plan relation if available (new approach)
        // 2. Fall back to legacy fields (planKey, maxUsers, etc.)
        const planData = tenant.subscription.plan || {
          key: tenant.subscription.planKey || 'unknown',
          maxUsers: tenant.subscription.maxUsers || 5,
          maxProjects: tenant.subscription.maxProjects || 10,
          allowedModules: tenant.subscription.allowedModules || [],
        };

        tenantContext = {
          tenantId: tenant.id,
          tenantSlug: tenant.slug,
          plan: {
            planKey: planData.key,
            maxUsers: planData.maxUsers,
            maxProjects: planData.maxProjects,
            allowedModules: planData.allowedModules,
          },
        };

        // Cache the tenant context (cast to CachedTenant - same structure)
        tenantCache.set(tenant.slug, tenantContext as Parameters<typeof tenantCache.set>[1]);

        // Set tenant context for Prisma middleware
        setTenantContext(tenant.id);
      } else if (tenant) {
        // Tenant exists but has no subscription
        tenantContext = {
          tenantId: tenant.id,
          tenantSlug: tenant.slug,
          plan: undefined,
        };

        // Cache it (cast to CachedTenant - same structure)
        tenantCache.set(tenant.slug, tenantContext as Parameters<typeof tenantCache.set>[1]);

        setTenantContext(tenant.id);
      }
    }
  }

  // Resolve auth context from session (cached)
  const authContext = await populateAuthContext(req);

  // Load user permissions if both auth and tenant contexts are available (with caching)
  if (authContext.user && tenantContext) {
    const { permissionsCache } = await import('./lib/context-cache');
    const cacheKey = `${authContext.user.id}:${tenantContext.tenantId}`;
    
    const cached = permissionsCache.get(cacheKey);
    if (cached) {
      authContext.permissions = cached.permissions;
    } else {
      const permissions = await loadUserPermissions(
        authContext.user.id,
        tenantContext.tenantId
      );
      authContext.permissions = permissions;
      
      // Cache the permissions
      permissionsCache.set(cacheKey, { permissions });
    }
  }

  // Extract request metadata
  const requestMetadata = {
    ip: req.ip || req.headers['x-forwarded-for'] as string || null,
    userAgent: req.headers['user-agent'] || null,
  };

  return {
    requestId,
    tenant: tenantContext,
    auth: authContext,
    prisma,
    request: requestMetadata,
  };
}

/**
 * Initialize tRPC
 */
const t = initTRPC.context<Context>().create({
  errorFormatter({ shape, error: _error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        // Add custom error details if needed
      },
    };
  },
});

/**
 * Base router
 */
export const router = t.router;

/**
 * Public procedure (no auth required)
 */
export const publicProcedure = t.procedure;

/**
 * Tenant-required procedure
 *
 * Ensures a tenant context is available.
 * Throws UNAUTHORIZED if tenant cannot be resolved.
 */
export const tenantProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.tenant) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Tenant context required. Please access via subdomain or provide X-Tenant-Slug header.',
    });
  }

  return next({
    ctx: {
      ...ctx,
      tenant: ctx.tenant, // Type narrowing: tenant is non-null here
    },
  });
});

/**
 * Authenticated procedure
 *
 * Ensures both tenant and auth contexts are available.
 * Throws UNAUTHORIZED if not authenticated.
 */
export const authedProcedure = tenantProcedure.use(async ({ ctx, next }) => {
  if (!ctx.auth || !ctx.auth.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required.',
    });
  }

  return next({
    ctx: {
      ...ctx,
      auth: ctx.auth, // Type narrowing: auth.user is non-null here
    },
  });
});

/**
 * Permission-required procedure
 *
 * Factory function to create a procedure that requires a specific permission.
 * Uses platform-authz for permission checking.
 *
 * Usage:
 * const canInviteUsers = permissionProcedure('platform.user.invite');
 */
export function permissionProcedure(permission: string, scope: 'all' | 'own' | 'team' = 'all') {
  return authedProcedure.use(async ({ ctx, next }) => {
    // Validate tenant context exists
    if (!ctx.tenant) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Tenant context required for permission check',
      });
    }

    // Get user permissions from their role in this tenant
    const userPermissions = ctx.auth?.permissions || [];

    // Check if user has the required permission
    const hasRequiredPermission = userPermissions.some((p) => {
      if (p.key !== permission) return false;

      // If scope required is 'all', user must have 'all' scope
      if (scope === 'all') return p.scope === 'all';

      // 'own' scope is satisfied by 'own' or 'all'
      if (scope === 'own') return p.scope === 'all' || p.scope === 'own';

      // 'team' scope is satisfied by 'team', 'own', or 'all'
      return p.scope === 'all' || p.scope === 'own' || p.scope === 'team';
    });

    if (!hasRequiredPermission) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: `Missing required permission: ${permission}`,
      });
    }

    return next({ ctx });
  });
}

/**
 * SuperAdmin procedure
 *
 * Ensures the user has global SuperAdmin privileges.
 * Does NOT require tenant context (operates at platform level).
 * Throws FORBIDDEN if user is not a SuperAdmin.
 *
 * Usage:
 * const getDashboard = superAdminProcedure.query(async ({ ctx }) => { ... });
 */
export const superAdminProcedure = publicProcedure.use(async ({ ctx, next }) => {
  // Verify user is authenticated
  if (!ctx.auth?.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required for SuperAdmin access.',
    });
  }

  // Check if user is a SuperAdmin
  const isSuperAdmin = await prisma.superAdmin.findUnique({
    where: { userId: ctx.auth.user.id },
  });

  if (!isSuperAdmin) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'SuperAdmin access required. This operation is restricted to platform administrators.',
    });
  }

  return next({
    ctx: {
      ...ctx,
      auth: ctx.auth, // Type narrowing: auth.user is guaranteed non-null
      isSuperAdmin: true,
    },
  });
});

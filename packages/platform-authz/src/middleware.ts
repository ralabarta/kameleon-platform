/**
 * Authorization Middleware for tRPC
 *
 * Middleware to enforce permission checks on tRPC procedures.
 */

import { TRPCError } from '@trpc/server';
import { PermissionScope } from '@kameleon/platform-types';
import { hasPermission, AuthContext } from './permission-check';

/**
 * Permission middleware options
 */
export interface PermissionMiddlewareOptions {
  /**
   * Required permission key
   */
  permission: string;

  /**
   * Required scope (default: 'all')
   */
  scope?: PermissionScope;
}

/**
 * Create tRPC middleware that requires a specific permission
 *
 * Usage in tRPC procedures:
 * ```typescript
 * const canInviteUsers = t.procedure.use(
 *   requirePermissionMiddleware({ permission: 'platform.user.invite' })
 * );
 * ```
 *
 * @param options - Permission and scope requirements
 * @returns tRPC middleware function
 */
export function requirePermissionMiddleware(options: PermissionMiddlewareOptions) {
  return async function permissionMiddleware({ ctx, next }: any) {
    // Ensure user is authenticated
    if (!ctx.auth || !ctx.auth.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    // Ensure tenant context exists
    if (!ctx.tenant) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Tenant context required',
      });
    }

    // Build auth context from tRPC context
    const authContext: AuthContext = {
      userId: ctx.auth.user.id,
      tenantId: ctx.tenant.tenantId,
      permissions: ctx.auth.permissions || [],
    };

    // Check permission
    const result = hasPermission(
      authContext,
      options.permission,
      options.scope || 'all'
    );

    if (!result.allowed) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: result.reason || `Missing permission: ${options.permission}`,
      });
    }

    return next({ ctx });
  };
}

/**
 * Helper type for procedures that require authentication
 */
export type AuthenticatedContext = {
  auth: AuthContext;
};

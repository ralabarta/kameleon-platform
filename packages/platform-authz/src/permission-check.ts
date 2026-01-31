/**
 * Permission Checking
 *
 * Utilities for checking user permissions in the RBAC system.
 * Used throughout the API to enforce authorization.
 */

import { PermissionScope } from '@kameleon/platform-types';

/**
 * User permission interface
 * Represents a permission granted to a user through their role
 */
export interface UserPermission {
  key: string;
  scope: PermissionScope;
}

/**
 * Authorization context
 * Contains user information needed for permission checks
 */
export interface AuthContext {
  userId: string;
  tenantId: string;
  permissions: UserPermission[];
}

/**
 * Permission check result
 */
export interface PermissionCheckResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Check if user has a specific permission
 *
 * @param context - Authorization context with user permissions
 * @param requiredPermission - Permission key to check (e.g., "platform.user.invite")
 * @param requiredScope - Optional scope to check (defaults to 'all')
 * @returns Permission check result
 */
export function hasPermission(
  context: AuthContext,
  requiredPermission: string,
  requiredScope: PermissionScope = 'all'
): PermissionCheckResult {
  // Find matching permission in user's granted permissions
  const matchingPermission = context.permissions.find(
    (perm) => perm.key === requiredPermission
  );

  if (!matchingPermission) {
    return {
      allowed: false,
      reason: `Missing permission: ${requiredPermission}`,
    };
  }

  // Check scope compatibility
  // 'all' scope grants access to everything
  // 'own' scope only grants access to owned resources
  // 'team' scope grants access to team resources (reserved for future)

  if (requiredScope === 'all' && matchingPermission.scope !== 'all') {
    return {
      allowed: false,
      reason: `Permission ${requiredPermission} requires 'all' scope, but user has '${matchingPermission.scope}' scope`,
    };
  }

  // User has the permission with appropriate scope
  return { allowed: true };
}

/**
 * Check if user has any of the specified permissions
 *
 * @param context - Authorization context
 * @param permissions - Array of permission keys to check
 * @returns True if user has at least one permission
 */
export function hasAnyPermission(
  context: AuthContext,
  permissions: string[]
): boolean {
  return permissions.some((permission) =>
    hasPermission(context, permission).allowed
  );
}

/**
 * Check if user has all of the specified permissions
 *
 * @param context - Authorization context
 * @param permissions - Array of permission keys to check
 * @returns True if user has all permissions
 */
export function hasAllPermissions(
  context: AuthContext,
  permissions: string[]
): boolean {
  return permissions.every((permission) =>
    hasPermission(context, permission).allowed
  );
}

/**
 * Require permission or throw error
 *
 * @param context - Authorization context
 * @param requiredPermission - Permission key required
 * @param requiredScope - Optional scope required
 * @throws Error if permission check fails
 */
export function requirePermission(
  context: AuthContext,
  requiredPermission: string,
  requiredScope: PermissionScope = 'all'
): void {
  const result = hasPermission(context, requiredPermission, requiredScope);

  if (!result.allowed) {
    throw new ForbiddenError(
      result.reason || `Permission denied: ${requiredPermission}`
    );
  }
}

/**
 * Forbidden error class
 * Thrown when a user lacks required permissions
 */
export class ForbiddenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ForbiddenError';
  }
}

/**
 * Scope Evaluation
 *
 * Evaluates permission scopes to determine if a user can access a resource.
 * Scopes: all, own, team (team reserved for future)
 */

import { PermissionScope } from '@kameleon/platform-types';

/**
 * Resource ownership information
 */
export interface ResourceOwnership {
  /**
   * User ID of the resource owner
   */
  ownerId: string;

  /**
   * Optional team ID (reserved for future team scope)
   */
  teamId?: string;
}

/**
 * Evaluate if user can access a resource based on permission scope
 *
 * @param userId - Current user ID
 * @param scope - Permission scope (all, own, team)
 * @param resource - Resource ownership information (optional for 'all' scope)
 * @returns True if user can access the resource
 */
export function canAccessResource(
  userId: string,
  scope: PermissionScope,
  resource?: ResourceOwnership
): boolean {
  switch (scope) {
    case 'all':
      // 'all' scope grants access to all resources in the tenant
      return true;

    case 'own':
      // 'own' scope only grants access if user owns the resource
      if (!resource) {
        throw new Error('Resource ownership information required for "own" scope');
      }
      return resource.ownerId === userId;

    case 'team':
      // 'team' scope is reserved for future team-based access
      // For now, treat it like 'own'
      if (!resource) {
        throw new Error('Resource ownership information required for "team" scope');
      }
      return resource.ownerId === userId;

    default:
      return false;
  }
}

/**
 * Check if scope allows creation (all scopes allow creating owned resources)
 *
 * @param scope - Permission scope
 * @returns True if scope allows creation
 */
export function canCreate(scope: PermissionScope): boolean {
  // All scopes allow creating resources that will be owned by the user
  return true;
}

/**
 * Check if scope allows reading all resources
 *
 * @param scope - Permission scope
 * @returns True if scope allows reading all
 */
export function canReadAll(scope: PermissionScope): boolean {
  return scope === 'all';
}

/**
 * Check if scope allows updating any resource
 *
 * @param scope - Permission scope
 * @returns True if scope allows updating any
 */
export function canUpdateAny(scope: PermissionScope): boolean {
  return scope === 'all';
}

/**
 * Check if scope allows deleting any resource
 *
 * @param scope - Permission scope
 * @returns True if scope allows deleting any
 */
export function canDeleteAny(scope: PermissionScope): boolean {
  return scope === 'all';
}

/**
 * Get database filter for scope
 *
 * Helper to generate WHERE clauses for database queries based on scope.
 * This ensures data is filtered at the database level.
 *
 * @param userId - Current user ID
 * @param scope - Permission scope
 * @param ownerField - Name of the owner field in the database (default: 'ownerId')
 * @returns Database filter object or undefined for 'all' scope
 */
export function getScopeFilter(
  userId: string,
  scope: PermissionScope,
  ownerField: string = 'ownerId'
): Record<string, unknown> | undefined {
  switch (scope) {
    case 'all':
      // No additional filter needed - tenant filter handles isolation
      return undefined;

    case 'own':
      // Filter by owner
      return { [ownerField]: userId };

    case 'team':
      // Reserved for future - treat like 'own' for now
      return { [ownerField]: userId };

    default:
      return undefined;
  }
}

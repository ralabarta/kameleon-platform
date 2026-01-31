/**
 * @kameleon/platform-authz
 *
 * RBAC authorization helpers and permission checking for Kameleon Platform
 */

// Permission checking
export {
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  requirePermission,
  ForbiddenError,
} from './permission-check';

export type {
  UserPermission,
  AuthContext,
  PermissionCheckResult,
} from './permission-check';

// Scope evaluation
export {
  canAccessResource,
  canCreate,
  canReadAll,
  canUpdateAny,
  canDeleteAny,
  getScopeFilter,
} from './scope-evaluation';

export type { ResourceOwnership } from './scope-evaluation';

// Middleware
export { requirePermissionMiddleware } from './middleware';

export type {
  PermissionMiddlewareOptions,
  AuthenticatedContext,
} from './middleware';

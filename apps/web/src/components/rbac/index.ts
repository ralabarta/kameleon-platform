/**
 * RBAC Components
 *
 * Re-export all RBAC components for easy importing.
 */

// Permission Gate - conditional rendering based on action permissions
export { PermissionGate, AdminOnlyGate } from './PermissionGate';

// Protected Field - field-level security with masking
export { ProtectedField, useFieldAccess } from './ProtectedField';

// Protected Section - UI section visibility
export { ProtectedSection, useUIPermission } from './ProtectedSection';

// Re-export permission context hooks
export {
  usePermissions,
  useHasPermission,
  useHasPermissions,
  PermissionProvider,
} from '@/lib/permission-context';

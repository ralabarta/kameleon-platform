/**
 * RBAC Component: PermissionGate
 *
 * Conditionally renders children based on user permissions.
 * A reusable component for protecting any UI content.
 */

'use client';

import { ReactNode } from 'react';
import { usePermissions } from '@/lib/permission-context';

interface PermissionGateProps {
  /**
   * Permission key(s) to check.
   * If array, behavior depends on `mode`.
   */
  permission: string | string[];

  /**
   * How to handle multiple permissions:
   * - 'any': User needs at least one permission (default)
   * - 'all': User needs all permissions
   */
  mode?: 'any' | 'all';

  /**
   * Content to render when permission check passes
   */
  children: ReactNode;

  /**
   * Optional fallback to render when permission check fails
   */
  fallback?: ReactNode;
}

/**
 * Permission Gate Component
 *
 * @example
 * // Single permission
 * <PermissionGate permission="platform.role.create">
 *   <CreateRoleButton />
 * </PermissionGate>
 *
 * @example
 * // Multiple permissions (any)
 * <PermissionGate permission={['role.create', 'role.manage']}>
 *   <RoleActions />
 * </PermissionGate>
 *
 * @example
 * // Multiple permissions (all)
 * <PermissionGate permission={['invoice.create', 'invoice.approve']} mode="all">
 *   <ApprovedInvoiceActions />
 * </PermissionGate>
 */
export function PermissionGate({
  permission,
  mode = 'any',
  children,
  fallback = null,
}: PermissionGateProps) {
  const { hasAnyPermission, hasAllPermissions, isSuperAdmin, isLoading } =
    usePermissions();

  // SuperAdmin bypasses all permission checks
  if (isSuperAdmin) {
    return <>{children}</>;
  }

  // While loading, hide protected content
  if (isLoading) {
    return <>{fallback}</>;
  }

  // Check permission(s)
  const permissions = Array.isArray(permission) ? permission : [permission];
  const hasAccess =
    mode === 'all' ? hasAllPermissions(permissions) : hasAnyPermission(permissions);

  if (!hasAccess) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Type-safe shortcut for common permission gates
 */
export function AdminOnlyGate({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <PermissionGate permission="platform.tenant.admin" fallback={fallback}>
      {children}
    </PermissionGate>
  );
}

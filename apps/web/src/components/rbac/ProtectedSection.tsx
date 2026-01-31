/**
 * RBAC Component: ProtectedSection
 *
 * Conditionally shows/hides entire UI sections based on UI permissions.
 * Useful for tabs, sidebars, menu items, and page sections.
 */

'use client';

import { ReactNode } from 'react';
import { usePermissions } from '@/lib/permission-context';

interface ProtectedSectionProps {
  /**
   * UI permission key to check (e.g., 'ui.menu.hr.view')
   */
  uiPermission: string;

  /**
   * Content to render when access is granted
   */
  children: ReactNode;

  /**
   * Fallback to render when access is denied
   * @default null (hide completely)
   */
  fallback?: ReactNode;
}

/**
 * Protected Section Component
 *
 * @example
 * // Protect an entire settings section
 * <ProtectedSection uiPermission="ui.settings.billing.view">
 *   <BillingSettingsPanel />
 * </ProtectedSection>
 *
 * @example
 * // Protect a menu item
 * <ProtectedSection uiPermission="ui.menu.hr.view">
 *   <MenuItem href="/hr">Human Resources</MenuItem>
 * </ProtectedSection>
 */
export function ProtectedSection({
  uiPermission,
  children,
  fallback = null,
}: ProtectedSectionProps) {
  const { canViewUI, isSuperAdmin, isLoading } = usePermissions();

  // SuperAdmin can view all sections
  if (isSuperAdmin) {
    return <>{children}</>;
  }

  // While loading, hide protected content
  if (isLoading) {
    return <>{fallback}</>;
  }

  // Check UI permission
  if (!canViewUI(uiPermission)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Hook for checking UI visibility programmatically
 *
 * @example
 * const canViewAnalytics = useUIPermission('ui.page.analytics.view');
 */
export function useUIPermission(uiPermission: string): boolean {
  const { canViewUI, isSuperAdmin } = usePermissions();

  if (isSuperAdmin) return true;
  return canViewUI(uiPermission);
}

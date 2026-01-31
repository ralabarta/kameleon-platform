/**
 * Permission Context
 *
 * Provides permission state and helpers throughout the app.
 * Fetches user's effective permissions from the API and caches them.
 */

'use client';

import { createContext, useContext, ReactNode, useMemo, useCallback } from 'react';
import { trpc } from './trpc';

/**
 * Field access definition
 */
interface FieldAccess {
  key: string;
  scope: string;
}

/**
 * Permission context value
 */
interface PermissionContextValue {
  /** All permissions as key-scope pairs */
  permissions: { key: string; scope: string }[];
  /** Action permissions (CRUD operations) */
  actionPermissions: string[];
  /** UI visibility permissions */
  uiPermissions: string[];
  /** Field-level permissions */
  fieldPermissions: FieldAccess[];
  /** Whether permissions are loading */
  isLoading: boolean;
  /** Current tenant ID */
  tenantId?: string;
  /** Current user ID */
  userId?: string;
  /** Whether user is a SuperAdmin */
  isSuperAdmin: boolean;

  // Permission check helpers
  /** Check if user has a specific permission */
  hasPermission: (key: string) => boolean;
  /** Check if user has any of the given permissions */
  hasAnyPermission: (keys: string[]) => boolean;
  /** Check if user has all of the given permissions */
  hasAllPermissions: (keys: string[]) => boolean;
  /** Check if user can view a UI element */
  canViewUI: (uiKey: string) => boolean;
  /** Check if user can access a field */
  canAccessField: (entity: string, field: string, action: 'read' | 'write') => boolean;
  /** Refetch permissions */
  refetch: () => void;
}

const PermissionContext = createContext<PermissionContextValue | null>(null);

/**
 * Hook to access permission context
 *
 * @throws If used outside PermissionProvider
 */
export function usePermissions(): PermissionContextValue {
  const context = useContext(PermissionContext);
  if (!context) {
    throw new Error('usePermissions must be used within PermissionProvider');
  }
  return context;
}

/**
 * Hook for checking a single permission
 *
 * @param permission - Permission key to check
 * @returns Whether user has the permission
 */
export function useHasPermission(permission: string): boolean {
  const { hasPermission } = usePermissions();
  return hasPermission(permission);
}

/**
 * Hook for checking multiple permissions
 *
 * @param permissions - Permission keys to check
 * @param mode - 'any' (default) or 'all'
 * @returns Whether user has the permission(s)
 */
export function useHasPermissions(permissions: string[], mode: 'any' | 'all' = 'any'): boolean {
  const { hasAnyPermission, hasAllPermissions } = usePermissions();
  return mode === 'any' ? hasAnyPermission(permissions) : hasAllPermissions(permissions);
}

interface PermissionProviderProps {
  children: ReactNode;
  /** If true, don't fetch (for public pages) */
  skip?: boolean;
}

/**
 * Permission Provider
 *
 * Fetches and caches user permissions.
 * Provides permission checking helpers to the entire app.
 */
export function PermissionProvider({ children, skip = false }: PermissionProviderProps) {
  // Fetch permissions from API
  const { data, isLoading, isFetching, isRefetching, refetch } =
    trpc.rbac.getMyPermissions.useQuery(undefined, {
      enabled: !skip,
      staleTime: 5 * 60 * 1000, // Cache for 5 minutes
      refetchOnWindowFocus: false,
    });

  // Consider "loading" if:
  // 1. Initial load (isLoading)
  // 2. Query is enabled (!skip) but no data yet (first fetch after login)
  // 3. Currently fetching fresh data (after cache invalidation)
  // 4. Currently refetching (triggered by invalidate())
  const isActuallyLoading = isLoading || (!skip && !data) || isFetching || isRefetching;

  // Check if user has a specific permission (with wildcard support)
  const hasPermission = useCallback(
    (key: string): boolean => {
      if (!data) return false;
      if (data.isSuperAdmin) return true;

      // Direct match
      if (data.actionPermissions.includes(key)) return true;

      // Wildcard matching: user has 'projects.*', check 'projects.task.create'
      for (const perm of data.actionPermissions) {
        if (perm.endsWith('.*')) {
          const prefix = perm.slice(0, -1); // Remove '*' to get 'projects.'
          if (key.startsWith(prefix)) return true;
        }
      }

      return false;
    },
    [data]
  );

  // Check if user has any of the given permissions
  const hasAnyPermission = useCallback(
    (keys: string[]): boolean => {
      return keys.some((key) => hasPermission(key));
    },
    [hasPermission]
  );

  // Check if user has all of the given permissions
  const hasAllPermissions = useCallback(
    (keys: string[]): boolean => {
      return keys.every((key) => hasPermission(key));
    },
    [hasPermission]
  );

  // Check if user can view a UI element
  const canViewUI = useCallback(
    (uiKey: string): boolean => {
      if (!data) return false;
      if (data.isSuperAdmin) return true;
      return data.uiPermissions.includes(uiKey);
    },
    [data]
  );

  // Check if user can access a field
  const canAccessField = useCallback(
    (entity: string, field: string, action: 'read' | 'write'): boolean => {
      if (!data) return true; // Default to allow if no data
      if (data.isSuperAdmin) return true;

      // Look for field permission: field.{entity}.{field}.{action}
      const fieldKey = `field.${entity}.${field}.${action}`;
      return data.fieldPermissions.some((fp) => fp.key === fieldKey);
    },
    [data]
  );

  // Memoize context value
  const value = useMemo<PermissionContextValue>(
    () => ({
      permissions: data?.permissions || [],
      actionPermissions: data?.actionPermissions || [],
      uiPermissions: data?.uiPermissions || [],
      fieldPermissions: data?.fieldPermissions || [],
      isLoading: isActuallyLoading,
      tenantId: data?.tenantId,
      userId: data?.userId,
      isSuperAdmin: data?.isSuperAdmin || false,
      hasPermission,
      hasAnyPermission,
      hasAllPermissions,
      canViewUI,
      canAccessField,
      refetch: () => refetch(),
    }),
    [
      data,
      isActuallyLoading,
      hasPermission,
      hasAnyPermission,
      hasAllPermissions,
      canViewUI,
      canAccessField,
      refetch,
    ]
  );

  return <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>;
}

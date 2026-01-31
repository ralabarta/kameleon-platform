/**
 * Maintenance Context
 *
 * Provides maintenance status across the application.
 * Used to show disabled menu items and maintenance banners.
 */

'use client';

import { createContext, useContext, ReactNode } from 'react';
import { trpc } from '@/lib/trpc';

interface MaintenanceContextValue {
  /**
   * True if the entire platform is in maintenance mode
   */
  platformMaintenance: boolean;

  /**
   * Custom message to show during maintenance
   */
  maintenanceMessage: string | null;

  /**
   * List of module keys that are disabled at platform level
   */
  disabledModules: string[];

  /**
   * Check if a specific module is disabled
   */
  isModuleDisabled: (moduleKey: string) => boolean;

  /**
   * Loading state
   */
  isLoading: boolean;
}

const MaintenanceContext = createContext<MaintenanceContextValue>({
  platformMaintenance: false,
  maintenanceMessage: null,
  disabledModules: [],
  isModuleDisabled: () => false,
  isLoading: true,
});

export function MaintenanceProvider({ children }: { children: ReactNode }) {
  const { data, isLoading } = trpc.health.maintenanceStatus.useQuery(undefined, {
    staleTime: 60 * 1000, // 1 minute
    cacheTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
    retry: false,
  });

  const value: MaintenanceContextValue = {
    platformMaintenance: data?.platformMaintenance ?? false,
    maintenanceMessage: data?.maintenanceMessage ?? null,
    disabledModules: data?.disabledModules ?? [],
    isModuleDisabled: (moduleKey: string) => {
      return data?.disabledModules?.includes(moduleKey) ?? false;
    },
    isLoading,
  };

  return <MaintenanceContext.Provider value={value}>{children}</MaintenanceContext.Provider>;
}

/**
 * Hook to access maintenance status
 */
export function useMaintenance() {
  return useContext(MaintenanceContext);
}

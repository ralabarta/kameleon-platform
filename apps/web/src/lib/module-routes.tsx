'use client';

/**
 * Dynamic Module Routes
 *
 * Provides dynamic route registration and navigation
 * based on enabled modules.
 */

import React, { createContext, useContext, useMemo } from 'react';
import { trpc } from '@/lib/trpc';
import dynamic from 'next/dynamic';

/**
 * Module route type
 */
interface ModuleRoute {
  moduleKey: string;
  path: string;
  name: string;
  icon?: string;
  component?: React.ComponentType<any>;
}

/**
 * Module context
 */
interface ModuleContextValue {
  enabledModules: string[];
  routes: ModuleRoute[];
  isModuleEnabled: (key: string) => boolean;
  isLoading: boolean;
}

const ModuleContext = createContext<ModuleContextValue>({
  enabledModules: [],
  routes: [],
  isModuleEnabled: () => false,
  isLoading: true,
});

/**
 * Module provider
 */
export function ModuleProvider({ children }: { children: React.ReactNode }) {
  const { data: modules, isLoading } = trpc.modules.listAvailable.useQuery();

  const value = useMemo(() => {
    const enabledModules = modules
      ?.filter((m) => m.isEnabled)
      .map((m) => m.key) || [];

    const routes: ModuleRoute[] = [];

    // Add routes for enabled modules
    for (const module of modules || []) {
      if (!module.isEnabled) continue;

      // Map module to routes based on key
      switch (module.key) {
        case 'projects':
          routes.push({
            moduleKey: 'projects',
            path: '/projects',
            name: 'Projects',
            icon: 'FolderKanban',
          });
          break;
        case 'reports':
          routes.push({
            moduleKey: 'reports',
            path: '/reports',
            name: 'Reports',
            icon: 'BarChart3',
          });
          break;
        case 'api':
          routes.push({
            moduleKey: 'api',
            path: '/settings/api',
            name: 'API',
            icon: 'Code',
          });
          break;
        case 'automations':
          routes.push({
            moduleKey: 'automations',
            path: '/automations',
            name: 'Automations',
            icon: 'Workflow',
          });
          break;
      }
    }

    return {
      enabledModules,
      routes,
      isModuleEnabled: (key: string) => enabledModules.includes(key),
      isLoading,
    };
  }, [modules, isLoading]);

  return (
    <ModuleContext.Provider value={value}>
      {children}
    </ModuleContext.Provider>
  );
}

/**
 * Hook to access module context
 */
export function useModules() {
  return useContext(ModuleContext);
}

/**
 * Hook to get routes for enabled modules
 */
export function useModuleRoutes() {
  const { routes, isLoading } = useModules();
  return { routes, isLoading };
}

/**
 * Hook to check if module is enabled
 */
export function useIsModuleEnabled(moduleKey: string) {
  const { isModuleEnabled, isLoading } = useModules();
  return { enabled: isModuleEnabled(moduleKey), isLoading };
}

/**
 * Lazy load module components
 */
export const LazyModuleComponents = {
  projects: {
    List: dynamic(() => import('@/app/projects/page'), {
      loading: () => <ModuleLoading />,
    }),
  },
  // Reports page not yet implemented
  // reports: {
  //   Dashboard: dynamic(() => import('@/app/reports/page'), {
  //     loading: () => <ModuleLoading />,
  //   }),
  // },
};

/**
 * Module loading component
 */
function ModuleLoading() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
    </div>
  );
}

/**
 * Module guard component
 *
 * Renders children only if module is enabled.
 */
export function ModuleGuard({
  moduleKey,
  children,
  fallback = null,
}: {
  moduleKey: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { enabled, isLoading } = useIsModuleEnabled(moduleKey);

  if (isLoading) {
    return <ModuleLoading />;
  }

  if (!enabled) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Module disabled message
 */
export function ModuleDisabled({
  moduleName,
  minPlan,
}: {
  moduleName: string;
  minPlan?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="bg-muted rounded-full p-4 mb-4">
        <svg
          className="h-8 w-8 text-muted-foreground"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 15v2m0 0v2m0-2h2m-2 0H10m-6-2a9 9 0 1118 0 9 9 0 01-18 0z"
          />
        </svg>
      </div>
      <h3 className="text-lg font-semibold mb-2">{moduleName} Not Enabled</h3>
      <p className="text-muted-foreground max-w-md">
        This module is not enabled for your organization.
        {minPlan && (
          <>
            {' '}
            Upgrade to <strong>{minPlan}</strong> or higher to access this feature.
          </>
        )}
      </p>
    </div>
  );
}

export default ModuleProvider;

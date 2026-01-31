'use client';

/**
 * Modules Overview Page (Tenant)
 *
 * Allows tenant admins to enable/disable modules available in their plan.
 * Modules appear in navigation once enabled.
 */

import { useState } from 'react';
import { Boxes, Check, X, Crown, Lock, Loader2, Power, PowerOff } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { AppShell } from '@/components/layout/app-shell';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

export default function ModulesPage() {
  const t = useTranslations('modules');
  const utils = trpc.useUtils();
  const [loadingModule, setLoadingModule] = useState<string | null>(null);

  // Queries
  const { data: modules, isLoading } = trpc.modules.listAvailable.useQuery();
  const { data: subscription } = trpc.modules.getSubscription.useQuery();

  // Mutations
  const enableModule = trpc.modules.enable.useMutation({
    onSuccess: (data) => {
      toast.success(`Module "${data.moduleKey}" activated successfully`);
      utils.modules.listAvailable.invalidate();
      utils.modules.getNavigationModules.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
    onSettled: () => {
      setLoadingModule(null);
    },
  });

  const disableModule = trpc.modules.disable.useMutation({
    onSuccess: (data) => {
      toast.success(`Module "${data.moduleKey}" deactivated`);
      utils.modules.listAvailable.invalidate();
      utils.modules.getNavigationModules.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
    onSettled: () => {
      setLoadingModule(null);
    },
  });

  const handleToggleModule = (moduleKey: string, isEnabled: boolean, isCore: boolean) => {
    if (isCore) {
      toast.info('Core modules are always active');
      return;
    }

    setLoadingModule(moduleKey);

    if (isEnabled) {
      disableModule.mutate({ moduleKey });
    } else {
      enableModule.mutate({ moduleKey });
    }
  };

  const getModuleIcon = (moduleKey: string) => {
    const icons: Record<string, string> = {
      core: '🏠',
      rrhh: '👥',
      projects: '📊',
      finance: '💰',
      crm: '🤝',
      inventory: '📦',
      analytics: '📈',
      integrations: '🔗',
      contacts: '📇',
      invoicing: '🧾',
      'time-tracking': '⏱️',
      documents: '📄',
    };
    return icons[moduleKey] || '📦';
  };

  const enabledCount = modules?.filter(m => m.isEnabled).length || 0;
  const availableCount = modules?.filter(m => m.isAvailableInPlan).length || 0;

  return (
    <AppShell>
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Boxes className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold">{t('title')}</h1>
              <p className="text-muted-foreground">
                {t('subtitle')}
              </p>
            </div>
          </div>
        </div>

        {/* Subscription Info */}
        {subscription && (
          <div className="bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20 rounded-lg p-6 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Crown className="h-6 w-6 text-primary" />
                <div>
                  <h2 className="font-semibold text-lg">{subscription.planName}</h2>
                  <p className="text-sm text-muted-foreground">
                    {subscription.planDescription || 'Your current subscription plan'}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-primary">{availableCount}</div>
                <div className="text-sm text-muted-foreground">modules included</div>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-primary/20 grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-lg font-semibold">{enabledCount}</div>
                <div className="text-xs text-muted-foreground">Active</div>
              </div>
              <div>
                <div className="text-lg font-semibold">{subscription.limits?.maxUsers || '∞'}</div>
                <div className="text-xs text-muted-foreground">Max Users</div>
              </div>
              <div>
                <div className="text-lg font-semibold">{subscription.limits?.maxProjects || '∞'}</div>
                <div className="text-xs text-muted-foreground">Max Projects</div>
              </div>
            </div>
          </div>
        )}

        {/* Module Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <>
            {/* Included Modules */}
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Check className="h-5 w-5 text-green-600" />
              {t('includedInPlan')}
            </h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
              {modules?.filter(m => m.isAvailableInPlan).map((module) => {
                const isLoadingThis = loadingModule === module.key;
                
                return (
                  <div
                    key={module.key}
                    className={`bg-card border rounded-lg p-5 transition-all ${
                      module.isEnabled 
                        ? 'border-green-500/50 bg-green-50/30 dark:bg-green-900/10' 
                        : 'border-dashed'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">{getModuleIcon(module.key)}</span>
                      <div className="flex-1">
                        <h3 className="font-semibold flex items-center gap-2">
                          {module.name}
                          {module.isCore && (
                            <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                              Core
                            </span>
                          )}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {module.description}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t flex items-center justify-between">
                      {module.isEnabled ? (
                        <span className="flex items-center gap-1.5 text-sm text-green-600">
                          <Check className="h-4 w-4" />
                          Active
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <X className="h-4 w-4" />
                          Inactive
                        </span>
                      )}
                      
                      {/* Toggle Button */}
                      {module.isCore ? (
                        <span className="text-xs text-muted-foreground">Always on</span>
                      ) : (
                        <button
                          onClick={() => handleToggleModule(module.key, module.isEnabled, module.isCore)}
                          disabled={isLoadingThis}
                          className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md transition-colors ${
                            module.isEnabled
                              ? 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400'
                              : 'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400'
                          } disabled:opacity-50`}
                        >
                          {isLoadingThis ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : module.isEnabled ? (
                            <>
                              <PowerOff className="h-4 w-4" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <Power className="h-4 w-4" />
                              Activate
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Not Included */}
            {modules?.some(m => !m.isAvailableInPlan) && (
              <>
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Lock className="h-5 w-5 text-muted-foreground" />
                  {t('upgradeRequired')}
                </h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {modules?.filter(m => !m.isAvailableInPlan).map((module) => (
                    <div
                      key={module.key}
                      className="bg-card border border-dashed rounded-lg p-5 opacity-60"
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-2xl grayscale">{getModuleIcon(module.key)}</span>
                        <div className="flex-1">
                          <h3 className="font-semibold flex items-center gap-2">
                            {module.name}
                            <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                          </h3>
                          <p className="text-sm text-muted-foreground mt-1">
                            {module.description}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t">
                        <span className="text-xs text-muted-foreground">
                          {t('contactAdmin')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {/* Info Box */}
        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-1">{t('aboutModules')}</h3>
          <p className="text-sm text-blue-700 dark:text-blue-300">
            {t('aboutModulesDescription')}
          </p>
        </div>
      </div>
    </AppShell>
  );
}

'use client';

/**
 * SuperAdmin Modules Catalog Page
 *
 * Shows all platform modules and allows SuperAdmin to:
 * - Enable/disable modules at platform level
 * - View module availability status (active, planned, deprecated)
 * - Manage which modules are included in each plan
 * - Reorder modules with drag and drop
 */

import { useState, useEffect } from 'react';
import {
  Boxes,
  Check,
  X,
  Save,
  AlertCircle,
  Shield,
  FolderKanban,
  Clock,
  Receipt,
  Users,
  FileText,
  Sparkles,
  BarChart3,
  Info,
  Plus,
  Wrench,
  Power,
  AlertTriangle,
  GripVertical,
} from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

// Icon mapping from module manifest icon strings to lucide components
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Shield: Shield,
  FolderKanban: FolderKanban,
  Clock: Clock,
  Receipt: Receipt,
  Users: Users,
  FileText: FileText,
  Sparkles: Sparkles,
  BarChart3: BarChart3,
};

// Get icon component for a module
function getModuleIcon(iconName: string) {
  return iconMap[iconName] || Boxes;
}

// Status badge colors
const statusColors: Record<string, string> = {
  active: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  beta: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  deprecated: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  coming_soon: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  planned: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
};

// Module with order for drag and drop
interface ModuleWithOrder {
  moduleKey: string;
  name: string;
  description: string;
  icon: string;
  status: string;
  isCore: boolean;
  enabled: boolean;
  sortOrder: number;
}

export default function SuperAdminModulesPage() {
  const t = useTranslations('superadmin');
  const [editingPlan, setEditingPlan] = useState<string | null>(null);
  const [planModules, setPlanModules] = useState<Record<string, string[]>>({});
  const [orderedModules, setOrderedModules] = useState<ModuleWithOrder[]>([]);
  const [draggedModule, setDraggedModule] = useState<string | null>(null);

  // Queries
  const { data: platformModules, isLoading: modulesLoading, refetch: refetchModules } = 
    trpc.superadmin.listPlatformModules.useQuery();
  const { data: plans, isLoading: plansLoading, refetch: refetchPlans } = 
    trpc.superadmin.listSubscriptionPlans.useQuery();

  // Mutations
  const updateModule = trpc.superadmin.updatePlatformModule.useMutation({
    onSuccess: () => {
      toast.success(t('modules.moduleUpdated'));
      refetchModules();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updatePlan = trpc.superadmin.updateSubscriptionPlan.useMutation({
    onSuccess: () => {
      toast.success(t('modules.actions.save'));
      setEditingPlan(null);
      refetchPlans();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Sort modules: Core first, then by sortOrder
  useEffect(() => {
    if (platformModules) {
      const sorted = [...platformModules].sort((a, b) => {
        // Core modules first
        if (a.isCore && !b.isCore) return -1;
        if (!a.isCore && b.isCore) return 1;
        // Then by sortOrder
        return (a.sortOrder || 0) - (b.sortOrder || 0);
      });
      setOrderedModules(sorted);
    }
  }, [platformModules]);

  // Get non-core modules for the matrix
  const nonCoreModules = (platformModules || []).filter((m) => !m.isCore);

  // Initialize plan modules state
  useEffect(() => {
    if (plans) {
      const modules: Record<string, string[]> = {};
      plans.forEach((plan) => {
        modules[plan.id] = plan.allowedModules || [];
      });
      setPlanModules(modules);
    }
  }, [plans]);

  const toggleModuleEnabled = (moduleKey: string, currentEnabled: boolean, isCore: boolean) => {
    if (isCore) {
      toast.error(t('modules.errors.cannotDisableCore'));
      return;
    }
    
    updateModule.mutate({
      moduleKey,
      enabled: !currentEnabled,
    });
  };

  const toggleModuleInPlan = (planId: string, moduleKey: string) => {
    // Check if module is enabled at platform level
    const platformModule = platformModules?.find((m) => m.moduleKey === moduleKey);
    if (platformModule && !platformModule.enabled) {
      toast.error(t('modules.errors.moduleInMaintenance'));
      return;
    }

    setPlanModules((prev) => {
      const current = prev[planId] || [];
      if (current.includes(moduleKey)) {
        return { ...prev, [planId]: current.filter((m) => m !== moduleKey) };
      } else {
        return { ...prev, [planId]: [...current, moduleKey] };
      }
    });
  };

  const savePlanModules = (planId: string) => {
    updatePlan.mutate({
      planId,
      allowedModules: planModules[planId] || [],
    });
  };

  const hasChanges = (planId: string) => {
    const original = plans?.find((p) => p.id === planId)?.allowedModules || [];
    const current = planModules[planId] || [];
    return JSON.stringify(original.sort()) !== JSON.stringify(current.sort());
  };

  // Get translated module name and description
  const getModuleName = (moduleKey: string, fallback: string) => {
    try {
      return t(`modules.catalog.${moduleKey}.name`);
    } catch {
      return fallback;
    }
  };

  const getModuleDescription = (moduleKey: string, fallback: string) => {
    try {
      return t(`modules.catalog.${moduleKey}.description`);
    } catch {
      return fallback;
    }
  };

  const getStatusLabel = (status: string) => {
    const statusKey = status.replace('_', '') as 'active' | 'beta' | 'deprecated' | 'comingSoon' | 'planned';
    try {
      return t(`modules.status.${statusKey}`);
    } catch {
      return status;
    }
  };

  // Get short name for table header (max 12 chars)
  const getShortModuleName = (name: string) => {
    return name.length > 14 ? name.substring(0, 12) + '...' : name;
  };

  const isLoading = modulesLoading || plansLoading;

  return (
    <div className="page-padding">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Boxes className="h-6 w-6 sm:h-8 sm:w-8 text-primary flex-shrink-0" />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">{t('modules.title')}</h1>
            <p className="text-sm sm:text-base text-muted-foreground">{t('modules.description')}</p>
          </div>
        </div>
        
        {/* Future: Add New Module button */}
        <button
          onClick={() => toast.info(t('modules.addModule.comingSoon'))}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 border rounded-lg hover:bg-accent text-sm"
        >
          <Plus className="h-4 w-4" />
          {t('modules.addModule.button')}
        </button>
      </div>

      {/* Platform Modules Management */}
      <div className="bg-card border rounded-lg p-4 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm sm:text-base font-semibold flex items-center gap-2">
            <Power className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            {t('modules.platformModules')}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t('modules.platformModulesHint')}
          </p>
        </div>
        
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {orderedModules.map((module, index) => {
              const Icon = getModuleIcon(module.icon);
              const isDisabled = !module.enabled;
              const isDragging = draggedModule === module.moduleKey;
              
              return (
                <div
                  key={module.moduleKey}
                  draggable={!module.isCore}
                  onDragStart={() => !module.isCore && setDraggedModule(module.moduleKey)}
                  onDragEnd={() => setDraggedModule(null)}
                  onDragOver={(e) => {
                    if (!module.isCore && draggedModule && draggedModule !== module.moduleKey) {
                      e.preventDefault();
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (!module.isCore && draggedModule && draggedModule !== module.moduleKey) {
                      // Reorder modules
                      const dragIndex = orderedModules.findIndex(m => m.moduleKey === draggedModule);
                      const dropIndex = index;
                      if (dragIndex !== -1 && !orderedModules[dragIndex].isCore) {
                        const newOrder = [...orderedModules];
                        const [removed] = newOrder.splice(dragIndex, 1);
                        newOrder.splice(dropIndex, 0, removed);
                        setOrderedModules(newOrder);
                        toast.success(t('modules.reordered') || 'Modules reordered');
                      }
                    }
                    setDraggedModule(null);
                  }}
                  className={`flex items-start gap-2 p-3 rounded-lg border transition-all ${
                    isDragging
                      ? 'opacity-50 border-dashed border-primary'
                      : isDisabled
                      ? 'bg-orange-50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-800'
                      : module.isCore
                      ? 'bg-primary/5 border-primary/20'
                      : 'hover:bg-muted/50 cursor-move'
                  }`}
                >
                  {/* Drag Handle - only for non-Core */}
                  {!module.isCore && (
                    <div className="flex-shrink-0 self-center cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground">
                      <GripVertical className="h-4 w-4" />
                    </div>
                  )}
                  
                  <div
                    className={`p-2 rounded-lg flex-shrink-0 ${
                      isDisabled
                        ? 'bg-orange-100 dark:bg-orange-900/30'
                        : module.isCore
                        ? 'bg-primary/10'
                        : 'bg-muted'
                    }`}
                  >
                    {isDisabled ? (
                      <Wrench className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                    ) : (
                      <Icon
                        className={`h-5 w-5 ${
                          module.isCore ? 'text-primary' : 'text-muted-foreground'
                        }`}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <span className="font-medium text-sm truncate">
                          {getModuleName(module.moduleKey, module.name)}
                        </span>
                        {module.isCore && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium flex-shrink-0">
                            Core
                          </span>
                        )}
                        {module.status !== 'active' && (
                          <span
                            className={`text-xs px-1.5 py-0.5 rounded font-medium flex-shrink-0 ${
                              statusColors[module.status] || statusColors.active
                            }`}
                          >
                            {getStatusLabel(module.status)}
                          </span>
                        )}
                      </div>
                      
                      {/* Enable/Disable Switch */}
                      <button
                        onClick={() => toggleModuleEnabled(module.moduleKey, module.enabled, module.isCore)}
                        disabled={module.isCore || updateModule.isPending}
                        className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${
                          module.isCore
                            ? 'bg-primary/30 cursor-not-allowed'
                            : module.enabled
                            ? 'bg-green-500 hover:bg-green-600'
                            : 'bg-gray-300 dark:bg-gray-600 hover:bg-gray-400'
                        }`}
                        title={module.isCore ? t('modules.coreAlwaysEnabled') : (module.enabled ? t('modules.clickToDisable') : t('modules.clickToEnable'))}
                      >
                        <div
                          className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                            module.enabled ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                      {isDisabled 
                        ? t('modules.maintenanceMessage')
                        : getModuleDescription(module.moduleKey, module.description)
                      }
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Plans Table - Module Matrix */}
      <div className="bg-card border rounded-lg">
        <div className="p-4 border-b">
          <h2 className="text-sm sm:text-base font-semibold">{t('modules.planModuleMatrix')}</h2>
          <p className="text-xs text-muted-foreground mt-1">{t('modules.planModuleMatrixHint')}</p>
        </div>
        
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="w-full" style={{ minWidth: '600px' }}>
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium w-48 sticky left-0 bg-muted/50 z-10">
                    {t('modules.table.plan')}
                  </th>
                  {nonCoreModules.map((module) => {
                    const Icon = getModuleIcon(module.icon);
                    const isDisabled = !module.enabled;
                    const moduleName = getModuleName(module.moduleKey, module.name);
                    
                    return (
                      <th
                        key={module.moduleKey}
                        className={`px-2 py-3 text-center text-xs font-medium min-w-[90px] ${
                          isDisabled ? 'opacity-50' : ''
                        }`}
                        title={moduleName}
                      >
                        <div className="flex flex-col items-center gap-1">
                          <Icon className={`h-4 w-4 ${
                            isDisabled 
                              ? 'text-orange-500' 
                              : 'text-muted-foreground'
                          }`} />
                          <span className="leading-tight">
                            {getShortModuleName(moduleName)}
                          </span>
                          {module.status === 'beta' && (
                            <span className="text-[10px] px-1 py-0.5 rounded bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">
                              β
                            </span>
                          )}
                          {isDisabled && (
                            <Wrench className="h-3 w-3 text-orange-500" />
                          )}
                        </div>
                      </th>
                    );
                  })}
                  <th className="px-4 py-3 text-right text-sm font-medium w-32">
                    {t('modules.table.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {plans?.map((plan) => (
                  <tr key={plan.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 sticky left-0 bg-card z-10">
                      <div className="font-medium">{plan.name}</div>
                      <div className="text-xs text-muted-foreground">{plan.key}</div>
                    </td>
                    {nonCoreModules.map((module) => {
                      const isIncluded = (planModules[plan.id] || []).includes(module.moduleKey);
                      const isEditing = editingPlan === plan.id;
                      const isDisabled = !module.enabled;

                      return (
                        <td key={module.moduleKey} className={`px-2 py-3 text-center ${
                          isDisabled ? 'opacity-50' : ''
                        }`}>
                          {isEditing && !isDisabled ? (
                            <button
                              onClick={() => toggleModuleInPlan(plan.id, module.moduleKey)}
                              className={`p-1.5 rounded-lg transition-all ${
                                isIncluded
                                  ? 'bg-green-100 text-green-600 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400 dark:hover:bg-green-900/50'
                                  : 'bg-gray-100 text-gray-400 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-500 dark:hover:bg-gray-700'
                              }`}
                            >
                              {isIncluded ? (
                                <Check className="h-4 w-4" />
                              ) : (
                                <X className="h-4 w-4" />
                              )}
                            </button>
                          ) : isDisabled ? (
                            <Wrench className="h-4 w-4 text-orange-500 mx-auto" />
                          ) : isIncluded ? (
                            <Check className="h-4 w-4 text-green-600 dark:text-green-400 mx-auto" />
                          ) : (
                            <X className="h-4 w-4 text-gray-300 dark:text-gray-600 mx-auto" />
                          )}
                        </td>
                      );
                    })}
                    <td className="px-4 py-3 text-right">
                      {editingPlan === plan.id ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setEditingPlan(null)}
                            className="px-2 py-1 text-sm text-muted-foreground hover:text-foreground"
                          >
                            {t('modules.actions.cancel')}
                          </button>
                          <button
                            onClick={() => savePlanModules(plan.id)}
                            disabled={updatePlan.isPending || !hasChanges(plan.id)}
                            className="flex items-center gap-1 px-3 py-1 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90 disabled:opacity-50"
                          >
                            <Save className="h-3 w-3" />
                            {updatePlan.isPending
                              ? t('modules.actions.saving')
                              : t('modules.actions.save')}
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setEditingPlan(plan.id)}
                          className="px-3 py-1 text-sm border rounded hover:bg-accent"
                        >
                          {t('modules.actions.edit')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {(!plans || plans.length === 0) && !isLoading && (
          <div className="p-8 text-center text-muted-foreground">
            <AlertCircle className="h-8 w-8 mx-auto mb-2" />
            <p>{t('modules.empty.noPlans')}</p>
            <p className="text-sm">{t('modules.empty.createPlansFirst')}</p>
          </div>
        )}
      </div>

      {/* Info Box */}
      <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">
              {t('modules.info.title')}
            </h3>
            <ul className="text-xs sm:text-sm text-blue-700 dark:text-blue-300 space-y-1">
              <li>• <strong>Core</strong> - {t('modules.info.coreModules')}</li>
              <li>• <strong>{t('modules.switch')}</strong> - {t('modules.info.switchInfo')}</li>
              <li>• <strong>{t('modules.actions.edit')}</strong> - {t('modules.info.editPlan')}</li>
              <li>• {t('modules.info.tenantAccess')}</li>
              <li>• {t('modules.info.immediateEffect')}</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Warning Box */}
      <div className="mt-4 p-4 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-lg">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-orange-600 dark:text-orange-400 mt-0.5 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-medium text-orange-900 dark:text-orange-100 mb-1">
              {t('modules.warning.title')}
            </h3>
            <p className="text-xs sm:text-sm text-orange-700 dark:text-orange-300">
              {t('modules.warning.description')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

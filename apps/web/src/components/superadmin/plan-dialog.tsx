/**
 * Plan Dialog Component
 *
 * Dialog for creating and editing subscription plans.
 * Fetches available modules dynamically from platform configuration.
 */

'use client';

import { useState, useEffect } from 'react';
import { X, Plus, Minus, Loader2 } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import type { RouterOutputs } from '@/lib/trpc';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

// Type for subscription plan from tRPC
type SubscriptionPlan = RouterOutputs['superadmin']['getSubscriptionPlans'][number];

interface PlanDialogProps {
  plan?: SubscriptionPlan | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function PlanDialog({ plan, isOpen, onClose, onSuccess }: PlanDialogProps) {
  const t = useTranslations('superadmin');
  const isEditing = !!plan;

  // Fetch available modules from platform
  const { data: platformModules, isLoading: isLoadingModules } = trpc.superadmin.listPlatformModules.useQuery(
    undefined,
    { enabled: isOpen }
  );

  // Filter to only active (non-maintenance) modules, excluding core
  const availableModules = (platformModules || [])
    .filter((mod) => mod.status === 'active' && !mod.isCore)
    .map((mod) => ({ key: mod.key, name: mod.name }));

  const [formData, setFormData] = useState({
    key: '',
    name: '',
    description: '',
    priceMonthly: 0,
    priceYearly: 0,
    maxUsers: 5,
    maxProjects: 10,
    allowedModules: [] as string[],
    isActive: true,
  });

  const createPlan = trpc.superadmin.createSubscriptionPlan.useMutation({
    onSuccess: () => {
      toast.success('Plan created successfully');
      onSuccess();
      onClose();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updatePlan = trpc.superadmin.updateSubscriptionPlan.useMutation({
    onSuccess: () => {
      toast.success('Plan updated successfully');
      onSuccess();
      onClose();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  useEffect(() => {
    if (plan) {
      setFormData({
        key: plan.key || '',
        name: plan.name || '',
        description: plan.description || '',
        priceMonthly: Number(plan.priceMonthly) || 0,
        priceYearly: Number(plan.priceYearly) || 0,
        maxUsers: plan.maxUsers || 5,
        maxProjects: plan.maxProjects || 10,
        allowedModules: plan.allowedModules || [],
        isActive: plan.isActive ?? true,
      });
    } else {
      setFormData({
        key: '',
        name: '',
        description: '',
        priceMonthly: 0,
        priceYearly: 0,
        maxUsers: 5,
        maxProjects: 10,
        allowedModules: [],
        isActive: true,
      });
    }
  }, [plan]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isEditing) {
      await updatePlan.mutateAsync({
        planId: plan.id,
        ...formData,
      });
    } else {
      await createPlan.mutateAsync(formData);
    }
  };

  const toggleModule = (moduleKey: string) => {
    setFormData((prev) => ({
      ...prev,
      allowedModules: prev.allowedModules.includes(moduleKey)
        ? prev.allowedModules.filter((m) => m !== moduleKey)
        : [...prev.allowedModules, moduleKey],
    }));
  };

  const generateKey = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Dialog */}
      <div className="relative bg-card border rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 flex items-center justify-between p-4 border-b bg-card">
          <h2 className="text-lg font-semibold">
            {isEditing ? t('plans.dialog.editTitle') : t('plans.dialog.createTitle')}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-accent rounded-md">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Plan Name */}
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('plans.dialog.planName')} *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData({
                    ...formData,
                    name: e.target.value,
                    key: isEditing ? formData.key : generateKey(e.target.value),
                  });
                }}
                className="w-full px-3 py-2 border rounded-md bg-background"
                required
              />
            </div>

            {/* Plan Key */}
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('plans.dialog.planKey')} *
              </label>
              <input
                type="text"
                value={formData.key}
                onChange={(e) => setFormData({ ...formData, key: e.target.value })}
                className="w-full px-3 py-2 border rounded-md bg-background"
                required
                pattern="[a-z0-9-]+"
                disabled={isEditing}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Unique identifier (cannot be changed)
              </p>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium mb-1">
              {t('plans.dialog.description')}
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border rounded-md bg-background min-h-[80px]"
              rows={3}
            />
          </div>

          {/* Pricing */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('plans.dialog.priceMonthly')} *
              </label>
              <div className="flex items-center">
                <span className="px-3 py-2 border border-r-0 rounded-l-md bg-muted text-muted-foreground">
                  $
                </span>
                <input
                  type="number"
                  value={formData.priceMonthly}
                  onChange={(e) =>
                    setFormData({ ...formData, priceMonthly: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border rounded-r-md bg-background"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t('plans.dialog.priceYearly')}
              </label>
              <div className="flex items-center">
                <span className="px-3 py-2 border border-r-0 rounded-l-md bg-muted text-muted-foreground">
                  $
                </span>
                <input
                  type="number"
                  value={formData.priceYearly}
                  onChange={(e) =>
                    setFormData({ ...formData, priceYearly: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border rounded-r-md bg-background"
                  min="0"
                  step="0.01"
                />
              </div>
            </div>
          </div>

          {/* Limits */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('plans.dialog.maxUsers')} *
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      maxUsers: Math.max(1, formData.maxUsers - 1),
                    })
                  }
                  className="p-2 border rounded-md hover:bg-accent"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  value={formData.maxUsers}
                  onChange={(e) =>
                    setFormData({ ...formData, maxUsers: Number(e.target.value) })
                  }
                  className="flex-1 px-3 py-2 border rounded-md bg-background text-center"
                  min="1"
                  required
                />
                <button
                  type="button"
                  onClick={() =>
                    setFormData({ ...formData, maxUsers: formData.maxUsers + 1 })
                  }
                  className="p-2 border rounded-md hover:bg-accent"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t('plans.dialog.maxProjects')} *
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      maxProjects: Math.max(1, formData.maxProjects - 1),
                    })
                  }
                  className="p-2 border rounded-md hover:bg-accent"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  value={formData.maxProjects}
                  onChange={(e) =>
                    setFormData({ ...formData, maxProjects: Number(e.target.value) })
                  }
                  className="flex-1 px-3 py-2 border rounded-md bg-background text-center"
                  min="1"
                  required
                />
                <button
                  type="button"
                  onClick={() =>
                    setFormData({ ...formData, maxProjects: formData.maxProjects + 1 })
                  }
                  className="p-2 border rounded-md hover:bg-accent"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Allowed Modules */}
          <div>
            <label className="block text-sm font-medium mb-2">
              {t('plans.dialog.allowedModules')}
            </label>
            {isLoadingModules ? (
              <div className="flex items-center gap-2 text-muted-foreground py-4">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Loading modules...</span>
              </div>
            ) : availableModules.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">
                No active modules available
              </p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {availableModules.map((mod) => (
                  <button
                    key={mod.key}
                    type="button"
                    onClick={() => toggleModule(mod.key)}
                    className={`px-3 py-2 text-sm border rounded-md transition-colors ${
                      formData.allowedModules.includes(mod.key)
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'hover:bg-accent'
                    }`}
                  >
                    {mod.name}
                  </button>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-2">
              {formData.allowedModules.length} modules selected
            </p>
          </div>

          {/* Active Status */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="w-4 h-4"
            />
            <label htmlFor="isActive" className="text-sm font-medium">
              {t('plans.dialog.isActive')}
            </label>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium border rounded-md hover:bg-accent"
            >
              {t('plans.dialog.cancel')}
            </button>
            <button
              type="submit"
              disabled={createPlan.isPending || updatePlan.isPending}
              className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
            >
              {createPlan.isPending || updatePlan.isPending
                ? 'Saving...'
                : isEditing
                ? t('plans.dialog.save')
                : t('plans.dialog.create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

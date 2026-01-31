/**
 * Plans List Component
 *
 * Displays subscription plans as cards.
 */

'use client';

import { useState } from 'react';
import { CreditCard, Users, FolderKanban, Package, MoreVertical, Edit, Trash2 } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import type { RouterOutputs } from '@/lib/trpc';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

// Type for subscription plan from tRPC
type SubscriptionPlan = RouterOutputs['superadmin']['getSubscriptionPlans'][number];

interface PlansListProps {
  onEdit: (plan: SubscriptionPlan) => void;
}

export function PlansList({ onEdit }: PlansListProps) {
  const t = useTranslations('superadmin');
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);

  const { data: plans, isLoading, refetch } = trpc.superadmin.getSubscriptionPlans.useQuery();
  const deletePlan = trpc.superadmin.deleteSubscriptionPlan.useMutation({
    onSuccess: () => {
      toast.success('Plan deleted');
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleDelete = async (planId: string) => {
    if (confirm('Are you sure you want to delete this plan? Tenants using this plan will need to be migrated.')) {
      await deletePlan.mutateAsync({ planId });
    }
    setActionMenuId(null);
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-card border rounded-lg p-6 animate-pulse">
            <div className="h-6 bg-muted rounded w-24 mb-4"></div>
            <div className="h-8 bg-muted rounded w-16 mb-4"></div>
            <div className="space-y-2">
              <div className="h-4 bg-muted rounded w-full"></div>
              <div className="h-4 bg-muted rounded w-3/4"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!plans || plans.length === 0) {
    return (
      <div className="bg-card border rounded-lg p-8 text-center">
        <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">{t('plans.empty')}</h3>
        <p className="text-muted-foreground">{t('plans.createFirst')}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {plans.map((plan) => (
        <div
          key={plan.id}
          className="bg-card border rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
        >
          <div className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                <code className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                  {plan.key}
                </code>
              </div>
              <div className="relative">
                <button
                  onClick={() => setActionMenuId(actionMenuId === plan.id ? null : plan.id)}
                  className="p-1.5 hover:bg-accent rounded-md"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>

                {actionMenuId === plan.id && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setActionMenuId(null)}
                    />
                    <div className="absolute right-0 top-full mt-1 z-20 bg-card border rounded-md shadow-lg py-1 min-w-[120px]">
                      <button
                        onClick={() => {
                          onEdit(plan);
                          setActionMenuId(null);
                        }}
                        className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
                      >
                        <Edit className="h-4 w-4" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(plan.id)}
                        className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Pricing */}
            <div className="mb-4">
              <span className="text-3xl font-bold">
                ${Number(plan.priceMonthly) || 0}
              </span>
              <span className="text-muted-foreground">/month</span>
              {plan.priceYearly && (
                <p className="text-sm text-muted-foreground">
                  ${Number(plan.priceYearly)}/year
                </p>
              )}
            </div>

            {/* Description */}
            {plan.description && (
              <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                {plan.description}
              </p>
            )}

            {/* Limits */}
            <div className="space-y-2 pt-4 border-t">
              <div className="flex items-center gap-2 text-sm">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span>{plan.maxUsers} users</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <FolderKanban className="h-4 w-4 text-muted-foreground" />
                <span>{plan.maxProjects} projects</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Package className="h-4 w-4 text-muted-foreground" />
                <span>{plan.allowedModules.length} modules</span>
              </div>
            </div>

            {/* Modules */}
            {plan.allowedModules.length > 0 && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs font-medium text-muted-foreground mb-2">
                  Included Modules
                </p>
                <div className="flex flex-wrap gap-1">
                  {plan.allowedModules.slice(0, 4).map((mod: string) => (
                    <span
                      key={mod}
                      className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-primary/10 text-primary"
                    >
                      {mod}
                    </span>
                  ))}
                  {plan.allowedModules.length > 4 && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-muted text-muted-foreground">
                      +{plan.allowedModules.length - 4} more
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Status */}
          <div className="px-6 py-3 bg-muted/30 border-t">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                plan.isActive
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                  : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
              }`}
            >
              {plan.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

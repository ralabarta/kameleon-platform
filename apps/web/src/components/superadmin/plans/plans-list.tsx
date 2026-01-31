'use client';

import { Edit, Check, Shield } from 'lucide-react';
// import type { RouterOutputs } from '@/lib/trpc';
// import clsx from 'clsx';

// Manual type definition
export interface SubscriptionPlan {
  id: string;
  key: string;
  name: string;
  description: string | null;
  priceMonthly: any;
  priceYearly: any;
  maxUsers: number;
  maxProjects: number;
  isActive: boolean;
}

// type SubscriptionPlan = RouterOutputs['adminBilling']['getPlans'][number];

interface PlansListProps {
  plans: SubscriptionPlan[];
  isLoading: boolean;
  onEdit: (plan: SubscriptionPlan) => void;
}

export function PlansList({ plans, isLoading, onEdit }: PlansListProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-64 bg-card rounded-lg border animate-pulse" />
        ))}
      </div>
    );
  }

  if (plans.length === 0) {
    return (
      <div className="text-center py-12 bg-card rounded-lg border border-dashed">
        <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-medium">No plans found</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Create your first subscription plan to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {plans.map((plan) => (
        <div
          key={plan.id}
          className="bg-card rounded-lg border shadow-sm hover:shadow-md transition-shadow relative overflow-hidden"
        >
          {/* Active Status Badge */}
          {plan.isActive ? (
             <div className="absolute top-3 right-3">
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                    Active
                </span>
             </div>
          ) : (
            <div className="absolute top-3 right-3">
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400">
                    Inactive
                </span>
             </div>
          )}

          <div className="p-6">
            <h3 className="text-xl font-bold">{plan.name}</h3>
            <p className="text-sm text-muted-foreground mt-2 line-clamp-2 h-10">
              {plan.description || 'No description provided'}
            </p>

            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-3xl font-bold">
                ${plan.priceMonthly?.toString()}
              </span>
              <span className="text-sm text-muted-foreground">/month</span>
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              or ${plan.priceYearly?.toString()} /year
            </div>

            <div className="mt-6 pt-6 border-t space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Check className="h-4 w-4 text-green-500" />
                <span>{plan.maxUsers} Users</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                 <Check className="h-4 w-4 text-green-500" />
                <span>{plan.maxProjects} Projects</span>
              </div>
            </div>

            <div className="mt-8">
              <button
                onClick={() => onEdit(plan)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 border rounded-md hover:bg-accent transition-colors"
              >
                <Edit className="h-4 w-4" />
                Edit Plan
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

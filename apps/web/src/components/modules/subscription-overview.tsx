/**
 * Subscription Overview Component
 *
 * Displays current plan and usage limits.
 */

'use client';

import { BarChart3, Users, Folder, Sparkles } from 'lucide-react';
import clsx from 'clsx';

interface SubscriptionData {
  planKey: string;
  planName: string;
  planDescription: string;
  status: string;
  limits: {
    maxUsers: number;
    maxProjects: number;
  };
  usage: {
    users: number;
    projects: number;
  };
  allowedModules: string[];
  currentPeriodEnd: Date;
}

interface SubscriptionOverviewProps {
  subscription: SubscriptionData;
}

function UsageBar({
  label,
  current,
  max,
  icon: Icon,
}: {
  label: string;
  current: number;
  max: number;
  icon: React.ComponentType<{ className?: string }>;
}) {
  const percentage = max > 0 ? Math.min((current / max) * 100, 100) : 0;
  const isNearLimit = percentage >= 80;
  const isAtLimit = percentage >= 100;

  return (
    <div className="flex-1">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Icon className="h-4 w-4 text-muted-foreground" />
          {label}
        </div>
        <span
          className={clsx(
            'text-sm',
            isAtLimit ? 'text-red-600' : isNearLimit ? 'text-amber-600' : 'text-muted-foreground'
          )}
        >
          {current} / {max}
        </span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={clsx(
            'h-full transition-all duration-300',
            isAtLimit
              ? 'bg-red-500'
              : isNearLimit
              ? 'bg-amber-500'
              : 'bg-primary'
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export function SubscriptionOverview({ subscription }: SubscriptionOverviewProps) {
  const periodEnd = new Date(subscription.currentPeriodEnd);
  const daysUntilRenewal = Math.ceil(
    (periodEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  return (
    <div className="bg-card border rounded-lg p-6 mb-8">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">{subscription.planName}</h2>
            <span
              className={clsx(
                'text-xs px-2 py-0.5 rounded-full',
                subscription.status === 'active'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-muted text-muted-foreground'
              )}
            >
              {subscription.status}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            {subscription.planDescription}
          </p>
        </div>

        <div className="text-right">
          <p className="text-sm text-muted-foreground">
            {daysUntilRenewal > 0
              ? `Renews in ${daysUntilRenewal} days`
              : 'Renewal due'}
          </p>
          <button className="mt-2 px-4 py-2 bg-primary text-primary-foreground text-sm rounded-md hover:bg-primary/90">
            Upgrade Plan
          </button>
        </div>
      </div>

      {/* Usage Bars */}
      <div className="flex flex-col sm:flex-row gap-6">
        <UsageBar
          label="Users"
          current={subscription.usage.users}
          max={subscription.limits.maxUsers}
          icon={Users}
        />
        <UsageBar
          label="Projects"
          current={subscription.usage.projects}
          max={subscription.limits.maxProjects}
          icon={Folder}
        />
      </div>

      {/* Modules count */}
      <div className="mt-4 pt-4 border-t flex items-center gap-2 text-sm text-muted-foreground">
        <BarChart3 className="h-4 w-4" />
        <span>
          {subscription.allowedModules.length} modules available in your plan
        </span>
      </div>
    </div>
  );
}

/**
 * SuperAdmin Dashboard
 *
 * Enhanced overview page with platform statistics, system status, and recent activity.
 */

'use client';

import Link from 'next/link';
import { 
  Building2, 
  Users, 
  CreditCard, 
  Activity,
  TrendingUp,
  UserPlus,
  Settings,
  AlertTriangle,
  FileText,
  Boxes,
  Shield,
  ChevronRight,
  Clock
} from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { useTranslations } from 'next-intl';

// Native time formatting function (replaces date-fns)
function formatTimeAgo(date: Date | string): string {
  const now = new Date();
  const past = new Date(date);
  const diffMs = now.getTime() - past.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return past.toLocaleDateString();
}

interface StatCardProps {
  title: string;
  value: number | string;
  icon: React.ComponentType<{ className?: string }>;
  description?: string;
  trend?: { value: number; label: string };
  variant?: 'default' | 'success' | 'warning';
}

function StatCard({ title, value, icon: Icon, description, trend, variant = 'default' }: StatCardProps) {
  const variantStyles = {
    default: 'bg-primary/10 text-primary',
    success: 'bg-green-500/10 text-green-600',
    warning: 'bg-amber-500/10 text-amber-600',
  };

  return (
    <div className="bg-card border rounded-lg p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-3xl font-bold mt-2">{value}</p>
          {description && (
            <p className="text-xs text-muted-foreground mt-1">{description}</p>
          )}
          {trend && (
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp className="h-3 w-3 text-green-500" />
              <span className="text-xs text-green-600 font-medium">+{trend.value}</span>
              <span className="text-xs text-muted-foreground">{trend.label}</span>
            </div>
          )}
        </div>
        <div className={`h-12 w-12 rounded-full flex items-center justify-center ${variantStyles[variant]}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}

function QuickAction({ 
  href, 
  icon: Icon, 
  title, 
  description 
}: { 
  href: string; 
  icon: React.ComponentType<{ className?: string }>; 
  title: string; 
  description: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 p-3 rounded-lg bg-accent/50 hover:bg-accent transition-colors group"
    >
      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <div className="flex-1">
        <p className="font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
    </Link>
  );
}

function getActivityIcon(entityType: string) {
  switch (entityType.toLowerCase()) {
    case 'tenant': return Building2;
    case 'user': return Users;
    case 'membership': return UserPlus;
    case 'role': return Shield;
    case 'module': return Boxes;
    case 'settings': return Settings;
    default: return Activity;
  }
}

function formatActivityAction(action: string, entityType: string) {
  const actionMap: Record<string, string> = {
    'created': 'created',
    'updated': 'updated',
    'deleted': 'deleted',
    'enabled': 'enabled',
    'disabled': 'disabled',
    'invited': 'invited',
    'joined': 'joined',
    'login': 'logged in',
  };
  return `${actionMap[action.toLowerCase()] || action} ${entityType.toLowerCase()}`;
}

export default function SuperAdminDashboard() {
  const t = useTranslations('superadmin');

  const { data: stats, isLoading } = trpc.superadmin.getDashboard.useQuery(undefined, {
    staleTime: 30 * 1000,
  });

  if (isLoading) {
    return (
      <div className="page-padding">
        <h1 className="text-xl sm:text-2xl font-bold mb-6">{t('dashboard.title')}</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-card border rounded-lg p-4 sm:p-6 animate-pulse">
              <div className="h-4 bg-muted rounded w-24 mb-4"></div>
              <div className="h-8 bg-muted rounded w-16"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="page-padding">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-xl sm:text-2xl font-bold">{t('dashboard.title')}</h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">
          {t('dashboard.description')}
        </p>
      </div>

      {/* System Status Banner */}
      {stats?.maintenanceMode && (
        <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-amber-100 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700 rounded-lg flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <div className="flex-1">
            <p className="font-medium text-amber-800 dark:text-amber-200">
              {t('dashboard.maintenanceModeActive')}
            </p>
            <p className="text-sm text-amber-700 dark:text-amber-300">
              {t('dashboard.maintenanceModeDescription')}
            </p>
          </div>
          <Link 
            href="/superadmin/settings"
            className="px-3 py-1.5 text-sm bg-amber-600 text-white rounded-md hover:bg-amber-700 w-full sm:w-auto text-center"
          >
            {t('dashboard.manageSettings')}
          </Link>
        </div>
      )}

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <StatCard
          title={t('dashboard.totalTenants')}
          value={stats?.totalTenants || 0}
          icon={Building2}
          description={`${stats?.tenantBreakdown?.active || 0} active`}
        />
        <StatCard
          title={t('dashboard.totalUsers')}
          value={stats?.totalUsers || 0}
          icon={Users}
          trend={stats?.newUsersThisWeek ? { value: stats.newUsersThisWeek, label: 'this week' } : undefined}
        />
        <StatCard
          title={t('dashboard.activeSubscriptions')}
          value={stats?.activeSubscriptions || 0}
          icon={CreditCard}
          description="Paid plans"
        />
        <StatCard
          title={t('dashboard.estimatedMRR')}
          value={formatCurrency(stats?.estimatedMRR || 0)}
          icon={TrendingUp}
          description="Monthly recurring"
          variant="success"
        />
      </div>

      {/* Plan Distribution */}
      {stats?.planDistribution && stats.planDistribution.length > 0 && (
        <div className="bg-card border rounded-lg p-4 sm:p-6 mb-6 sm:mb-8">
          <h2 className="text-base sm:text-lg font-semibold mb-4">{t('dashboard.planDistribution')}</h2>
          <div className="space-y-3">
            {stats.planDistribution.map((plan) => {
              const percentage = stats.totalTenants > 0 
                ? Math.round((plan.count / stats.totalTenants) * 100) 
                : 0;
              return (
                <div key={plan.planId} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <div className="w-full sm:w-32 text-sm font-medium truncate">{plan.planName}</div>
                  <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary rounded-full transition-all" 
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <div className="text-sm text-muted-foreground sm:w-20 sm:text-right">
                    {plan.count} ({percentage}%)
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Recent Activity */}
        <div className="bg-card border rounded-lg p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base sm:text-lg font-semibold">{t('dashboard.recentActivity')}</h2>
            <Link
              href="/superadmin/logs"
              className="text-sm text-primary hover:underline flex items-center gap-1"
            >
              {t('dashboard.viewAll')}
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          {stats?.recentActivity && stats.recentActivity.length > 0 ? (
            <div className="space-y-3">
              {stats.recentActivity.slice(0, 6).map((activity) => {
                const Icon = getActivityIcon(activity.entityType);
                return (
                  <div
                    key={activity.id}
                    className="flex items-start gap-3 py-2 border-b last:border-0"
                  >
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm">
                        <span className="font-medium">{activity.userName}</span>
                        {' '}{formatActivityAction(activity.action, activity.entityType)}
                        {activity.tenantName && (
                          <span className="text-muted-foreground"> in {activity.tenantName}</span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTimeAgo(activity.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">{t('dashboard.noActivity')}</p>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-card border rounded-lg p-4 sm:p-6">
          <h2 className="text-base sm:text-lg font-semibold mb-4">{t('dashboard.quickActions')}</h2>
          <div className="space-y-2">
            <QuickAction
              href="/superadmin/tenants"
              icon={Building2}
              title={t('dashboard.actions.manageTenants')}
              description={t('dashboard.actions.manageTenantsDesc')}
            />
            <QuickAction
              href="/superadmin/users"
              icon={Users}
              title={t('dashboard.actions.manageUsers')}
              description={t('dashboard.actions.manageUsersDesc')}
            />
            <QuickAction
              href="/superadmin/roles"
              icon={Shield}
              title={t('dashboard.actions.manageRoles')}
              description={t('dashboard.actions.manageRolesDesc')}
            />
            <QuickAction
              href="/superadmin/modules"
              icon={Boxes}
              title={t('dashboard.actions.manageModules')}
              description={t('dashboard.actions.manageModulesDesc')}
            />
            <QuickAction
              href="/superadmin/logs"
              icon={FileText}
              title={t('dashboard.actions.viewLogs')}
              description={t('dashboard.actions.viewLogsDesc')}
            />
            <QuickAction
              href="/superadmin/settings"
              icon={Settings}
              title={t('dashboard.actions.platformSettings')}
              description={t('dashboard.actions.platformSettingsDesc')}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

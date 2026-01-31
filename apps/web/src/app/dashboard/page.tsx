/**
 * Dashboard Page
 *
 * Role-based dashboard with different views for Admins and Members.
 * - Admins see team metrics and management actions
 * - Members see welcome message, assigned work items, and quick access to modules
 */

'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/app-shell';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth/useAuth';
import { useHasPermission, usePermissions } from '@/lib/permission-context';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import {
  Users,
  UserPlus,
  Shield,
  LayoutDashboard,
  Sparkles,
  ExternalLink,
  User,
  Calendar,
  ClipboardList,
  Clock,
  CheckCircle2,
  Circle,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

// Types for enabled modules
interface EnabledModule {
  key: string;
  name: string;
  description?: string;
  route?: string;
}

interface MemberDashboardProps {
  enabledModules: EnabledModule[];
  userName: string;
  t: ReturnType<typeof useTranslations>;
}

/**
 * MemberDashboard Component
 *
 * Enhanced dashboard for Member users with:
 * - Filtered Quick Access (hides Time Tracking)
 * - My Assigned Work Items widget
 * - My Time This Week summary
 */
function MemberDashboard({ enabledModules, userName: _userName, t }: MemberDashboardProps) {
  const { userId } = usePermissions();

  // Filter out time-tracking module for Members
  const filteredModules = useMemo(() => {
    return enabledModules.filter((m) => m.key !== 'time-tracking');
  }, [enabledModules]);

  // Fetch assigned work items
  const { data: assignedItems, isLoading: isLoadingItems } =
    trpc.workItems.myAssignedItems.useQuery({ limit: 5 }, { enabled: !!userId });

  // Fetch time entries for this week
  const startOfWeek = useMemo(() => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    return new Date(now.setDate(diff));
  }, []);

  const { data: myTimeEntries, isLoading: isLoadingTime } = trpc.timeEntries.myEntries.useQuery(
    { dateFrom: startOfWeek },
    { enabled: !!userId }
  );

  // Calculate time stats
  const timeStats = useMemo(() => {
    if (!myTimeEntries || !myTimeEntries.entries) return { totalMinutes: 0, pendingCount: 0 };
    const totalMinutes = myTimeEntries.entries.reduce((sum, e) => sum + e.durationMinutes, 0);
    const pendingCount = myTimeEntries.entries.filter(
      (e) => e.status === 'draft' || e.status === 'submitted'
    ).length;
    return { totalMinutes, pendingCount };
  }, [myTimeEntries]);

  const formatDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  // Status colors for work items
  const getStatusColor = (category?: string) => {
    switch (category) {
      case 'done':
        return 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300';
      case 'in_progress':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300';
      case 'open':
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  return (
    <>
      {/* Welcome Card */}
      <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border rounded-lg p-6 mb-6">
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0">
            <User className="h-7 w-7 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-semibold mb-1">
              {t('dashboard.welcomeTitle') || 'Welcome to your workspace'}
            </h2>
            <p className="text-muted-foreground">
              {t('dashboard.welcomeDescription') ||
                'Access your modules and manage your work from here.'}
            </p>
          </div>
        </div>
      </div>

      {/* Two column layout for widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* My Assigned Work Items - spans 2 columns */}
        <div className="lg:col-span-2 bg-card border rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-primary" />
              {t('dashboard.myAssignedItems') || 'My Assigned Items'}
            </h2>
            {assignedItems && assignedItems.workItems.length > 0 && (
              <Link
                href="/projects"
                className="text-sm text-primary hover:underline flex items-center gap-1"
              >
                {t('dashboard.viewAll') || 'View All'}
                <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>

          {isLoadingItems ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : assignedItems && assignedItems.workItems.length > 0 ? (
            <div className="space-y-2">
              {assignedItems.workItems.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  href={`/projects/${item.projectId}?workItem=${item.id}`}
                  className="flex items-center gap-3 p-3 rounded-lg border hover:bg-accent transition-colors group"
                >
                  <div className="flex-shrink-0">
                    {item.state?.category === 'done' ? (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    ) : item.state?.category === 'in_progress' ? (
                      <Loader2 className="h-5 w-5 text-blue-500" />
                    ) : (
                      <Circle className="h-5 w-5 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-muted-foreground">{item.key}</span>
                      <Badge
                        variant="secondary"
                        className={`text-xs ${getStatusColor(item.state?.category)}`}
                      >
                        {item.state?.name || 'Open'}
                      </Badge>
                    </div>
                    <p className="font-medium truncate group-hover:text-primary transition-colors">
                      {item.title}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <ClipboardList className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>{t('dashboard.noAssignedItems') || 'No items assigned to you'}</p>
              <p className="text-sm mt-1">
                {t('dashboard.noAssignedItemsHint') ||
                  'When you are assigned to work items, they will appear here.'}
              </p>
            </div>
          )}
        </div>

        {/* My Time This Week - 1 column */}
        <div className="bg-card border rounded-lg p-6">
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
            <Clock className="h-5 w-5 text-primary" />
            {t('dashboard.myTimeThisWeek') || 'My Time This Week'}
          </h2>

          {isLoadingTime ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <>
              <div className="text-center py-4">
                <p className="text-4xl font-bold text-primary">
                  {formatDuration(timeStats.totalMinutes)}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {t('dashboard.hoursLogged') || 'Hours Logged'}
                </p>
              </div>

              {timeStats.pendingCount > 0 && (
                <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <p className="text-sm text-amber-700 dark:text-amber-300 flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    {timeStats.pendingCount} {t('dashboard.pendingApproval') || 'pending approval'}
                  </p>
                </div>
              )}

              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-muted-foreground">
                  {t('dashboard.timeHint') || 'Log time from project work items'}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Quick Access to Modules */}
      {filteredModules.length > 0 && (
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            {t('dashboard.quickAccess') || 'Quick Access'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredModules.map((module) => (
              <Link
                key={module.key}
                href={module.route || '#'}
                className="group bg-card border rounded-lg p-4 hover:border-primary/50 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <LayoutDashboard className="h-5 w-5 text-primary" />
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <h3 className="font-medium">{module.name}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {module.description || t('dashboard.accessModule') || 'Access this module'}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Profile Quick Links */}
      <div className="bg-card border rounded-lg p-6">
        <h2 className="text-lg font-semibold mb-4">
          {t('dashboard.yourAccount') || 'Your Account'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href="/profile/preferences"
            className="flex items-center gap-3 p-4 border rounded-lg hover:bg-accent transition-colors"
          >
            <div className="h-10 w-10 bg-blue-500/10 rounded-lg flex items-center justify-center">
              <User className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-medium">{t('nav.preferences')}</h3>
              <p className="text-sm text-muted-foreground">
                {t('dashboard.preferencesDesc') || 'Update your profile and settings'}
              </p>
            </div>
          </Link>
          <Link
            href="/profile/security"
            className="flex items-center gap-3 p-4 border rounded-lg hover:bg-accent transition-colors"
          >
            <div className="h-10 w-10 bg-green-500/10 rounded-lg flex items-center justify-center">
              <Shield className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <h3 className="font-medium">{t('nav.security')}</h3>
              <p className="text-sm text-muted-foreground">
                {t('dashboard.securityDesc') || 'Manage password and security'}
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* Today's Date */}
      <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Calendar className="h-4 w-4" />
        <span>
          {new Date().toLocaleDateString(undefined, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </span>
      </div>
    </>
  );
}

export default function DashboardPage() {
  const t = useTranslations();
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { isLoading: isPermissionsLoading, isSuperAdmin } = usePermissions();

  // Check if user is Admin
  const isAdmin = useHasPermission(PLATFORM_PERMISSIONS.USER_MANAGE);

  // Admin stats query - only run for admins
  const { data: members, isLoading: isLoadingMembers } = trpc.membership.list.useQuery(
    { limit: 10, offset: 0 },
    { enabled: isAdmin }
  );

  // Get enabled modules for Member dashboard
  const { data: enabledModules } = trpc.modules.getNavigationModules.useQuery();

  // Redirect SuperAdmin to their proper dashboard
  useEffect(() => {
    if (!isAuthLoading && !isPermissionsLoading && isSuperAdmin) {
      router.replace('/superadmin');
    }
  }, [isAuthLoading, isPermissionsLoading, isSuperAdmin, router]);

  // Show loading while checking permissions or if SuperAdmin (will redirect)
  // Also show loading if user exists but we don't have confirmed admin status yet
  // (permissions query might still be in flight)
  if (isAuthLoading || isPermissionsLoading || isSuperAdmin || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <LayoutDashboard className="h-12 w-12 text-primary animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">
            {isSuperAdmin
              ? t('labels.redirecting') || 'Redirecting...'
              : t('labels.verifyingPermissions') || 'Verifying permissions...'}
          </p>
        </div>
      </div>
    );
  }

  // Get current date for greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('dashboard.greetingMorning') || 'Good morning';
    if (hour < 18) return t('dashboard.greetingAfternoon') || 'Good afternoon';
    return t('dashboard.greetingEvening') || 'Good evening';
  };

  const userName = user?.name?.split(' ')[0] || 'User';

  return (
    <AppShell>
      <div className="page-padding">
        {/* Header with personalized greeting */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold">
            {getGreeting()}, {userName}! 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            {isAdmin
              ? t('dashboard.adminSubtitle') || "Here's an overview of your workspace"
              : t('dashboard.memberSubtitle') || 'Welcome to your workspace'}
          </p>
        </div>

        {/* Admin Dashboard */}
        {isAdmin && (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
              <div className="bg-card border rounded-lg p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{t('nav.members')}</p>
                    <p className="text-3xl font-bold">
                      {isLoadingMembers ? '-' : members?.total || 0}
                    </p>
                  </div>
                  <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                </div>
              </div>

              <div className="bg-card border rounded-lg p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{t('labels.status')}: Active</p>
                    <p className="text-3xl font-bold">
                      {isLoadingMembers
                        ? '-'
                        : members?.memberships.filter((m) => m.status === 'active').length || 0}
                    </p>
                  </div>
                  <div className="h-12 w-12 bg-green-500/10 rounded-lg flex items-center justify-center">
                    <UserPlus className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="bg-card border rounded-lg p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{t('labels.status')}: Invited</p>
                    <p className="text-3xl font-bold">
                      {isLoadingMembers
                        ? '-'
                        : members?.memberships.filter((m) => m.status === 'invited').length || 0}
                    </p>
                  </div>
                  <div className="h-12 w-12 bg-yellow-500/10 rounded-lg flex items-center justify-center">
                    <Shield className="h-6 w-6 text-yellow-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Admin Quick Actions */}
            <div className="bg-card border rounded-lg p-4 sm:p-6 mb-6">
              <h2 className="text-lg sm:text-xl font-semibold mb-4">{t('labels.actions')}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <Link
                  href="/members"
                  className="p-3 sm:p-4 border rounded-md hover:bg-accent transition-colors"
                >
                  <h3 className="font-medium mb-1">{t('nav.members')}</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {t('buttons.add')}, {t('buttons.edit')}, {t('buttons.remove')}
                  </p>
                </Link>
                <Link
                  href="/settings/roles"
                  className="p-3 sm:p-4 border rounded-md hover:bg-accent transition-colors"
                >
                  <h3 className="font-medium mb-1">{t('nav.roles')}</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {t('buttons.create')}, {t('buttons.edit')}
                  </p>
                </Link>
              </div>
            </div>
          </>
        )}

        {/* Member Dashboard */}
        {!isAdmin && (
          <MemberDashboard enabledModules={enabledModules || []} userName={userName} t={t} />
        )}
      </div>
    </AppShell>
  );
}

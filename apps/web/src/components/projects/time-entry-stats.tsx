'use client';

/**
 * Time Entry Statistics Component
 *
 * Displays time tracking statistics for a project.
 */

import { useTranslations } from 'next-intl';
import { trpc } from '@/lib/trpc';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Clock, CheckCircle2, AlertCircle, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TimeEntryStatsProps {
  projectId: string;
  workItemId?: string;
  userId?: string; // Optional - if provided, filter stats to this user (for Members)
}

interface StatCardProps {
  label: string;
  value: string;
  subValue?: string;
  icon: React.ReactNode;
  color?: string;
}

function StatCard({ label, value, subValue, icon, color = 'text-gray-600' }: StatCardProps) {
  return (
    <Card className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 border-gray-200 dark:border-gray-700">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              {label}
            </p>
            <p className={cn('text-2xl font-bold mt-1', color)}>{value}</p>
            {subValue && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{subValue}</p>
            )}
          </div>
          <div className={cn('p-2 rounded-lg bg-gray-100 dark:bg-gray-800', color)}>{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function formatDuration(minutes: number): string {
  if (minutes === 0) return '0h';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function TimeEntryStats({ projectId, workItemId, userId }: TimeEntryStatsProps) {
  const t = useTranslations('projects');

  const { data, isLoading, error } = trpc.timeEntries.projectSummary.useQuery(
    { projectId, workItemId, userId },
    { refetchInterval: 30000 } // Refresh every 30 seconds
  );

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return null;
  }

  // Calculate totals
  const totalMinutes = data.byStatus.reduce((sum, s) => sum + (s.totalMinutes || 0), 0);
  const approvedMinutes = data.totalApprovedMinutes || 0;
  const pendingCount = data.byStatus.find((s) => s.status === 'submitted')?.count || 0;
  const draftCount = data.byStatus.find((s) => s.status === 'draft')?.count || 0;
  const contributorsCount = data.byUser?.length || 0;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <StatCard
        label={t('time.stats.totalLogged')}
        value={formatDuration(totalMinutes)}
        subValue={`${data.byStatus.reduce((sum, s) => sum + s.count, 0)} ${t('time.stats.entries')}`}
        icon={<Clock className="h-5 w-5" />}
        color="text-blue-600 dark:text-blue-400"
      />
      <StatCard
        label={t('time.stats.approved')}
        value={formatDuration(approvedMinutes)}
        subValue={
          totalMinutes > 0
            ? `${Math.round((approvedMinutes / totalMinutes) * 100)}% ${t('time.stats.ofTotal')}`
            : undefined
        }
        icon={<CheckCircle2 className="h-5 w-5" />}
        color="text-green-600 dark:text-green-400"
      />
      <StatCard
        label={t('time.stats.pending')}
        value={String(pendingCount)}
        subValue={draftCount > 0 ? `${draftCount} ${t('time.stats.drafts')}` : undefined}
        icon={<AlertCircle className="h-5 w-5" />}
        color="text-amber-600 dark:text-amber-400"
      />
      <StatCard
        label={t('time.stats.contributors')}
        value={String(contributorsCount)}
        icon={<Users className="h-5 w-5" />}
        color="text-purple-600 dark:text-purple-400"
      />
    </div>
  );
}

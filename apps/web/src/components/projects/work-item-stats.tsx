'use client';

/**
 * Work Item Statistics Component
 *
 * Displays work item statistics for a project.
 */

import { useTranslations } from 'next-intl';
import { trpc } from '@/lib/trpc';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle2, Clock, AlertCircle, ListTodo } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WorkItemStatsProps {
  projectId: string;
}

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  color?: string;
  bgColor?: string;
}

function StatCard({
  label,
  value,
  icon,
  color = 'text-gray-600',
  bgColor = 'bg-gray-100',
}: StatCardProps) {
  return (
    <Card className={cn('border-0 shadow-sm', bgColor)}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide opacity-70">{label}</p>
            <p className={cn('text-2xl font-bold mt-1', color)}>{value}</p>
          </div>
          <div className={cn('p-2 rounded-lg bg-white/50', color)}>{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

export function WorkItemStats({ projectId }: WorkItemStatsProps) {
  const t = useTranslations('projects');

  const { data: workItemsData, isLoading } = trpc.workItems.list.useQuery({
    projectId,
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
    );
  }

  const workItems = workItemsData?.workItems || [];

  // Calculate stats based on state category
  const total = workItems.length;
  const completed = workItems.filter((item) => item.state.category === 'done').length;
  const inProgress = workItems.filter((item) => item.state.category === 'in_progress').length;
  const open = workItems.filter((item) => item.state.category === 'open').length;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <StatCard
        label={t('list.stats.total')}
        value={total}
        icon={<ListTodo className="h-5 w-5" />}
        color="text-blue-600"
        bgColor="bg-blue-50 dark:bg-blue-950/30"
      />
      <StatCard
        label={t('list.stats.completed')}
        value={completed}
        icon={<CheckCircle2 className="h-5 w-5" />}
        color="text-green-600"
        bgColor="bg-green-50 dark:bg-green-950/30"
      />
      <StatCard
        label={t('list.stats.inProgress')}
        value={inProgress}
        icon={<Clock className="h-5 w-5" />}
        color="text-amber-600"
        bgColor="bg-amber-50 dark:bg-amber-950/30"
      />
      <StatCard
        label={t('list.stats.open')}
        value={open}
        icon={<AlertCircle className="h-5 w-5" />}
        color="text-purple-600"
        bgColor="bg-purple-50 dark:bg-purple-950/30"
      />
    </div>
  );
}

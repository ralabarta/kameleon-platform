'use client';

/**
 * Budget Chart Component
 *
 * Visual representation of budget vs actual spending.
 */

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { TrendingUp, TrendingDown, DollarSign, Target, CircleDollarSign } from 'lucide-react';

interface BudgetChartProps {
  projectId: string;
}

interface MetricCardProps {
  title: string;
  value: number;
  currency?: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  subtitle?: string;
  className?: string;
}

function MetricCard({
  title,
  value,
  currency = 'USD',
  icon,
  trend,
  subtitle,
  className,
}: MetricCardProps) {
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  return (
    <Card className={className}>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
            <p className="text-2xl font-bold mt-1">{formatter.format(value)}</p>
            {subtitle && (
              <p
                className={cn(
                  'text-xs mt-1',
                  trend === 'up' && 'text-green-600',
                  trend === 'down' && 'text-red-600',
                  trend === 'neutral' && 'text-gray-500'
                )}
              >
                {trend === 'up' && <TrendingUp className="inline w-3 h-3 mr-1" />}
                {trend === 'down' && <TrendingDown className="inline w-3 h-3 mr-1" />}
                {subtitle}
              </p>
            )}
          </div>
          <div className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800">{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function ProgressBar({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  const percentage = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  const overBudget = value > max && max > 0;

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-gray-500">{label}</span>
        <span className={cn('font-medium', overBudget && 'text-red-600')}>
          {percentage.toFixed(1)}%
        </span>
      </div>
      <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all', color, overBudget && 'bg-red-500')}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
    </div>
  );
}

export function BudgetChart({ projectId }: BudgetChartProps) {
  const t = useTranslations('projects');

  const { data: summaryData, isLoading } = trpc.financials.projectSummary.useQuery({ projectId });

  const metrics = useMemo(() => {
    if (!summaryData) return null;

    const expenseBudget = Number(summaryData.expense.budget) || 0;
    const expensePlanned = Number(summaryData.expense.plan) || 0;
    const expenseCommitted = Number(summaryData.expense.committed) || 0;
    const expenseActual = Number(summaryData.expense.actual) || 0;

    const revenueBudget = Number(summaryData.revenue.budget) || 0;
    const revenuePlanned = Number(summaryData.revenue.plan) || 0;
    const revenueActual = Number(summaryData.revenue.actual) || 0;

    const budget = expenseBudget > 0 ? expenseBudget : revenueBudget;
    const planned = expensePlanned > 0 ? expensePlanned : revenuePlanned;
    const actual = expenseActual;
    const committed = expenseCommitted;

    const remaining = budget - actual;
    const variance = budget - actual;
    const variancePercent = budget > 0 ? (variance / budget) * 100 : 0;

    return {
      budget,
      planned,
      committed,
      actual,
      remaining,
      variance,
      variancePercent,
      isUnderBudget: variance >= 0,
      revenueBudget,
      revenueActual,
    };
  }, [summaryData]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
    );
  }

  if (!metrics) {
    return <div className="text-center py-8 text-gray-500">{t('financial.noData')}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          title={t('financials.budget')}
          value={metrics.budget}
          icon={<Target className="w-5 h-5 text-blue-600" />}
        />
        <MetricCard
          title={t('financials.planned')}
          value={metrics.planned}
          icon={<CircleDollarSign className="w-5 h-5 text-purple-600" />}
        />
        <MetricCard
          title={t('financials.actual')}
          value={metrics.actual}
          icon={<DollarSign className="w-5 h-5 text-orange-600" />}
          trend={metrics.isUnderBudget ? 'up' : 'down'}
          subtitle={metrics.isUnderBudget ? t('financial.underBudget') : t('financial.overBudget')}
        />
        <MetricCard
          title={t('financial.remaining')}
          value={metrics.remaining}
          icon={<TrendingUp className="w-5 h-5 text-green-600" />}
          className={!metrics.isUnderBudget ? 'border-red-200 dark:border-red-800' : ''}
        />
      </div>

      {/* Progress Bars */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('financial.budgetProgress')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ProgressBar
            label={t('financials.planned')}
            value={metrics.planned}
            max={metrics.budget}
            color="bg-purple-500"
          />
          <ProgressBar
            label={t('financial.committed')}
            value={metrics.committed}
            max={metrics.budget}
            color="bg-yellow-500"
          />
          <ProgressBar
            label={t('financials.actual')}
            value={metrics.actual}
            max={metrics.budget}
            color="bg-blue-500"
          />
        </CardContent>
      </Card>
    </div>
  );
}

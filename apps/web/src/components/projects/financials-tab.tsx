'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { format } from 'date-fns';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { trpc } from '@/lib/trpc';
import { Plus, DollarSign, TrendingUp, TrendingDown } from 'lucide-react';
import { BudgetChart } from './budget-chart';
import { FinancialEntryForm } from './financial-entry-form';
import { cn } from '@/lib/utils';

interface FinancialsTabProps {
  projectId: string;
}

const BUCKET_STYLES: Record<string, string> = {
  budget: 'bg-blue-100 text-blue-700',
  plan: 'bg-purple-100 text-purple-700',
  committed: 'bg-yellow-100 text-yellow-700',
  actual: 'bg-green-100 text-green-700',
};

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700',
  pending: 'bg-blue-100 text-blue-700',
  approved: 'bg-green-100 text-green-700',
  paid: 'bg-emerald-100 text-emerald-700',
};

export function FinancialsTab({ projectId }: FinancialsTabProps) {
  const t = useTranslations('projects');
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { data, isLoading } = trpc.financials.listEntries.useQuery({
    projectId,
    limit: 50,
  });
  const utils = trpc.useUtils();

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const handleSuccess = () => {
    utils.financials.listEntries.invalidate({ projectId });
    utils.financials.projectSummary.invalidate({ projectId });
  };

  return (
    <div className="space-y-6">
      <BudgetChart projectId={projectId} />

      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{t('financials.entries')}</h3>
        <Button onClick={() => setIsFormOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          {t('financial.addEntry')}
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('financial.date')}</TableHead>
              <TableHead>{t('financial.direction')}</TableHead>
              <TableHead>{t('financial.bucket')}</TableHead>
              <TableHead className="text-right">{t('financial.amount')}</TableHead>
              <TableHead>{t('financial.description')}</TableHead>
              <TableHead>{t('timeEntry.status')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(3)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={6}>
                    <Skeleton className="h-8 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : !data?.entries || data.entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                  {t('financial.noData')}
                </TableCell>
              </TableRow>
            ) : (
              data.entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="font-medium">
                    {format(new Date(entry.date), 'MMM d, yyyy')}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {entry.direction === 'expense' ? (
                        <TrendingDown className="h-4 w-4 text-red-500" />
                      ) : (
                        <TrendingUp className="h-4 w-4 text-green-500" />
                      )}
                      <span className="capitalize">{entry.direction}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={cn('text-xs capitalize', BUCKET_STYLES[entry.bucket])}>
                      {entry.bucket}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {formatCurrency(Number(entry.amount), entry.currency)}
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {entry.description || entry.vendorName || '—'}
                  </TableCell>
                  <TableCell>
                    <Badge className={cn('text-xs capitalize', STATUS_STYLES[entry.status])}>
                      {entry.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <FinancialEntryForm
        projectId={projectId}
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        onSuccess={handleSuccess}
      />
    </div>
  );
}

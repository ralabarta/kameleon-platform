'use client';

/**
 * Time Tracking Page
 *
 * Main time entries list page with filters and pagination.
 * Styled following the Contacts/Projects page pattern.
 */

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { trpc } from '@/lib/trpc';
import { AppShell } from '@/components/layout/app-shell';
import { PermissionGate } from '@/components/rbac';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import {
  Plus,
  Filter,
  RefreshCw,
  X,
  Clock,
  Calendar,
  Loader2,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const PAGE_SIZE = 25;

type StatusFilter = 'draft' | 'submitted' | 'approved' | 'rejected' | 'locked' | undefined;

export default function TimeTrackingPage() {
  const t = useTranslations('timetracking');

  // Pagination state
  const [page, setPage] = useState(1);

  // Filter state
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(undefined);
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  // Fetch time entries
  const { data, isLoading, refetch } = trpc.timeEntries.list.useQuery({
    status: statusFilter,
    dateFrom: dateFrom ? new Date(dateFrom) : undefined,
    dateTo: dateTo ? new Date(dateTo) : undefined,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  const entries = data?.entries || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const hasActiveFilters = statusFilter || dateFrom || dateTo;

  const clearFilters = () => {
    setStatusFilter(undefined);
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'submitted':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'rejected':
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'locked':
        return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
    }
  };

  return (
    <AppShell>
      <div className="p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Clock className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
              <p className="text-muted-foreground mt-1">{t('subtitle')}</p>
            </div>
          </div>
          <PermissionGate permission={PLATFORM_PERMISSIONS.TIMEENTRY_CREATE}>
            <button className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors">
              <Plus className="h-4 w-4" />
              {t('create')}
            </button>
          </PermissionGate>
        </div>

        {/* Action Bar */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {/* Filter count badge */}
            {hasActiveFilters && (
              <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                {[statusFilter, dateFrom, dateTo].filter(Boolean).length} filters
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              className="p-2 hover:bg-accent rounded-md"
              title="Refresh"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-3 py-2 border rounded-md text-sm hover:bg-accent ${
                showFilters ? 'bg-accent' : ''
              }`}
            >
              <Filter className="h-4 w-4" />
              {t('filters.title')}
            </button>
          </div>
        </div>

        {/* Collapsible Filter Panel */}
        {showFilters && (
          <div className="mb-4 p-4 bg-muted/30 border rounded-lg">
            <div className="flex flex-wrap items-center gap-4">
              {/* Status Filter */}
              <select
                value={statusFilter || ''}
                onChange={(e) => {
                  setStatusFilter((e.target.value as StatusFilter) || undefined);
                  setPage(1);
                }}
                className="px-3 py-2 border rounded-md text-sm bg-background"
              >
                <option value="">{t('filters.allStatuses')}</option>
                <option value="draft">{t('status.draft')}</option>
                <option value="submitted">{t('status.submitted')}</option>
                <option value="approved">{t('status.approved')}</option>
                <option value="rejected">{t('status.rejected')}</option>
                <option value="locked">{t('status.locked')}</option>
              </select>

              {/* Date From */}
              <div className="flex items-center gap-2">
                <label className="text-sm text-muted-foreground">{t('filters.from')}:</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-2 border rounded-md text-sm bg-background"
                />
              </div>

              {/* Date To */}
              <div className="flex items-center gap-2">
                <label className="text-sm text-muted-foreground">{t('filters.to')}:</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-2 border rounded-md text-sm bg-background"
                />
              </div>

              {/* Clear Filters */}
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 rounded-md"
                >
                  <X className="h-4 w-4" />
                  {t('filters.clear')}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Time Entries Table */}
        <div className="bg-card border rounded-lg mb-4">
          <div className="table-responsive">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium">{t('table.date')}</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">{t('table.project')}</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">{t('table.duration')}</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">
                    {t('table.description')}
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium">{t('table.status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                    </td>
                  </tr>
                ) : !entries.length ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                      <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>{t('empty')}</p>
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{new Date(entry.date).toLocaleDateString()}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm">{entry.project?.name || '-'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm font-mono">
                          {formatDuration(entry.durationMinutes)}
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-[200px] truncate">
                        <span className="text-sm">{entry.description || '-'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${getStatusColor(entry.status)}`}
                        >
                          {entry.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, total)} of {total}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(1)}
                disabled={page === 1}
                className="p-2 rounded hover:bg-accent disabled:opacity-50"
              >
                <ChevronsLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="p-2 rounded hover:bg-accent disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-3 py-1 text-sm">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
                className="p-2 rounded hover:bg-accent disabled:opacity-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage(totalPages)}
                disabled={page === totalPages}
                className="p-2 rounded hover:bg-accent disabled:opacity-50"
              >
                <ChevronsRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

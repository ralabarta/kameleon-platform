'use client';

/**
 * Time Entry List Component
 *
 * Table view of time entries with status, approvals, filters, and stats.
 */

import { useState, useMemo } from 'react';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { trpc } from '@/lib/trpc';
import { Plus, Check, X, Clock, Send, MoreHorizontal, Pencil, Trash2, Filter } from 'lucide-react';
import { TimeEntryForm, type TimeEntryData } from './time-entry-form';
import { TimeEntryStats } from './time-entry-stats';
import { TimeEntryFilters, type TimeEntryFiltersState } from './time-entry-filters';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import Image from 'next/image';
import { useHasPermission, usePermissions } from '@/lib/permission-context';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';

interface TimeEntryListProps {
  projectId: string;
  workItemId?: string;
  showApprovalActions?: boolean;
}

const STATUS_STYLES: Record<string, { color: string; label: string }> = {
  draft: { color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', label: 'Draft' },
  submitted: {
    color: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
    label: 'Pending',
  },
  approved: {
    color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
    label: 'Approved',
  },
  rejected: {
    color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
    label: 'Rejected',
  },
  locked: {
    color: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
    label: 'Locked',
  },
};

export function TimeEntryList({
  projectId,
  workItemId,
  showApprovalActions = false,
}: TimeEntryListProps) {
  const t = useTranslations('projects');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<TimeEntryData | null>(null);
  const [deleteEntryId, setDeleteEntryId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<TimeEntryFiltersState>({});

  // Check if user is admin (can manage time entries for others)
  const isAdmin = useHasPermission(PLATFORM_PERMISSIONS.PROJECT_EDIT);
  const { userId: currentUserId } = usePermissions();

  // Build query params from filters
  // For non-admin users, always filter to their own entries
  const queryParams = useMemo(
    () => ({
      projectId,
      ...(workItemId && { workItemId }),
      ...(filters.status && {
        status: filters.status as 'draft' | 'submitted' | 'approved' | 'rejected' | 'locked',
      }),
      // Force userId to current user for non-admins, otherwise use selected filter
      userId: !isAdmin && currentUserId ? currentUserId : filters.userId || undefined,
      ...(filters.dateFrom && { dateFrom: new Date(filters.dateFrom) }),
      ...(filters.dateTo && { dateTo: new Date(filters.dateTo) }),
    }),
    [projectId, workItemId, filters, isAdmin, currentUserId]
  );

  const { data: entries, isLoading, error } = trpc.timeEntries.list.useQuery(queryParams);
  const submitMutation = trpc.timeEntries.submit.useMutation();
  const approveMutation = trpc.timeEntries.approve.useMutation();
  const rejectMutation = trpc.timeEntries.reject.useMutation();
  const deleteMutation = trpc.timeEntries.delete.useMutation();
  const utils = trpc.useUtils();

  // Filter entries by search term client-side
  const filteredEntries = useMemo(() => {
    if (!entries?.entries) return [];
    if (!filters.search) return entries.entries;

    const search = filters.search.toLowerCase();
    return entries.entries.filter(
      (entry) =>
        entry.description?.toLowerCase().includes(search) ||
        entry.workItem?.title?.toLowerCase().includes(search) ||
        entry.workItem?.key?.toLowerCase().includes(search) ||
        entry.user?.name?.toLowerCase().includes(search)
    );
  }, [entries, filters.search]);

  const totalMinutes = useMemo(() => {
    return filteredEntries.reduce(
      (sum: number, e: { durationMinutes: number }) => sum + e.durationMinutes,
      0
    );
  }, [filteredEntries]);

  const formatDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}h ${m}m`;
  };

  const invalidateAll = async () => {
    await Promise.all([
      utils.timeEntries.list.invalidate(),
      utils.timeEntries.projectSummary.invalidate(),
    ]);
  };

  const handleSubmit = async (id: string) => {
    try {
      await submitMutation.mutateAsync({ timeEntryId: id });
      toast.success(t('timeEntry.submitSuccess'));
      await invalidateAll();
    } catch (error: unknown) {
      toast.error(t('timeEntry.submitError'));
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await approveMutation.mutateAsync({ timeEntryId: id });
      toast.success(t('timeEntry.approveSuccess'));
      await invalidateAll();
    } catch (error: unknown) {
      toast.error(t('timeEntry.approveError'));
    }
  };

  const handleReject = async (id: string) => {
    try {
      await rejectMutation.mutateAsync({ timeEntryId: id });
      toast.success(t('timeEntry.rejectSuccess'));
      await invalidateAll();
    } catch (error: unknown) {
      toast.error(t('timeEntry.rejectError'));
    }
  };

  const handleDelete = async () => {
    if (!deleteEntryId) return;
    try {
      await deleteMutation.mutateAsync({ timeEntryId: deleteEntryId });
      toast.success(t('timeEntry.deleteSuccess'));
      await invalidateAll();
    } catch (error: unknown) {
      toast.error(t('timeEntry.deleteError'));
    } finally {
      setDeleteEntryId(null);
    }
  };

  const handleEdit = (entry: TimeEntryData) => {
    setEditEntry(entry);
    setIsFormOpen(true);
  };

  const handleFormClose = (open: boolean) => {
    setIsFormOpen(open);
    if (!open) {
      setEditEntry(null);
    }
  };

  const clearFilters = () => {
    setFilters({});
  };

  const hasActiveFilters =
    filters.dateFrom || filters.dateTo || filters.status || filters.userId || filters.search;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8 text-red-500">
        Error loading time entries: {error.message}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Statistics Panel */}
      <TimeEntryStats
        projectId={projectId}
        workItemId={workItemId}
        userId={!isAdmin ? currentUserId : undefined}
      />

      {/* Header with actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-500">
            <span className="font-medium text-gray-900 dark:text-gray-100">
              {formatDuration(totalMinutes)}
            </span>{' '}
            {t('time.totalLogged')}
            {filteredEntries.length !== (entries?.entries?.length || 0) && (
              <span className="ml-2 text-xs">
                ({filteredEntries.length} {t('time.of')} {entries?.entries?.length})
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={showFilters ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className={hasActiveFilters ? 'border-blue-500' : ''}
          >
            <Filter className="mr-2 h-4 w-4" />
            {t('time.filters.title')}
            {hasActiveFilters && (
              <Badge variant="secondary" className="ml-2 h-5 px-1.5">
                {Object.values(filters).filter(Boolean).length}
              </Badge>
            )}
          </Button>
          <Button onClick={() => setIsFormOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            {t('timeEntry.log')}
          </Button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <TimeEntryFilters
          projectId={projectId}
          filters={filters}
          onFiltersChange={setFilters}
          onClear={clearFilters}
          isAdmin={isAdmin}
        />
      )}

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('timeEntry.date')}</TableHead>
              <TableHead>{t('timeEntry.user')}</TableHead>
              <TableHead>{t('workItem.title')}</TableHead>
              <TableHead>{t('timeEntry.duration')}</TableHead>
              <TableHead>{t('timeEntry.description')}</TableHead>
              <TableHead>{t('timeEntry.status')}</TableHead>
              <TableHead className="w-[100px]">{t('actions.title')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEntries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                  {hasActiveFilters ? t('time.noResults') : t('time.empty')}
                </TableCell>
              </TableRow>
            ) : (
              filteredEntries.map((entry) => {
                const statusStyle = STATUS_STYLES[entry.status] || STATUS_STYLES['draft'];
                const canEdit = entry.status === 'draft' || entry.status === 'rejected';
                const canDelete = entry.status === 'draft' || entry.status === 'rejected';
                const canSubmit = entry.status === 'draft';
                const canApprove = entry.status === 'submitted' && showApprovalActions;

                return (
                  <TableRow key={entry.id}>
                    <TableCell className="font-medium">
                      {format(new Date(entry.date), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {entry.user?.avatarUrl ? (
                          <Image
                            src={entry.user.avatarUrl}
                            alt=""
                            width={24}
                            height={24}
                            className="rounded-full"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs">
                            {entry.user?.name?.[0] || '?'}
                          </div>
                        )}
                        <span className="text-sm truncate max-w-[120px]">
                          {entry.user?.name || entry.user?.email || '—'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {entry.workItem ? (
                        <span className="text-sm">
                          <span className="font-mono text-gray-500">{entry.workItem.key}</span>{' '}
                          <span className="truncate max-w-[150px] inline-block align-bottom">
                            {entry.workItem.title}
                          </span>
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        {formatDuration(entry.durationMinutes)}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-[200px]">
                      <span className="truncate block">{entry.description || '—'}</span>
                    </TableCell>
                    <TableCell>
                      <Badge className={cn('text-xs', statusStyle.color)} variant="secondary">
                        {t(`timeEntry.statuses.${entry.status}`)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {canEdit && (
                            <DropdownMenuItem onClick={() => handleEdit(entry as TimeEntryData)}>
                              <Pencil className="mr-2 h-4 w-4" />
                              {t('actions.edit')}
                            </DropdownMenuItem>
                          )}
                          {canSubmit && (
                            <DropdownMenuItem onClick={() => handleSubmit(entry.id)}>
                              <Send className="mr-2 h-4 w-4" />
                              {t('timeEntry.submit')}
                            </DropdownMenuItem>
                          )}
                          {canApprove && (
                            <>
                              <DropdownMenuItem
                                onClick={() => handleApprove(entry.id)}
                                className="text-green-600"
                              >
                                <Check className="mr-2 h-4 w-4" />
                                {t('timeEntry.approve')}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleReject(entry.id)}
                                className="text-red-600"
                              >
                                <X className="mr-2 h-4 w-4" />
                                {t('timeEntry.reject')}
                              </DropdownMenuItem>
                            </>
                          )}
                          {canDelete && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeleteEntryId(entry.id)}
                                className="text-red-600"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                {t('actions.delete')}
                              </DropdownMenuItem>
                            </>
                          )}
                          {!canEdit && !canSubmit && !canApprove && !canDelete && (
                            <DropdownMenuItem disabled>{t('actions.noActions')}</DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Create/Edit Form */}
      <TimeEntryForm
        projectId={projectId}
        workItemId={workItemId}
        open={isFormOpen}
        onOpenChange={handleFormClose}
        onSuccess={() => invalidateAll()}
        isAdmin={isAdmin}
        editEntry={editEntry}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteEntryId} onOpenChange={() => setDeleteEntryId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('timeEntry.confirmDelete')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('timeEntry.confirmDeleteDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('form.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
              {t('actions.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

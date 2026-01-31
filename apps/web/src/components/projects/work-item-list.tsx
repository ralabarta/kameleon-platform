'use client';

/**
 * Work Item List Component
 *
 * Table view of work items with sorting, filtering, statistics, and archive support.
 */

import { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { StateBadge } from './state-badge';
import { PriorityIndicator } from './priority-badge';
import { WorkItemStats } from './work-item-stats';
import { WorkItemFilters, type WorkItemFiltersState } from './work-item-filters';
import { trpc } from '@/lib/trpc';
import {
  Search,
  ArrowUpDown,
  User,
  Filter,
  MoreHorizontal,
  Eye,
  Pencil,
  Archive,
  ArchiveRestore,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface WorkItemListProps {
  projectId: string;
  onWorkItemClick?: (id: string) => void;
  onEditClick?: (id: string) => void;
}

type SortField = 'key' | 'title' | 'priority' | 'state' | 'type';
type SortDir = 'asc' | 'desc';

export function WorkItemList({ projectId, onWorkItemClick, onEditClick }: WorkItemListProps) {
  const t = useTranslations('projects');
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('key');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<WorkItemFiltersState>({});
  const [showArchived, setShowArchived] = useState(false);

  const { data: workItemsData, isLoading } = trpc.workItems.list.useQuery({
    projectId,
    search: search || undefined,
    includeArchived: showArchived,
  });

  // Memoize workItems to avoid dependency issues
  const workItems = useMemo(() => workItemsData?.workItems || [], [workItemsData?.workItems]);

  const utils = trpc.useUtils();

  const archiveMutation = trpc.workItems.archive.useMutation({
    onSuccess: () => {
      toast.success(t('list.archiveSuccess'));
      utils.workItems.list.invalidate();
    },
    onError: (error) => {
      toast.error(t('list.archiveError'), { description: error.message });
    },
  });

  const restoreMutation = trpc.workItems.restore.useMutation({
    onSuccess: () => {
      toast.success(t('list.restoreSuccess'));
      utils.workItems.list.invalidate();
    },
    onError: (error) => {
      toast.error(t('list.restoreError'), { description: error.message });
    },
  });

  // Apply client-side filters and sorting
  const filteredAndSortedItems = useMemo(() => {
    let items = [...workItems];

    // Apply filters
    if (filters.typeId) {
      items = items.filter((item) => item.type.id === filters.typeId);
    }
    if (filters.stateId) {
      items = items.filter((item) => item.state.id === filters.stateId);
    }
    if (filters.priority) {
      items = items.filter((item) => item.priority === parseInt(filters.priority!));
    }
    if (filters.assigneeId) {
      if (filters.assigneeId === 'unassigned') {
        items = items.filter((item) => !item.assignee);
      } else {
        items = items.filter((item) => item.assignee?.id === filters.assigneeId);
      }
    }

    // Apply sorting
    items.sort((a, b) => {
      let compare = 0;
      switch (sortField) {
        case 'key':
          compare = a.key.localeCompare(b.key);
          break;
        case 'title':
          compare = a.title.localeCompare(b.title);
          break;
        case 'priority':
          compare = a.priority - b.priority;
          break;
        case 'state':
          compare = a.state.name.localeCompare(b.state.name);
          break;
        case 'type':
          compare = a.type.name.localeCompare(b.type.name);
          break;
      }
      return sortDir === 'asc' ? compare : -compare;
    });

    return items;
  }, [workItems, filters, sortField, sortDir]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const SortButton = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <Button
      variant="ghost"
      size="sm"
      className="h-8 -ml-3 font-medium"
      onClick={() => toggleSort(field)}
    >
      {children}
      {sortField === field ? (
        sortDir === 'asc' ? (
          <ChevronUp className="ml-1 h-3 w-3" />
        ) : (
          <ChevronDown className="ml-1 h-3 w-3" />
        )
      ) : (
        <ArrowUpDown className="ml-1 h-3 w-3 opacity-50" />
      )}
    </Button>
  );

  const hasActiveFilters =
    filters.typeId || filters.stateId || filters.priority || filters.assigneeId;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-20" />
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

  return (
    <div className="space-y-4">
      {/* Statistics Panel */}
      <WorkItemStats projectId={projectId} />

      {/* Search and Filter Controls */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder={t('list.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={showFilters ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className={cn(hasActiveFilters && 'border-blue-500 text-blue-600')}
          >
            <Filter className="mr-2 h-4 w-4" />
            {t('list.filters.title')}
            {hasActiveFilters && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-blue-100 text-blue-600 rounded-full">
                !
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <WorkItemFilters
          projectId={projectId}
          filters={filters}
          onFiltersChange={setFilters}
          showArchived={showArchived}
          onShowArchivedChange={setShowArchived}
        />
      )}

      {/* Results count */}
      <div className="text-sm text-gray-500">
        {filteredAndSortedItems.length} {t('list.of')} {workItems.length} {t('list.items')}
        {showArchived && (
          <span className="ml-2 text-amber-600">({t('list.filters.includingArchived')})</span>
        )}
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">
                <SortButton field="key">{t('list.key')}</SortButton>
              </TableHead>
              <TableHead className="min-w-[200px]">
                <SortButton field="title">{t('list.title')}</SortButton>
              </TableHead>
              <TableHead className="w-[100px]">
                <SortButton field="type">{t('list.type')}</SortButton>
              </TableHead>
              <TableHead className="w-[120px]">
                <SortButton field="state">{t('list.state')}</SortButton>
              </TableHead>
              <TableHead className="w-[80px]">
                <SortButton field="priority">{t('workItem.priority')}</SortButton>
              </TableHead>
              <TableHead className="w-[150px]">{t('list.assignee')}</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAndSortedItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                  {hasActiveFilters ? t('list.noResults') : t('list.empty')}
                </TableCell>
              </TableRow>
            ) : (
              filteredAndSortedItems.map((item) => (
                <TableRow
                  key={item.id}
                  className={cn(
                    'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800',
                    item.archivedAt && 'opacity-60 bg-gray-50 dark:bg-gray-900'
                  )}
                  onClick={() => onWorkItemClick?.(item.id)}
                >
                  <TableCell className="font-mono text-sm text-gray-500">{item.key}</TableCell>
                  <TableCell className="font-medium">
                    {item.title}
                    {item.archivedAt && (
                      <span className="ml-2 text-xs text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded">
                        {t('list.archived')}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs"
                      style={{
                        backgroundColor: `${item.type.color || '#6b7280'}20`,
                        color: item.type.color || '#6b7280',
                      }}
                    >
                      {item.type.name}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StateBadge
                      name={item.state.name}
                      category={
                        item.state.category as 'open' | 'in_progress' | 'done' | 'cancelled'
                      }
                      color={item.state.color}
                    />
                  </TableCell>
                  <TableCell>
                    <PriorityIndicator value={item.priority} className="w-4 h-4" />
                  </TableCell>
                  <TableCell>
                    {item.assignee ? (
                      <span className="flex items-center gap-1.5 text-sm">
                        <User className="w-3.5 h-3.5" />
                        {item.assignee.name}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-sm">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            onWorkItemClick?.(item.id);
                          }}
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          {t('actions.view')}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditClick?.(item.id);
                          }}
                        >
                          <Pencil className="mr-2 h-4 w-4" />
                          {t('actions.edit')}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {item.archivedAt ? (
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              restoreMutation.mutate({ workItemId: item.id });
                            }}
                            className="text-green-600"
                          >
                            <ArchiveRestore className="mr-2 h-4 w-4" />
                            {t('actions.restore')}
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              archiveMutation.mutate({ workItemId: item.id });
                            }}
                            className="text-amber-600"
                          >
                            <Archive className="mr-2 h-4 w-4" />
                            {t('actions.archive')}
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

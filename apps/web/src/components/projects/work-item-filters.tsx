'use client';

/**
 * Work Item Filters Component
 *
 * Filter controls for work item list including type, state, priority, assignee filters
 * and an archive toggle.
 */

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { trpc } from '@/lib/trpc';
import { X, Archive } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface WorkItemFiltersState {
  typeId?: string;
  stateId?: string;
  priority?: string;
  assigneeId?: string;
}

interface WorkItemFiltersProps {
  projectId: string;
  filters: WorkItemFiltersState;
  onFiltersChange: (filters: WorkItemFiltersState) => void;
  showArchived: boolean;
  onShowArchivedChange: (show: boolean) => void;
}

export function WorkItemFilters({
  projectId,
  filters,
  onFiltersChange,
  showArchived,
  onShowArchivedChange,
}: WorkItemFiltersProps) {
  const t = useTranslations('projects');

  // Fetch types and states from workflow config
  const { data: workflowConfig } = trpc.workItems.getProjectWorkflowConfig.useQuery({ projectId });
  const { data: membersData } = trpc.projects.listMembers.useQuery({ projectId });

  const types = workflowConfig?.types || [];
  const states = workflowConfig?.states || [];
  const members = membersData || [];

  const hasActiveFilters =
    filters.typeId || filters.stateId || filters.priority || filters.assigneeId;

  const clearFilters = () => {
    onFiltersChange({});
  };

  const updateFilter = (key: keyof WorkItemFiltersState, value: string | undefined) => {
    onFiltersChange({
      ...filters,
      [key]: value === 'all' ? undefined : value,
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3 py-3">
      {/* Type Filter */}
      <Select value={filters.typeId || 'all'} onValueChange={(v) => updateFilter('typeId', v)}>
        <SelectTrigger className="w-[140px] h-9">
          <SelectValue placeholder={t('list.filters.type')} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('list.filters.allTypes')}</SelectItem>
          {types.map((type) => (
            <SelectItem key={type.id} value={type.id}>
              <span className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: type.color || '#6b7280' }}
                />
                {type.name}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* State Filter */}
      <Select value={filters.stateId || 'all'} onValueChange={(v) => updateFilter('stateId', v)}>
        <SelectTrigger className="w-[140px] h-9">
          <SelectValue placeholder={t('list.filters.state')} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('list.filters.allStates')}</SelectItem>
          {states.map((state) => (
            <SelectItem key={state.id} value={state.id}>
              <span className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: state.color || '#6b7280' }}
                />
                {state.name}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Priority Filter */}
      <Select value={filters.priority || 'all'} onValueChange={(v) => updateFilter('priority', v)}>
        <SelectTrigger className="w-[130px] h-9">
          <SelectValue placeholder={t('list.filters.priority')} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('list.filters.allPriorities')}</SelectItem>
          <SelectItem value="1">{t('priority.highest')}</SelectItem>
          <SelectItem value="2">{t('priority.high')}</SelectItem>
          <SelectItem value="3">{t('priority.medium')}</SelectItem>
          <SelectItem value="4">{t('priority.low')}</SelectItem>
          <SelectItem value="5">{t('priority.lowest')}</SelectItem>
        </SelectContent>
      </Select>

      {/* Assignee Filter */}
      <Select
        value={filters.assigneeId || 'all'}
        onValueChange={(v) => updateFilter('assigneeId', v)}
      >
        <SelectTrigger className="w-[150px] h-9">
          <SelectValue placeholder={t('list.filters.assignee')} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('list.filters.allAssignees')}</SelectItem>
          <SelectItem value="unassigned">{t('list.filters.unassigned')}</SelectItem>
          {members.map((member) => (
            <SelectItem key={member.userId} value={member.userId}>
              {member.user?.name || member.user?.email || '—'}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Show Archived Toggle */}
      <Button
        variant={showArchived ? 'secondary' : 'outline'}
        size="sm"
        onClick={() => onShowArchivedChange(!showArchived)}
        className={cn(
          'h-9',
          showArchived && 'bg-amber-100 text-amber-700 border-amber-300 hover:bg-amber-200'
        )}
      >
        <Archive className="mr-2 h-4 w-4" />
        {t('list.filters.showArchived')}
      </Button>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 text-gray-500">
          <X className="mr-1 h-3 w-3" />
          {t('list.filters.clear')}
        </Button>
      )}
    </div>
  );
}

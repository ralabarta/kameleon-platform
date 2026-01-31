'use client';

/**
 * Time Entry Filters Component
 *
 * Filter controls for time entry list.
 */

import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { trpc } from '@/lib/trpc';
import { X, Filter } from 'lucide-react';

export interface TimeEntryFiltersState {
  dateFrom?: string;
  dateTo?: string;
  status?: string;
  userId?: string;
  search?: string;
}

interface TimeEntryFiltersProps {
  projectId: string;
  filters: TimeEntryFiltersState;
  onFiltersChange: (filters: TimeEntryFiltersState) => void;
  onClear: () => void;
  isAdmin?: boolean; // Hide user filter for non-admin users
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'submitted', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'locked', label: 'Locked' },
];

export function TimeEntryFilters({
  projectId,
  filters,
  onFiltersChange,
  onClear,
  isAdmin = false,
}: TimeEntryFiltersProps) {
  const t = useTranslations('projects');

  // Fetch project members for user filter (only for admins)
  const { data: members } = trpc.projects.listMembers.useQuery({ projectId }, { enabled: isAdmin });

  const hasActiveFilters =
    filters.dateFrom || filters.dateTo || filters.status || filters.userId || filters.search;

  const updateFilter = (key: keyof TimeEntryFiltersState, value: string | undefined) => {
    onFiltersChange({
      ...filters,
      [key]: value === '' || value === 'all' ? undefined : value,
    });
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 mb-4 border border-gray-200 dark:border-gray-800">
      <div className="flex items-center gap-2 mb-3">
        <Filter className="h-4 w-4 text-gray-500" />
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {t('time.filters.title')}
        </span>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={onClear} className="ml-auto h-7 text-xs">
            <X className="h-3 w-3 mr-1" />
            {t('time.filters.clear')}
          </Button>
        )}
      </div>

      <div className={`grid grid-cols-2 ${isAdmin ? 'md:grid-cols-5' : 'md:grid-cols-4'} gap-3`}>
        {/* Date From */}
        <div className="space-y-1">
          <Label className="text-xs text-gray-500">{t('time.filters.dateFrom')}</Label>
          <Input
            type="date"
            value={filters.dateFrom || ''}
            onChange={(e) => updateFilter('dateFrom', e.target.value)}
            className="h-8 text-sm"
          />
        </div>

        {/* Date To */}
        <div className="space-y-1">
          <Label className="text-xs text-gray-500">{t('time.filters.dateTo')}</Label>
          <Input
            type="date"
            value={filters.dateTo || ''}
            onChange={(e) => updateFilter('dateTo', e.target.value)}
            className="h-8 text-sm"
          />
        </div>

        {/* Status */}
        <div className="space-y-1">
          <Label className="text-xs text-gray-500">{t('time.filters.status')}</Label>
          <Select
            value={filters.status || 'all'}
            onValueChange={(value) => updateFilter('status', value)}
          >
            <SelectTrigger className="h-8 text-sm">
              <SelectValue placeholder={t('time.filters.allStatuses')} />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* User - Only visible for admins */}
        {isAdmin && (
          <div className="space-y-1">
            <Label className="text-xs text-gray-500">{t('time.filters.user')}</Label>
            <Select
              value={filters.userId || 'all'}
              onValueChange={(value) => updateFilter('userId', value)}
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue placeholder={t('time.filters.allUsers')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('time.filters.allUsers')}</SelectItem>
                {members?.map((member) => (
                  <SelectItem key={member.userId} value={member.userId}>
                    {member.user.name || member.user.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Search */}
        <div className="space-y-1">
          <Label className="text-xs text-gray-500">{t('time.filters.search')}</Label>
          <Input
            type="text"
            placeholder={t('time.filters.searchPlaceholder')}
            value={filters.search || ''}
            onChange={(e) => updateFilter('search', e.target.value)}
            className="h-8 text-sm"
          />
        </div>
      </div>
    </div>
  );
}

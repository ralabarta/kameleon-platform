/**
 * Audit Log Filters Component
 *
 * Enhanced filter controls with:
 * - Action and entity type filters
 * - Date range filters
 * - Search by entity ID, user, or keyword
 * - Export functionality
 */

'use client';

import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc';
import { Search, X, Download, Loader2 } from 'lucide-react';

interface Filters {
  action?: string;
  entityType?: string;
  entityId?: string;
  userId?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

interface AuditLogFiltersProps {
  onFilterChange: (filters: Filters) => void;
}

export function AuditLogFilters({ onFilterChange }: AuditLogFiltersProps) {
  const [action, setAction] = useState<string>('');
  const [entityType, setEntityType] = useState<string>('');
  const [entityId, setEntityId] = useState<string>('');
  const [userId, setUserId] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [isExporting, setIsExporting] = useState(false);

  const { data: actions } = trpc.audit.getActions.useQuery();
  const { data: entityTypes } = trpc.audit.getEntityTypes.useQuery();
  
  // Export mutation
  const exportCsv = trpc.audit.exportCsv.useQuery(
    { filters: buildFilters(), maxRows: 5000 },
    { enabled: false }
  );

  function buildFilters(): Filters {
    const filters: Filters = {};
    if (action) filters.action = action;
    if (entityType) filters.entityType = entityType;
    if (entityId) filters.entityId = entityId;
    if (userId) filters.userId = userId;
    if (dateFrom) filters.dateFrom = new Date(dateFrom);
    if (dateTo) filters.dateTo = new Date(dateTo);
    return filters;
  }

  const handleApply = () => {
    onFilterChange(buildFilters());
  };

  const handleClear = () => {
    setAction('');
    setEntityType('');
    setEntityId('');
    setUserId('');
    setDateFrom('');
    setDateTo('');
    onFilterChange({});
  };

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    try {
      const result = await exportCsv.refetch();
      if (result.data) {
        // Create blob and download
        const blob = new Blob([result.data.csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = result.data.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  }, [exportCsv]);

  const hasFilters = action || entityType || entityId || userId || dateFrom || dateTo;

  // Flatten actions object to array
  const actionOptions = actions ? Object.values(actions) : [];
  const entityTypeOptions = entityTypes ? Object.values(entityTypes) : [];

  return (
    <div className="bg-card border rounded-lg p-4 mb-6">
      <div className="flex flex-wrap gap-4 items-end">
        {/* Action filter */}
        <div className="flex-1 min-w-[180px]">
          <label className="block text-sm font-medium mb-1">Action</label>
          <select
            value={action}
            onChange={(e) => setAction(e.target.value)}
            className="w-full px-3 py-2 border rounded-md bg-background text-sm"
          >
            <option value="">All Actions</option>
            {actionOptions.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>
        </div>

        {/* Entity Type filter */}
        <div className="flex-1 min-w-[180px]">
          <label className="block text-sm font-medium mb-1">Entity Type</label>
          <select
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
            className="w-full px-3 py-2 border rounded-md bg-background text-sm"
          >
            <option value="">All Types</option>
            {entityTypeOptions.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        {/* Entity ID search */}
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium mb-1">Entity ID</label>
          <input
            type="text"
            value={entityId}
            onChange={(e) => setEntityId(e.target.value)}
            placeholder="Search by entity ID..."
            className="w-full px-3 py-2 border rounded-md bg-background text-sm"
          />
        </div>

        {/* User ID search */}
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium mb-1">User ID</label>
          <input
            type="text"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="Search by user ID..."
            className="w-full px-3 py-2 border rounded-md bg-background text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4 items-end mt-4">
        {/* Date From */}
        <div className="flex-1 min-w-[150px]">
          <label className="block text-sm font-medium mb-1">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full px-3 py-2 border rounded-md bg-background text-sm"
          />
        </div>

        {/* Date To */}
        <div className="flex-1 min-w-[150px]">
          <label className="block text-sm font-medium mb-1">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full px-3 py-2 border rounded-md bg-background text-sm"
          />
        </div>

        {/* Buttons */}
        <div className="flex gap-2 ml-auto">
          <button
            onClick={handleApply}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm"
          >
            <Search className="h-4 w-4" />
            Apply
          </button>
          {hasFilters && (
            <button
              onClick={handleClear}
              className="flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-accent text-sm"
            >
              <X className="h-4 w-4" />
              Clear
            </button>
          )}
          <button
            onClick={handleExport}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-accent text-sm disabled:opacity-50"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Export CSV
          </button>
        </div>
      </div>
    </div>
  );
}

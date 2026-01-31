'use client';

/**
 * Audit Log Page
 *
 * Displays audit logs with filtering and export capabilities.
 * Requires platform.audit.view permission.
 */

import { useState } from 'react';
import { FileText, Download, User, Filter, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';

export default function AuditLogPage() {
  const [page, setPage] = useState(1);
  const [pageSize] = useState(25);
  const [filters, setFilters] = useState<{
    action?: string;
    entityType?: string;
    userId?: string;
    dateFrom?: string;
    dateTo?: string;
  }>({});
  const [showFilters, setShowFilters] = useState(false);

  // Queries
  const { data: auditLogs, isLoading, refetch } = trpc.audit.list.useQuery({
    page,
    pageSize,
    filters: {
      ...filters,
      dateFrom: filters.dateFrom ? new Date(filters.dateFrom) : undefined,
      dateTo: filters.dateTo ? new Date(filters.dateTo) : undefined,
    },
  });

  const { data: actions } = trpc.audit.getActions.useQuery();
  const { data: entityTypes } = trpc.audit.getEntityTypes.useQuery();

  // Export mutation
  const exportCsv = trpc.audit.exportCsv.useQuery(
    {
      filters: {
        ...filters,
        dateFrom: filters.dateFrom ? new Date(filters.dateFrom) : undefined,
        dateTo: filters.dateTo ? new Date(filters.dateTo) : undefined,
      },
      maxRows: 10000,
    },
    { enabled: false }
  );

  const handleExport = async () => {
    try {
      const result = await exportCsv.refetch();
      if (result.data) {
        const blob = new Blob([result.data.csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = result.data.filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success(`Exported ${result.data.rowCount} records`);
      }
    } catch (error) {
      toast.error('Failed to export audit logs');
    }
  };

  const clearFilters = () => {
    setFilters({});
    setPage(1);
  };

  const totalPages = auditLogs ? Math.ceil(auditLogs.total / pageSize) : 0;

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleString();
  };

  const formatJson = (data: unknown) => {
    if (!data) return '-';
    return JSON.stringify(data, null, 2);
  };

  return (
    <AppShell>
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <FileText className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold">Audit Log</h1>
              <p className="text-muted-foreground">
                View and export activity logs for compliance
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              className="p-2 hover:bg-accent rounded-md"
              title="Refresh"
            >
              <RefreshCw className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-3 py-2 border rounded-md hover:bg-accent ${showFilters ? 'bg-accent' : ''}`}
            >
              <Filter className="h-4 w-4" />
              Filters
            </button>
            <button
              onClick={handleExport}
              disabled={exportCsv.isFetching}
              className="flex items-center gap-2 px-3 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {exportCsv.isFetching ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="bg-card border rounded-lg p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Action</label>
                <select
                  value={filters.action || ''}
                  onChange={(e) => setFilters({ ...filters, action: e.target.value || undefined })}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  <option value="">All actions</option>
                  {actions && Object.values(actions).map((action: string) => (
                    <option key={action} value={action}>
                      {action}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Entity Type</label>
                <select
                  value={filters.entityType || ''}
                  onChange={(e) => setFilters({ ...filters, entityType: e.target.value || undefined })}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  <option value="">All types</option>
                  {entityTypes && Object.values(entityTypes).map((type: string) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">From Date</label>
                <input
                  type="datetime-local"
                  value={filters.dateFrom || ''}
                  onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value || undefined })}
                  className="w-full px-3 py-2 border rounded-md"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">To Date</label>
                <input
                  type="datetime-local"
                  value={filters.dateTo || ''}
                  onChange={(e) => setFilters({ ...filters, dateTo: e.target.value || undefined })}
                  className="w-full px-3 py-2 border rounded-md"
                />
              </div>

              <div className="flex items-end">
                <button
                  onClick={clearFilters}
                  className="w-full px-3 py-2 border rounded-md hover:bg-accent"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Audit Log Table */}
        <div className="bg-card border rounded-lg">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium">Timestamp</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Action</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Entity</th>
                <th className="px-4 py-3 text-left text-sm font-medium">User</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                    Loading...
                  </td>
                </tr>
              ) : auditLogs?.logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                    No audit logs found
                  </td>
                </tr>
              ) : (
                auditLogs?.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 text-sm whitespace-nowrap">
                      {formatDate(log.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div className="font-medium">{log.entityType}</div>
                      {log.entityId && (
                        <div className="text-xs text-muted-foreground font-mono truncate max-w-[150px]">
                          {log.entityId}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {log.userId ? (
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="font-mono text-xs truncate max-w-[100px]">
                            {log.userId}
                          </span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">System</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {(log.before || log.after) && (
                        <details className="cursor-pointer">
                          <summary className="text-primary hover:underline">View changes</summary>
                          <div className="mt-2 p-2 bg-muted rounded text-xs font-mono overflow-auto max-h-40">
                            {log.before && (
                              <div className="mb-2">
                                <span className="text-red-600">- Before:</span>
                                <pre>{formatJson(log.before)}</pre>
                              </div>
                            )}
                            {log.after && (
                              <div>
                                <span className="text-green-600">+ After:</span>
                                <pre>{formatJson(log.after)}</pre>
                              </div>
                            )}
                          </div>
                        </details>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Pagination */}
          {auditLogs && auditLogs.total > 0 && (
            <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/30">
              <div className="text-sm text-muted-foreground">
                Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, auditLogs.total)} of {auditLogs.total} entries
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                  className="p-2 hover:bg-accent rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page >= totalPages}
                  className="p-2 hover:bg-accent rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

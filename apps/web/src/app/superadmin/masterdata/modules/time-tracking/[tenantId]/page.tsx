'use client';

/**
 * Tenant Time Entries Management Page
 *
 * Allows SuperAdmin to view and manage time entries for a specific tenant.
 */

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { trpc } from '@/lib/trpc';
import {
  Clock,
  ChevronLeft,
  Building2,
  Loader2,
  ChevronsLeft,
  ChevronsRight,
  ChevronRight as ChevronRightIcon,
  Calendar,
  Plus,
  Edit,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

interface TimeEntryFormData {
  projectId: string;
  userId: string;
  workItemId: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  description: string;
  isBillable: boolean;
  status?: string;
}

// Helper to calculate duration from start/end times
function calculateDuration(startTime: string, endTime: string): number {
  if (!startTime || !endTime) return 0;
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;
  return Math.max(0, endMinutes - startMinutes);
}

export default function TenantTimeEntriesPage() {
  const params = useParams();
  const tenantId = params.tenantId as string;

  // Pagination and filters
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<
    'draft' | 'submitted' | 'approved' | 'rejected' | 'locked' | ''
  >('');

  // Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<{ id: string } | null>(null);
  const [formData, setFormData] = useState<TimeEntryFormData>({
    projectId: '',
    userId: '',
    workItemId: '',
    date: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '10:00',
    durationMinutes: 60,
    description: '',
    isBillable: true,
  });

  // Get tenant info
  const { data: tenantData } = trpc.superadmin.getTenants.useQuery({ pageSize: 100 });
  const tenant = tenantData?.tenants?.find((t) => t.id === tenantId);

  // Get time entries via masterdata
  const {
    data: entriesData,
    isLoading,
    refetch,
  } = trpc.masterdata.listTenantTimeEntries.useQuery({
    tenantId,
    page,
    pageSize,
    status: statusFilter === '' ? undefined : statusFilter,
  });

  // Get projects for dropdown
  const { data: projectsData } = trpc.masterdata.listTenantProjects.useQuery({
    tenantId,
    pageSize: 100,
  });
  const projects = projectsData?.data || [];

  // Get users for dropdown
  const { data: usersData } = trpc.masterdata.listTenantUsers.useQuery({
    tenantId,
  });
  const users = usersData || [];

  // Get work items for selected project
  const { data: workItemsData } = trpc.masterdata.listProjectWorkItems.useQuery(
    {
      tenantId,
      projectId: formData.projectId,
    },
    { enabled: !!formData.projectId }
  );
  const workItems = workItemsData || [];

  const entries = entriesData?.data || [];
  const totalPages = entriesData?.totalPages || 1;
  const total = entriesData?.total || 0;

  // Calculate duration when start/end times change
  useEffect(() => {
    const duration = calculateDuration(formData.startTime, formData.endTime);
    if (duration !== formData.durationMinutes) {
      setFormData((prev) => ({ ...prev, durationMinutes: duration }));
    }
  }, [formData.startTime, formData.endTime]);

  // Mutations
  const createEntry = trpc.masterdata.createTenantTimeEntry.useMutation({
    onSuccess: () => {
      toast.success('Time entry created successfully');
      closeForm();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateEntry = trpc.masterdata.updateTenantTimeEntry.useMutation({
    onSuccess: () => {
      toast.success('Time entry updated successfully');
      closeForm();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteEntry = trpc.masterdata.deleteTenantTimeEntry.useMutation({
    onSuccess: () => {
      toast.success('Time entry deleted successfully');
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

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

  const openCreateForm = () => {
    setEditingEntry(null);
    setFormData({
      projectId: projects[0]?.id || '',
      userId: users[0]?.id || '',
      workItemId: '',
      date: new Date().toISOString().split('T')[0],
      startTime: '09:00',
      endTime: '10:00',
      durationMinutes: 60,
      description: '',
      isBillable: true,
    });
    setIsFormOpen(true);
  };

  const openEditForm = (entry: {
    id: string;
    projectId: string;
    userId: string;
    workItemId?: string | null;
    date: string;
    durationMinutes: number;
    description?: string | null;
    isBillable: boolean;
    status: string;
  }) => {
    setEditingEntry({ id: entry.id });
    // Calculate start/end times from duration (default start at 9am)
    const hours = Math.floor(entry.durationMinutes / 60);
    const mins = entry.durationMinutes % 60;
    const endHour = 9 + hours;
    const endMin = mins;
    setFormData({
      projectId: entry.projectId,
      userId: entry.userId,
      workItemId: entry.workItemId || '',
      date: entry.date.split('T')[0],
      startTime: '09:00',
      endTime: `${String(endHour).padStart(2, '0')}:${String(endMin).padStart(2, '0')}`,
      durationMinutes: entry.durationMinutes,
      description: entry.description || '',
      isBillable: entry.isBillable,
      status: entry.status,
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingEntry(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingEntry) {
      updateEntry.mutate({
        tenantId,
        timeEntryId: editingEntry.id,
        projectId: formData.projectId,
        workItemId: formData.workItemId || null,
        date: formData.date,
        durationMinutes: formData.durationMinutes,
        description: formData.description || undefined,
        isBillable: formData.isBillable,
        status: formData.status as 'draft' | 'submitted' | 'approved' | 'rejected' | 'locked',
      });
    } else {
      createEntry.mutate({
        tenantId,
        projectId: formData.projectId,
        userId: formData.userId,
        workItemId: formData.workItemId || undefined,
        date: formData.date,
        durationMinutes: formData.durationMinutes,
        description: formData.description || undefined,
        isBillable: formData.isBillable,
      });
    }
  };

  const handleDelete = (timeEntryId: string) => {
    if (confirm('Are you sure you want to delete this time entry?')) {
      deleteEntry.mutate({ tenantId, timeEntryId });
    }
  };

  return (
    <div className="page-padding">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
            <Link href="/superadmin/masterdata" className="hover:text-primary">
              Master Data
            </Link>
            <ChevronLeft className="h-4 w-4 rotate-180" />
            <Link
              href="/superadmin/masterdata/modules/time-tracking"
              className="hover:text-primary"
            >
              Time Tracking
            </Link>
            <ChevronLeft className="h-4 w-4 rotate-180" />
            <span>{tenant?.name || 'Tenant'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <Clock className="h-5 w-5 sm:h-7 sm:w-7" />
            {tenant?.name || 'Tenant'} - Time Entries
            <span className="text-sm font-normal text-muted-foreground ml-2">({total} total)</span>
          </h1>
          {tenant && (
            <p className="text-muted-foreground mt-1 flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              {tenant.slug}
            </p>
          )}
        </div>
        <button
          onClick={openCreateForm}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          New Entry
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(
              e.target.value as '' | 'draft' | 'submitted' | 'approved' | 'rejected' | 'locked'
            );
            setPage(1);
          }}
          className="px-3 py-2 border rounded-md bg-background text-sm"
        >
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="submitted">Submitted</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="locked">Locked</option>
        </select>
        <select
          value={pageSize}
          onChange={(e) => {
            setPageSize(Number(e.target.value));
            setPage(1);
          }}
          className="px-3 py-2 border rounded-md bg-background text-sm"
        >
          {PAGE_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              {size} per page
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-card border rounded-lg mb-4">
        <div className="table-responsive">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium">Date</th>
                <th className="px-4 py-3 text-left text-sm font-medium">User</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Project</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Task</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Duration</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                <th className="px-4 py-3 text-right text-sm font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                  </td>
                </tr>
              ) : !entries.length ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No time entries found</p>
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
                      <span className="text-sm">{entry.user?.name || 'Unknown'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm">{entry.project?.name || '-'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm font-mono text-muted-foreground">
                        {entry.workItem?.title || '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm font-mono">
                        {formatDuration(entry.durationMinutes)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${getStatusColor(entry.status)}`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditForm(entry)}
                          className="p-1.5 hover:bg-accent rounded-md"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(entry.id)}
                          className="p-1.5 hover:bg-destructive/10 text-destructive rounded-md"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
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
            Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total}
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
              <ChevronRightIcon className="h-4 w-4" />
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

      {/* Create/Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background border rounded-lg shadow-lg w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold mb-4">
              {editingEntry ? 'Edit Time Entry' : 'Create New Time Entry'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Project */}
              <div>
                <label className="block text-sm font-medium mb-1">Project *</label>
                <select
                  value={formData.projectId}
                  onChange={(e) =>
                    setFormData({ ...formData, projectId: e.target.value, workItemId: '' })
                  }
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  required
                >
                  <option value="">Select a project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Work Item / Task */}
              <div>
                <label className="block text-sm font-medium mb-1">Task</label>
                <select
                  value={formData.workItemId}
                  onChange={(e) => setFormData({ ...formData, workItemId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  disabled={!formData.projectId}
                >
                  <option value="">No task (general time)</option>
                  {workItems.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.key} - {w.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* User */}
              {!editingEntry && (
                <div>
                  <label className="block text-sm font-medium mb-1">User *</label>
                  <select
                    value={formData.userId}
                    onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                    required
                  >
                    <option value="">Select a user</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Date */}
              <div>
                <label className="block text-sm font-medium mb-1">Date *</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  required
                />
              </div>

              {/* Start/End Time */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Start Time *</label>
                  <input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">End Time *</label>
                  <input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                    required
                  />
                </div>
              </div>

              {/* Calculated Duration Display */}
              <div className="p-3 bg-muted/50 rounded-md">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Duration:</span>
                  <span className="font-mono font-semibold">
                    {formatDuration(formData.durationMinutes)}
                  </span>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  rows={3}
                  placeholder="What did you work on?"
                />
              </div>

              {/* Billable */}
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={formData.isBillable}
                    onChange={(e) => setFormData({ ...formData, isBillable: e.target.checked })}
                    className="rounded"
                  />
                  Billable
                </label>
              </div>

              {/* Status (edit only) */}
              {editingEntry && (
                <div>
                  <label className="block text-sm font-medium mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  >
                    <option value="draft">Draft</option>
                    <option value="submitted">Submitted</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="locked">Locked</option>
                  </select>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-4 py-2 border rounded-md hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createEntry.isPending || updateEntry.isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {(createEntry.isPending || updateEntry.isPending) && (
                    <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                  )}
                  {editingEntry ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

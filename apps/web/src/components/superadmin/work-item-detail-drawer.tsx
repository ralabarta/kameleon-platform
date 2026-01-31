'use client';

/**
 * Work Item Detail Drawer/Dialog Component
 *
 * Shows full details of a work item with tabs for subtasks, comments, time entries, links, etc.
 */

import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import {
  X,
  Loader2,
  User,
  Calendar,
  Clock,
  MessageSquare,
  Paperclip,
  ListChecks,
  Plus,
  Trash2,
  Check,
  Square,
  Link2,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';

interface WorkItemDetailDrawerProps {
  tenantId: string;
  projectId: string;
  workItemId: string;
  onClose: () => void;
}

type TabType =
  | 'details'
  | 'subtasks'
  | 'comments'
  | 'time'
  | 'attachments'
  | 'links'
  | 'financials';

const LINK_TYPES = [
  { value: 'blocks', label: 'Blocks' },
  { value: 'is_blocked', label: 'Is blocked by' },
  { value: 'relates_to', label: 'Relates to' },
  { value: 'duplicates', label: 'Duplicates' },
  { value: 'parent_of', label: 'Parent of' },
  { value: 'child_of', label: 'Child of' },
];

// Financials Tab Content Component
function FinancialsTabContent({
  tenantId,
  projectId,
  workItemId,
}: {
  tenantId: string;
  projectId: string;
  workItemId: string;
}) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    direction: 'expense' as 'expense' | 'revenue',
    bucket: 'actual' as 'budget' | 'plan' | 'committed' | 'actual',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
    vendorName: '',
  });

  const { data: entries, refetch: refetchEntries } =
    trpc.masterdata.listWorkItemFinancials.useQuery(
      { tenantId, workItemId },
      { enabled: !!workItemId }
    );

  const { data: summary, refetch: refetchSummary } =
    trpc.masterdata.getWorkItemFinancialSummary.useQuery(
      { tenantId, workItemId },
      { enabled: !!workItemId }
    );

  const createEntry = trpc.masterdata.createWorkItemFinancial.useMutation({
    onSuccess: () => {
      toast.success('Cost entry added');
      setShowForm(false);
      setForm({ ...form, amount: '', description: '', vendorName: '' });
      refetchEntries();
      refetchSummary();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteEntry = trpc.masterdata.deleteWorkItemFinancial.useMutation({
    onSuccess: () => {
      toast.success('Entry deleted');
      refetchEntries();
      refetchSummary();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.amount) return;
    createEntry.mutate({
      tenantId,
      projectId,
      workItemId,
      direction: form.direction,
      bucket: form.bucket,
      amount: parseFloat(form.amount),
      date: form.date,
      description: form.description || undefined,
      vendorName: form.vendorName || undefined,
    });
  };

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="border rounded-lg p-3 text-center bg-blue-50 dark:bg-blue-900/20">
          <p className="text-xs text-muted-foreground">Budget</p>
          <p className="font-bold text-lg">${summary?.budget?.revenue ?? 0}</p>
        </div>
        <div className="border rounded-lg p-3 text-center bg-red-50 dark:bg-red-900/20">
          <p className="text-xs text-muted-foreground">Expenses</p>
          <p className="font-bold text-lg text-red-600">${summary?.totalExpense ?? 0}</p>
        </div>
        <div className="border rounded-lg p-3 text-center bg-green-50 dark:bg-green-900/20">
          <p className="text-xs text-muted-foreground">Revenue</p>
          <p className="font-bold text-lg text-green-600">${summary?.totalRevenue ?? 0}</p>
        </div>
      </div>

      {/* Add Entry Button/Form */}
      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 text-sm text-primary hover:underline"
        >
          <Plus className="h-4 w-4" /> Add Cost Entry
        </button>
      ) : (
        <form onSubmit={handleSubmit} className="border rounded-lg p-3 space-y-3 bg-muted/20">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Type</label>
              <select
                value={form.direction}
                onChange={(e) =>
                  setForm({ ...form, direction: e.target.value as 'expense' | 'revenue' })
                }
                className="w-full px-2 py-1.5 text-sm border rounded bg-background"
              >
                <option value="expense">💸 Expense</option>
                <option value="revenue">💰 Revenue</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Bucket</label>
              <select
                value={form.bucket}
                onChange={(e) =>
                  setForm({
                    ...form,
                    bucket: e.target.value as 'budget' | 'plan' | 'committed' | 'actual',
                  })
                }
                className="w-full px-2 py-1.5 text-sm border rounded bg-background"
              >
                <option value="actual">Actual</option>
                <option value="committed">Committed</option>
                <option value="plan">Plan</option>
                <option value="budget">Budget</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Amount *</label>
              <input
                type="number"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full px-2 py-1.5 text-sm border rounded bg-background"
                placeholder="0.00"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-2 py-1.5 text-sm border rounded bg-background"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-2 py-1.5 text-sm border rounded bg-background"
              placeholder="e.g., Software license"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 text-sm border rounded hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createEntry.isPending}
              className="px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90 disabled:opacity-50"
            >
              {createEntry.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add Entry'}
            </button>
          </div>
        </form>
      )}

      {/* Entries List */}
      <div className="space-y-2">
        {!entries?.length ? (
          <p className="text-center text-muted-foreground py-4 text-sm">No cost entries yet</p>
        ) : (
          entries.map((entry) => (
            <div
              key={entry.id}
              className="border rounded-md p-3 flex items-center justify-between group"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded ${entry.direction === 'expense' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'}`}
                  >
                    {entry.direction === 'expense' ? '💸' : '💰'} {entry.direction}
                  </span>
                  <span className="text-xs px-1.5 py-0.5 bg-muted rounded">{entry.bucket}</span>
                  <span className="font-semibold">${Number(entry.amount).toFixed(2)}</span>
                </div>
                {entry.description && (
                  <p className="text-sm text-muted-foreground mt-1">{entry.description}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  {new Date(entry.date).toLocaleDateString()}
                </p>
              </div>
              <button
                onClick={() => deleteEntry.mutate({ tenantId, entryId: entry.id })}
                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 text-destructive rounded"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function WorkItemDetailDrawer({
  tenantId,
  projectId,
  workItemId,
  onClose,
}: WorkItemDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<TabType>('details');
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newComment, setNewComment] = useState('');

  // Time Entry form state
  const [showTimeEntryForm, setShowTimeEntryForm] = useState(false);
  const [timeEntryForm, setTimeEntryForm] = useState({
    date: new Date().toISOString().split('T')[0],
    durationMinutes: 60,
    description: '',
    isBillable: true,
    userId: '',
  });

  // Link form state
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [linkSearch, setLinkSearch] = useState('');
  const [linkType, setLinkType] = useState<string>('relates_to');

  // Attachment form state
  const [showAttachmentForm, setShowAttachmentForm] = useState(false);
  const [attachmentForm, setAttachmentForm] = useState({
    fileName: '',
    driveUrl: '',
  });

  // Get work item details
  const {
    data: workItem,
    isLoading,
    refetch,
  } = trpc.masterdata.getWorkItemDetails.useQuery({
    tenantId,
    workItemId,
  });

  // Get subtasks
  const { data: tasks, refetch: refetchTasks } = trpc.masterdata.listWorkItemTasks.useQuery(
    { tenantId, workItemId },
    { enabled: activeTab === 'subtasks' }
  );

  // Get comments
  const { data: comments, refetch: refetchComments } =
    trpc.masterdata.listWorkItemComments.useQuery(
      { tenantId, workItemId },
      { enabled: activeTab === 'comments' }
    );

  // Get time entries
  const { data: timeEntries, refetch: refetchTimeEntries } =
    trpc.masterdata.listWorkItemTimeEntries.useQuery(
      { tenantId, workItemId },
      { enabled: activeTab === 'time' }
    );

  // Get attachments
  const { data: attachments, refetch: refetchAttachments } =
    trpc.masterdata.listWorkItemAttachments.useQuery(
      { tenantId, workItemId },
      { enabled: activeTab === 'attachments' }
    );

  // Get links
  const { data: links, refetch: refetchLinks } = trpc.masterdata.listWorkItemLinks.useQuery(
    { tenantId, workItemId },
    { enabled: activeTab === 'links' }
  );

  // Search work items for linking
  const { data: searchResults } = trpc.masterdata.searchProjectWorkItems.useQuery(
    { tenantId, projectId, search: linkSearch, excludeIds: [workItemId] },
    { enabled: linkSearch.length >= 2 }
  );

  // Get custom fields - disabled temporarily due to TS2589
  // const { data: customFields } = trpc.masterdata.listTenantCustomFields.useQuery(
  //   { tenantId, scope: 'work_item' },
  //   { enabled: activeTab === 'details' }
  // );

  // Note: customValues query disabled temporarily due to TS2589 type depth issue
  // const { data: customValues, refetch: refetchCustomValues } = trpc.masterdata.listWorkItemCustomValues.useQuery(
  //   { tenantId, workItemId },
  //   { enabled: activeTab === 'details' }
  // );

  // Get users
  const { data: usersData } = trpc.masterdata.listTenantUsers.useQuery({ tenantId });
  const users = usersData || [];

  // Get work item types for editing
  const { data: workItemTypes } = trpc.masterdata.listTenantWorkItemTypes.useQuery({ tenantId });

  // Get containers for the project
  const { data: containersData } = trpc.masterdata.listProjectContainers.useQuery(
    { tenantId, projectId },
    { enabled: activeTab === 'details' }
  );
  const containers = containersData || [];

  // Get workflow states for the current work item type
  const { data: workflowStates } = trpc.masterdata.listWorkflowStates.useQuery(
    { tenantId, workflowId: workItem?.type?.workflow?.id || '' },
    { enabled: activeTab === 'details' && !!workItem?.type?.workflow?.id }
  );
  const states = workflowStates || [];

  // Update work item mutation
  const updateWorkItem = trpc.masterdata.updateTenantWorkItem.useMutation({
    onSuccess: () => {
      toast.success('Work item updated');
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  // Mutations
  const createTask = trpc.masterdata.createWorkItemTask.useMutation({
    onSuccess: () => {
      toast.success('Subtask added');
      setNewSubtaskTitle('');
      refetchTasks();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateTask = trpc.masterdata.updateWorkItemTask.useMutation({
    onSuccess: () => refetchTasks(),
    onError: (err) => toast.error(err.message),
  });

  const deleteTask = trpc.masterdata.deleteWorkItemTask.useMutation({
    onSuccess: () => {
      toast.success('Subtask removed');
      refetchTasks();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const createComment = trpc.masterdata.createWorkItemComment.useMutation({
    onSuccess: () => {
      toast.success('Comment added');
      setNewComment('');
      refetchComments();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteComment = trpc.masterdata.deleteWorkItemComment.useMutation({
    onSuccess: () => {
      toast.success('Comment deleted');
      refetchComments();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const createTimeEntry = trpc.masterdata.createWorkItemTimeEntry.useMutation({
    onSuccess: () => {
      toast.success('Time entry logged');
      setShowTimeEntryForm(false);
      setTimeEntryForm({
        date: new Date().toISOString().split('T')[0],
        durationMinutes: 60,
        description: '',
        isBillable: true,
        userId: '',
      });
      refetchTimeEntries();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteTimeEntry = trpc.masterdata.deleteTimeEntry.useMutation({
    onSuccess: () => {
      toast.success('Time entry deleted');
      refetchTimeEntries();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const createLink = trpc.masterdata.createWorkItemLink.useMutation({
    onSuccess: () => {
      toast.success('Link created');
      setShowLinkForm(false);
      setLinkSearch('');
      refetchLinks();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteLink = trpc.masterdata.deleteWorkItemLink.useMutation({
    onSuccess: () => {
      toast.success('Link removed');
      refetchLinks();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteAttachment = trpc.masterdata.deleteWorkItemAttachment.useMutation({
    onSuccess: () => {
      toast.success('Attachment deleted');
      refetchAttachments();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const createAttachment = trpc.masterdata.createWorkItemAttachment.useMutation({
    onSuccess: () => {
      toast.success('Attachment added');
      setShowAttachmentForm(false);
      setAttachmentForm({ fileName: '', driveUrl: '' });
      refetchAttachments();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  // Note: updateCustomValue disabled temporarily due to TS2589 type depth issue
  // const updateCustomValue = trpc.masterdata.updateWorkItemCustomValue.useMutation({
  //   onSuccess: () => { toast.success('Field updated'); },
  //   onError: (err) => toast.error(err.message),
  // });

  // Handlers
  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    createTask.mutate({ tenantId, workItemId, title: newSubtaskTitle });
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !users[0]?.id) return;
    createComment.mutate({ tenantId, workItemId, authorId: users[0].id, content: newComment });
  };

  const handleAddTimeEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!timeEntryForm.userId) return;
    createTimeEntry.mutate({
      tenantId,
      projectId,
      workItemId,
      userId: timeEntryForm.userId,
      date: timeEntryForm.date,
      durationMinutes: timeEntryForm.durationMinutes,
      description: timeEntryForm.description || undefined,
      isBillable: timeEntryForm.isBillable,
    });
  };

  const handleCreateLink = (toItemId: string) => {
    createLink.mutate({
      tenantId,
      fromItemId: workItemId,
      toItemId,
      linkType: linkType as
        | 'blocks'
        | 'is_blocked'
        | 'relates_to'
        | 'duplicates'
        | 'parent_of'
        | 'child_of',
    });
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Note: getCustomFieldValue disabled along with custom fields feature
  // const getCustomFieldValue = (defId: string): unknown => {
  //   const val = customValues?.find((v: { definitionId: string; value: unknown }) => v.definitionId === defId);
  //   return val?.value;
  // };

  if (isLoading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-background p-8 rounded-lg">
          <Loader2 className="h-8 w-8 animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  if (!workItem) return null;

  const allLinks = [...(links?.from || []), ...(links?.to || [])];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={onClose}>
      <div
        className="w-full max-w-3xl bg-background h-full overflow-hidden flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs"
                style={{
                  backgroundColor: workItem.type.color ? `${workItem.type.color}20` : '#88888820',
                  color: workItem.type.color || '#888888',
                }}
              >
                {workItem.type.icon && <span>{workItem.type.icon}</span>}
                {workItem.type.name}
              </span>
              <span className="font-mono text-sm text-primary">{workItem.key}</span>
            </div>
            <h2 className="text-lg font-semibold truncate">{workItem.title}</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded shrink-0">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b px-4 overflow-x-auto">
          <nav className="flex gap-1 -mb-px">
            {[
              { key: 'details', label: 'Details', icon: null },
              {
                key: 'subtasks',
                label: 'Subtasks',
                icon: ListChecks,
                count: workItem.tasks?.length || 0,
              },
              {
                key: 'comments',
                label: 'Comments',
                icon: MessageSquare,
                count: workItem._count.comments,
              },
              { key: 'time', label: 'Time', icon: Clock, count: workItem._count.timeEntries },
              {
                key: 'attachments',
                label: 'Files',
                icon: Paperclip,
                count: workItem._count.attachments,
              },
              { key: 'links', label: 'Links', icon: Link2, count: 0 },
              { key: 'financials', label: '💰 Costs', icon: null, count: 0 },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as TabType)}
                className={`flex items-center gap-1 px-2 py-2 text-xs border-b-2 -mb-px transition-colors whitespace-nowrap ${activeTab === tab.key ? 'border-primary text-primary font-medium' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              >
                {tab.icon && <tab.icon className="h-4 w-4" />}
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="text-xs bg-muted px-1.5 py-0.5 rounded-full">{tab.count}</span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Details Tab */}
          {activeTab === 'details' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* Type - Editable */}
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Type</label>
                  <select
                    value={workItem.type.id}
                    onChange={(e) =>
                      updateWorkItem.mutate({
                        tenantId,
                        workItemId,
                        typeId: e.target.value,
                      })
                    }
                    className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                    disabled={updateWorkItem.isPending}
                  >
                    {workItemTypes?.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.icon} {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Priority - Editable */}
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Priority</label>
                  <select
                    value={workItem.priority}
                    onChange={(e) =>
                      updateWorkItem.mutate({
                        tenantId,
                        workItemId,
                        priority: parseInt(e.target.value),
                      })
                    }
                    className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                    disabled={updateWorkItem.isPending}
                  >
                    <option value="1">🔵 Lowest</option>
                    <option value="2">🟢 Low</option>
                    <option value="3">🟡 Medium</option>
                    <option value="4">🟠 High</option>
                    <option value="5">🔴 Critical</option>
                  </select>
                </div>
                {/* Assignee - Editable */}
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Assignee</label>
                  <select
                    value={workItem.assignee?.id || ''}
                    onChange={(e) =>
                      updateWorkItem.mutate({
                        tenantId,
                        workItemId,
                        assigneeId: e.target.value || null,
                      })
                    }
                    className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                    disabled={updateWorkItem.isPending}
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Reporter - Read-only */}
                <div>
                  <label className="text-xs text-muted-foreground">Reporter</label>
                  <p className="text-sm font-medium flex items-center gap-1 mt-1">
                    {workItem.reporter ? (
                      <>
                        <User className="h-3 w-3" />
                        {workItem.reporter.name}
                      </>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </p>
                </div>
                {/* Container - Editable */}
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Container</label>
                  <select
                    value={workItem.container?.id || ''}
                    onChange={(e) =>
                      updateWorkItem.mutate({
                        tenantId,
                        workItemId,
                        containerId: e.target.value || null,
                      })
                    }
                    className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                    disabled={updateWorkItem.isPending}
                  >
                    <option value="">No container</option>
                    {containers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.containerType === 'sprint'
                          ? '🏃'
                          : c.containerType === 'epic'
                            ? '🎯'
                            : '🎯'}{' '}
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Status (State) - Editable */}
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Status</label>
                  <select
                    value={workItem.state.id}
                    onChange={(e) =>
                      updateWorkItem.mutate({
                        tenantId,
                        workItemId,
                        stateId: e.target.value,
                      })
                    }
                    className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                    disabled={updateWorkItem.isPending}
                  >
                    {states.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.category === 'done' ? '✅' : s.category === 'in_progress' ? '🔄' : '📋'}{' '}
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Due Date - Editable */}
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Due Date</label>
                  <input
                    type="date"
                    value={
                      workItem.dueDate ? new Date(workItem.dueDate).toISOString().split('T')[0] : ''
                    }
                    onChange={(e) =>
                      updateWorkItem.mutate({
                        tenantId,
                        workItemId,
                        dueDate: e.target.value || null,
                      })
                    }
                    className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                    disabled={updateWorkItem.isPending}
                  />
                </div>
                {/* Estimate - Editable */}
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">
                    Estimate (hours)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={
                      workItem.estimateMinutes ? (workItem.estimateMinutes / 60).toFixed(1) : ''
                    }
                    onChange={(e) =>
                      updateWorkItem.mutate({
                        tenantId,
                        workItemId,
                        estimateMinutes: e.target.value
                          ? Math.round(parseFloat(e.target.value) * 60)
                          : null,
                      })
                    }
                    className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                    placeholder="0"
                    disabled={updateWorkItem.isPending}
                  />
                </div>
                {/* Logged Time - Read-only */}
                <div>
                  <label className="text-xs text-muted-foreground">Logged Time</label>
                  <p className="text-sm font-medium mt-1">
                    {formatDuration(workItem.loggedMinutes)}
                  </p>
                </div>
              </div>

              {/* Subtask Progress */}
              {workItem.tasks &&
                workItem.tasks.length > 0 &&
                (() => {
                  const total = workItem.tasks.length;
                  const completed = workItem.tasks.filter(
                    (t: { isDone: boolean }) => t.isDone
                  ).length;
                  const percentage = Math.round((completed / total) * 100);
                  return (
                    <div className="border rounded-md p-3 bg-muted/20">
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs text-muted-foreground flex items-center gap-1">
                          <ListChecks className="h-3 w-3" />
                          Subtask Progress
                        </label>
                        <span className="text-sm font-medium">
                          {completed}/{total} ({percentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all duration-300"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })()}

              {workItem.description && (
                <div>
                  <label className="text-xs text-muted-foreground">Description</label>
                  <div className="mt-1 text-sm bg-muted/30 p-3 rounded-md whitespace-pre-wrap">
                    {workItem.description}
                  </div>
                </div>
              )}

              {/* Custom Fields - disabled temporarily due to TS2589 type error */}
              {/* {customFields && customFields.length > 0 && (
                <div className="border-t pt-4 mt-4">
                  <h3 className="text-sm font-medium mb-3">Custom Fields</h3>
                  <p className="text-sm text-muted-foreground">Custom fields coming soon</p>
                </div>
              )} */}

              <div className="text-xs text-muted-foreground">
                Created: {new Date(workItem.createdAt).toLocaleString()} • Updated:{' '}
                {new Date(workItem.updatedAt).toLocaleString()}
              </div>
            </div>
          )}

          {/* Subtasks Tab */}
          {activeTab === 'subtasks' && (
            <div className="space-y-3">
              <form onSubmit={handleAddSubtask} className="flex gap-2">
                <input
                  type="text"
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  placeholder="Add a subtask..."
                  className="flex-1 px-3 py-2 border rounded-md bg-background text-sm"
                  maxLength={500}
                />
                <button
                  type="submit"
                  disabled={!newSubtaskTitle.trim() || createTask.isPending}
                  className="px-3 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </form>
              <div className="space-y-1">
                {tasks?.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4">No subtasks yet</p>
                ) : (
                  tasks?.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center gap-2 p-2 hover:bg-muted/30 rounded-md group"
                    >
                      <button
                        onClick={() =>
                          updateTask.mutate({ tenantId, taskId: task.id, isDone: !task.isDone })
                        }
                        className="shrink-0"
                      >
                        {task.isDone ? (
                          <Check className="h-5 w-5 text-green-500" />
                        ) : (
                          <Square className="h-5 w-5 text-muted-foreground" />
                        )}
                      </button>
                      <span
                        className={`flex-1 text-sm ${task.isDone ? 'line-through text-muted-foreground' : ''}`}
                      >
                        {task.title}
                      </span>
                      <button
                        onClick={() => deleteTask.mutate({ tenantId, taskId: task.id })}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 text-destructive rounded"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Comments Tab */}
          {activeTab === 'comments' && (
            <div className="space-y-4">
              <form onSubmit={handleAddComment} className="space-y-2">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Write a comment..."
                  className="w-full px-3 py-2 border rounded-md bg-background text-sm resize-none"
                  rows={3}
                />
                <button
                  type="submit"
                  disabled={!newComment.trim() || createComment.isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 text-sm"
                >
                  Add Comment
                </button>
              </form>
              <div className="space-y-3">
                {comments?.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4">No comments yet</p>
                ) : (
                  comments?.map((comment) => (
                    <div key={comment.id} className="border rounded-md p-3 group">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
                            <User className="h-3 w-3" />
                          </div>
                          <span className="text-sm font-medium">{comment.author.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(comment.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <button
                          onClick={() => deleteComment.mutate({ tenantId, commentId: comment.id })}
                          className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 text-destructive rounded"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Time Entries Tab */}
          {activeTab === 'time' && (
            <div className="space-y-4">
              {!showTimeEntryForm ? (
                <button
                  onClick={() => setShowTimeEntryForm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm"
                >
                  <Plus className="h-4 w-4" /> Log Time
                </button>
              ) : (
                <form onSubmit={handleAddTimeEntry} className="border rounded-md p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs mb-1 block">User</label>
                      <select
                        value={timeEntryForm.userId}
                        onChange={(e) =>
                          setTimeEntryForm({ ...timeEntryForm, userId: e.target.value })
                        }
                        className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                        required
                      >
                        <option value="">Select user...</option>
                        {users.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs mb-1 block">Date</label>
                      <input
                        type="date"
                        value={timeEntryForm.date}
                        onChange={(e) =>
                          setTimeEntryForm({ ...timeEntryForm, date: e.target.value })
                        }
                        className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs mb-1 block">Duration (min)</label>
                      <input
                        type="number"
                        value={timeEntryForm.durationMinutes}
                        onChange={(e) =>
                          setTimeEntryForm({
                            ...timeEntryForm,
                            durationMinutes: parseInt(e.target.value) || 0,
                          })
                        }
                        className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                        min={1}
                        required
                      />
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={timeEntryForm.isBillable}
                          onChange={(e) =>
                            setTimeEntryForm({ ...timeEntryForm, isBillable: e.target.checked })
                          }
                        />{' '}
                        Billable
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs mb-1 block">Description</label>
                    <input
                      type="text"
                      value={timeEntryForm.description}
                      onChange={(e) =>
                        setTimeEntryForm({ ...timeEntryForm, description: e.target.value })
                      }
                      className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                      placeholder="Optional"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowTimeEntryForm(false)}
                      className="px-3 py-1.5 border rounded text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={createTimeEntry.isPending}
                      className="px-3 py-1.5 bg-primary text-primary-foreground rounded text-sm disabled:opacity-50"
                    >
                      {createTimeEntry.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        'Save'
                      )}
                    </button>
                  </div>
                </form>
              )}
              <div className="space-y-2">
                {timeEntries?.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4">No time entries logged</p>
                ) : (
                  timeEntries?.map((entry) => (
                    <div key={entry.id} className="border rounded-md p-3 group">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4" />
                          <span className="text-sm font-medium">{entry.user.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">
                            {formatDuration(entry.durationMinutes)}
                          </span>
                          <button
                            onClick={() => deleteTimeEntry.mutate({ tenantId, entryId: entry.id })}
                            className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 text-destructive rounded"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {new Date(entry.date).toLocaleDateString()}
                        {entry.isBillable && (
                          <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded dark:bg-green-900/30 dark:text-green-400">
                            Billable
                          </span>
                        )}
                      </div>
                      {entry.description && <p className="text-sm mt-2">{entry.description}</p>}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Attachments Tab */}
          {activeTab === 'attachments' && (
            <div className="space-y-4">
              {/* Add Google Drive Link Form */}
              {!showAttachmentForm ? (
                <button
                  onClick={() => setShowAttachmentForm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm"
                >
                  <Plus className="h-4 w-4" /> Add Google Drive Link
                </button>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!attachmentForm.fileName || !attachmentForm.driveUrl) return;
                    createAttachment.mutate({
                      tenantId,
                      workItemId,
                      uploaderId: users[0]?.id || '',
                      fileName: attachmentForm.fileName,
                      fileSize: 0,
                      mimeType: 'application/link',
                      storageKey: attachmentForm.driveUrl,
                    });
                  }}
                  className="border rounded-md p-4 space-y-3"
                >
                  <div>
                    <label className="text-xs mb-1 block">File Name</label>
                    <input
                      type="text"
                      value={attachmentForm.fileName}
                      onChange={(e) =>
                        setAttachmentForm({ ...attachmentForm, fileName: e.target.value })
                      }
                      className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                      placeholder="e.g., Design Mockup.pdf"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs mb-1 block">Google Drive URL</label>
                    <input
                      type="url"
                      value={attachmentForm.driveUrl}
                      onChange={(e) =>
                        setAttachmentForm({ ...attachmentForm, driveUrl: e.target.value })
                      }
                      className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                      placeholder="https://drive.google.com/..."
                      required
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAttachmentForm(false);
                        setAttachmentForm({ fileName: '', driveUrl: '' });
                      }}
                      className="px-3 py-1.5 border rounded text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={createAttachment.isPending}
                      className="px-3 py-1.5 bg-primary text-primary-foreground rounded text-sm disabled:opacity-50"
                    >
                      {createAttachment.isPending ? 'Adding...' : 'Add'}
                    </button>
                  </div>
                </form>
              )}
              {/* Attachment List */}
              <div className="space-y-2">
                {attachments?.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4">No attachments</p>
                ) : (
                  attachments?.map((file) => (
                    <div
                      key={file.id}
                      className="border rounded-md p-3 flex items-center gap-3 group"
                    >
                      <Paperclip className="h-5 w-5 text-muted-foreground shrink-0" />
                      <div className="min-w-0 flex-1">
                        {file.storageKey.startsWith('http') ? (
                          <a
                            href={file.storageKey}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium truncate text-primary hover:underline block"
                          >
                            {file.fileName}
                          </a>
                        ) : (
                          <p className="text-sm font-medium truncate">{file.fileName}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {file.fileSize > 0 ? formatFileSize(file.fileSize) + ' • ' : ''}Uploaded
                          by {file.uploader.name}
                        </p>
                      </div>
                      <button
                        onClick={() => deleteAttachment.mutate({ tenantId, attachmentId: file.id })}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 text-destructive rounded"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Links Tab */}
          {activeTab === 'links' && (
            <div className="space-y-4">
              {!showLinkForm ? (
                <button
                  onClick={() => setShowLinkForm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm"
                >
                  <Plus className="h-4 w-4" /> Add Link
                </button>
              ) : (
                <div className="border rounded-md p-4 space-y-3">
                  <div>
                    <label className="text-xs mb-1 block">Link Type</label>
                    <select
                      value={linkType}
                      onChange={(e) => setLinkType(e.target.value)}
                      className="w-full px-2 py-1.5 border rounded text-sm bg-background"
                    >
                      {LINK_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs mb-1 block">Search Work Item</label>
                    <div className="relative">
                      <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <input
                        type="text"
                        value={linkSearch}
                        onChange={(e) => setLinkSearch(e.target.value)}
                        placeholder="Search by key or title..."
                        className="w-full pl-8 pr-3 py-1.5 border rounded text-sm bg-background"
                      />
                    </div>
                    {searchResults && searchResults.length > 0 && (
                      <div className="border rounded mt-1 max-h-40 overflow-y-auto">
                        {searchResults.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => handleCreateLink(item.id)}
                            disabled={createLink.isPending}
                            className="w-full text-left px-3 py-2 hover:bg-muted text-sm border-b last:border-b-0"
                          >
                            <span className="font-mono text-primary">{item.key}</span> -{' '}
                            {item.title.slice(0, 50)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLinkForm(false);
                      setLinkSearch('');
                    }}
                    className="px-3 py-1.5 border rounded text-sm"
                  >
                    Cancel
                  </button>
                </div>
              )}
              <div className="space-y-2">
                {allLinks.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4">No links</p>
                ) : (
                  allLinks.map((link) => (
                    <div
                      key={link.id}
                      className="border rounded-md p-3 flex items-center gap-3 group"
                    >
                      <Link2 className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="flex-1">
                        <span className="text-xs bg-muted px-1.5 py-0.5 rounded mr-2">
                          {LINK_TYPES.find((t) => t.value === link.linkType)?.label ||
                            link.linkType}
                        </span>
                        <span className="font-mono text-sm text-primary">{link.workItem.key}</span>
                        <span className="text-sm ml-2">{link.workItem.title.slice(0, 40)}</span>
                      </div>
                      <button
                        onClick={() => deleteLink.mutate({ tenantId, linkId: link.id })}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 text-destructive rounded"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Financials Tab */}
          {activeTab === 'financials' && (
            <FinancialsTabContent
              tenantId={tenantId}
              projectId={projectId}
              workItemId={workItemId}
            />
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

/**
 * Tenant Project Detail Management Page
 *
 * Allows SuperAdmin to view and manage work items, containers, and members for a specific project.
 */

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { trpc } from '@/lib/trpc';
import {
  FolderKanban,
  ChevronLeft,
  Building2,
  Loader2,
  ChevronsLeft,
  ChevronsRight,
  ChevronRight as ChevronRightIcon,
  Trash2,
  ListTodo,
  Layers,
  Search,
  Calendar,
  User,
  Plus,
  Edit,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import WorkItemDetailDrawer from '@/components/superadmin/work-item-detail-drawer';

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const CONTAINER_TYPES = [
  { value: 'sprint', label: 'Sprint' },
  { value: 'epic', label: 'Epic' },
  { value: 'phase', label: 'Phase' },
  { value: 'stage', label: 'Stage' },
  { value: 'milestone', label: 'Milestone' },
  { value: 'board_column', label: 'Board Column' },
  { value: 'custom', label: 'Custom' },
];

type TabType = 'workitems' | 'containers' | 'members' | 'financials';

// Project Financials Tab Component
function ProjectFinancialsTab({ tenantId, projectId }: { tenantId: string; projectId: string }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    direction: 'expense' as 'expense' | 'revenue',
    bucket: 'actual' as 'budget' | 'plan' | 'committed' | 'actual',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
    vendorName: '',
  });

  const { data: entries, refetch: refetchEntries } = trpc.masterdata.listProjectFinancials.useQuery(
    { tenantId, projectId },
    { enabled: !!projectId }
  );

  const { data: summary, refetch: refetchSummary } =
    trpc.masterdata.getProjectFinancialSummary.useQuery(
      { tenantId, projectId },
      { enabled: !!projectId }
    );

  const createEntry = trpc.masterdata.createProjectFinancial.useMutation({
    onSuccess: () => {
      toast.success('Financial entry added');
      setShowForm(false);
      setForm({ ...form, amount: '', description: '', vendorName: '' });
      refetchEntries();
      refetchSummary();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteEntry = trpc.masterdata.deleteProjectFinancial.useMutation({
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
      direction: form.direction,
      bucket: form.bucket,
      amount: parseFloat(form.amount),
      date: form.date,
      description: form.description || undefined,
      vendorName: form.vendorName || undefined,
    });
  };

  const fmt = (val: number | undefined) => `$${(val ?? 0).toLocaleString()}`;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="border rounded-lg p-4 bg-blue-50 dark:bg-blue-900/20">
          <p className="text-sm text-muted-foreground">Budget</p>
          <p className="text-2xl font-bold">{fmt(summary?.totalBudget)}</p>
          <p className="text-xs text-muted-foreground">Revenue - Expenses</p>
        </div>
        <div className="border rounded-lg p-4 bg-green-50 dark:bg-green-900/20">
          <p className="text-sm text-muted-foreground">Revenue (Actual)</p>
          <p className="text-2xl font-bold text-green-600">{fmt(summary?.totalRevenue)}</p>
        </div>
        <div className="border rounded-lg p-4 bg-red-50 dark:bg-red-900/20">
          <p className="text-sm text-muted-foreground">Expenses (Actual)</p>
          <p className="text-2xl font-bold text-red-600">{fmt(summary?.totalExpense)}</p>
        </div>
        <div className="border rounded-lg p-4 bg-purple-50 dark:bg-purple-900/20">
          <p className="text-sm text-muted-foreground">Profit</p>
          <p className="text-2xl font-bold text-purple-600">{fmt(summary?.netProfit)}</p>
        </div>
      </div>

      {/* Buckets Breakdown */}
      <div className="border rounded-lg p-4">
        <h3 className="font-medium mb-4">Financial Buckets</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left p-3">Bucket</th>
                <th className="text-right p-3">Revenue</th>
                <th className="text-right p-3">Expense</th>
                <th className="text-right p-3">Net</th>
              </tr>
            </thead>
            <tbody>
              <tr
                className="border-t hover:bg-muted/30 cursor-pointer transition-colors"
                onClick={() => {
                  setForm({ ...form, bucket: 'budget' });
                  setShowForm(true);
                }}
                title="Click to add Budget entry"
              >
                <td className="p-3">📊 Budget</td>
                <td className="text-right p-3 text-green-600">{fmt(summary?.budget?.revenue)}</td>
                <td className="text-right p-3 text-red-600">{fmt(summary?.budget?.expense)}</td>
                <td className="text-right p-3 font-medium">
                  {fmt((summary?.budget?.revenue ?? 0) - (summary?.budget?.expense ?? 0))}
                </td>
              </tr>
              <tr
                className="border-t hover:bg-muted/30 cursor-pointer transition-colors"
                onClick={() => {
                  setForm({ ...form, bucket: 'plan' });
                  setShowForm(true);
                }}
                title="Click to add Plan entry"
              >
                <td className="p-3">📋 Plan</td>
                <td className="text-right p-3 text-green-600">{fmt(summary?.plan?.revenue)}</td>
                <td className="text-right p-3 text-red-600">{fmt(summary?.plan?.expense)}</td>
                <td className="text-right p-3 font-medium">
                  {fmt((summary?.plan?.revenue ?? 0) - (summary?.plan?.expense ?? 0))}
                </td>
              </tr>
              <tr
                className="border-t hover:bg-muted/30 cursor-pointer transition-colors"
                onClick={() => {
                  setForm({ ...form, bucket: 'committed' });
                  setShowForm(true);
                }}
                title="Click to add Committed entry"
              >
                <td className="p-3">🔒 Committed</td>
                <td className="text-right p-3 text-green-600">
                  {fmt(summary?.committed?.revenue)}
                </td>
                <td className="text-right p-3 text-red-600">{fmt(summary?.committed?.expense)}</td>
                <td className="text-right p-3 font-medium">
                  {fmt((summary?.committed?.revenue ?? 0) - (summary?.committed?.expense ?? 0))}
                </td>
              </tr>
              <tr
                className="border-t bg-muted/30 hover:bg-muted/50 cursor-pointer transition-colors"
                onClick={() => {
                  setForm({ ...form, bucket: 'actual' });
                  setShowForm(true);
                }}
                title="Click to add Actual entry"
              >
                <td className="p-3 font-medium">💰 Actual</td>
                <td className="text-right p-3 text-green-600 font-medium">
                  {fmt(summary?.actual?.revenue)}
                </td>
                <td className="text-right p-3 text-red-600 font-medium">
                  {fmt(summary?.actual?.expense)}
                </td>
                <td className="text-right p-3 font-bold">
                  {fmt((summary?.actual?.revenue ?? 0) - (summary?.actual?.expense ?? 0))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Entry Section */}
      <div className="border rounded-lg p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium">Financial Entries</h3>
          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" /> Add Entry
            </button>
          )}
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="border rounded-lg p-4 mb-4 space-y-4 bg-muted/20"
          >
            <div className="grid grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Type</label>
                <select
                  value={form.direction}
                  onChange={(e) =>
                    setForm({ ...form, direction: e.target.value as 'expense' | 'revenue' })
                  }
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  <option value="expense">💸 Expense</option>
                  <option value="revenue">💰 Revenue</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Bucket</label>
                <select
                  value={form.bucket}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      bucket: e.target.value as 'budget' | 'plan' | 'committed' | 'actual',
                    })
                  }
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  <option value="budget">📊 Budget</option>
                  <option value="plan">📋 Plan</option>
                  <option value="committed">🔒 Committed</option>
                  <option value="actual">💰 Actual</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Amount *</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  placeholder="0.00"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  placeholder="e.g., Software license, Consultant fee"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Vendor</label>
                <input
                  type="text"
                  value={form.vendorName}
                  onChange={(e) => setForm({ ...form, vendorName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  placeholder="e.g., Amazon, Consulting Co."
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border rounded-md hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createEntry.isPending}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
              >
                {createEntry.isPending && <Loader2 className="h-4 w-4 animate-spin inline mr-2" />}
                Add Entry
              </button>
            </div>
          </form>
        )}

        {/* Entries List */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left p-3">Date</th>
                <th className="text-left p-3">Type</th>
                <th className="text-left p-3">Bucket</th>
                <th className="text-left p-3">Description</th>
                <th className="text-right p-3">Amount</th>
                <th className="text-right p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!entries?.length ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    No financial entries yet. Click &ldquo;Add Entry&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.id} className="border-t hover:bg-muted/30">
                    <td className="p-3">{new Date(entry.date).toLocaleDateString()}</td>
                    <td className="p-3">
                      <span
                        className={`text-xs px-2 py-1 rounded ${entry.direction === 'expense' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'}`}
                      >
                        {entry.direction === 'expense' ? '💸 Expense' : '💰 Revenue'}
                      </span>
                    </td>
                    <td className="p-3 capitalize">{entry.bucket}</td>
                    <td className="p-3">{entry.description || '-'}</td>
                    <td className="p-3 text-right font-medium">
                      ${Number(entry.amount).toLocaleString()}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => deleteEntry.mutate({ tenantId, entryId: entry.id })}
                        className="p-1.5 hover:bg-destructive/10 text-destructive rounded-md"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function TenantProjectDetailPage() {
  const params = useParams();
  const tenantId = params.tenantId as string;
  const projectId = params.projectId as string;

  // Tab state
  const [activeTab, setActiveTab] = useState<TabType>('workitems');

  // Work Items state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [showWorkItemModal, setShowWorkItemModal] = useState(false);
  const [editingWorkItem, setEditingWorkItem] = useState<string | null>(null);
  const [selectedWorkItemId, setSelectedWorkItemId] = useState<string | null>(null);

  // Container state
  const [showContainerModal, setShowContainerModal] = useState(false);
  const [editingContainer, setEditingContainer] = useState<string | null>(null);
  const [containerForm, setContainerForm] = useState({
    containerType: 'sprint' as string,
    name: '',
    description: '',
    startPlan: '',
    endPlan: '',
  });

  // Work Item form state
  const [workItemForm, setWorkItemForm] = useState({
    typeId: '',
    title: '',
    description: '',
    priority: 2,
    assigneeId: '',
    containerId: '',
    estimateMinutes: '',
    dueDate: '',
  });

  // Member state
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');

  // Get tenant info
  const { data: tenantData } = trpc.superadmin.getTenants.useQuery({ pageSize: 100 });
  const tenant = tenantData?.tenants?.find((t) => t.id === tenantId);

  // Get project info
  const { data: projectsData } = trpc.masterdata.listTenantProjects.useQuery({
    tenantId,
    pageSize: 100,
  });
  const project = projectsData?.data?.find((p) => p.id === projectId);

  // Get work items
  const {
    data: workItemsData,
    isLoading: isLoadingWorkItems,
    refetch: refetchWorkItems,
  } = trpc.masterdata.listTenantWorkItems.useQuery(
    { tenantId, projectId, page, pageSize, search: search || undefined },
    { enabled: activeTab === 'workitems' }
  );

  // Get containers
  const {
    data: containersData,
    isLoading: isLoadingContainers,
    refetch: refetchContainers,
  } = trpc.masterdata.listProjectContainers.useQuery(
    { tenantId, projectId },
    { enabled: activeTab === 'containers' || activeTab === 'workitems' }
  );

  // Get members
  const {
    data: membersData,
    isLoading: isLoadingMembers,
    refetch: refetchMembers,
  } = trpc.masterdata.listProjectMembers.useQuery(
    { tenantId, projectId },
    { enabled: activeTab === 'members' }
  );

  // Get work item types and users for forms
  const { data: workItemTypes } = trpc.masterdata.listTenantWorkItemTypes.useQuery({ tenantId });
  const { data: usersData } = trpc.masterdata.listTenantUsers.useQuery({ tenantId });
  const users = usersData || [];

  // Mutations
  const createWorkItem = trpc.masterdata.createTenantWorkItem.useMutation({
    onSuccess: () => {
      toast.success('Work item created');
      setShowWorkItemModal(false);
      resetWorkItemForm();
      refetchWorkItems();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateWorkItem = trpc.masterdata.updateTenantWorkItem.useMutation({
    onSuccess: () => {
      toast.success('Work item updated');
      setShowWorkItemModal(false);
      setEditingWorkItem(null);
      resetWorkItemForm();
      refetchWorkItems();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteWorkItem = trpc.masterdata.deleteTenantWorkItem.useMutation({
    onSuccess: () => {
      toast.success('Work item deleted');
      refetchWorkItems();
    },
    onError: (err) => toast.error(err.message),
  });

  const createContainer = trpc.masterdata.createTenantContainer.useMutation({
    onSuccess: () => {
      toast.success('Container created');
      setShowContainerModal(false);
      resetContainerForm();
      refetchContainers();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateContainer = trpc.masterdata.updateTenantContainer.useMutation({
    onSuccess: () => {
      toast.success('Container updated');
      setShowContainerModal(false);
      setEditingContainer(null);
      resetContainerForm();
      refetchContainers();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteContainer = trpc.masterdata.deleteTenantContainer.useMutation({
    onSuccess: () => {
      toast.success('Container deleted');
      refetchContainers();
    },
    onError: (err) => toast.error(err.message),
  });

  const addMember = trpc.masterdata.addProjectMember.useMutation({
    onSuccess: () => {
      toast.success('Member added');
      setShowAddMemberModal(false);
      setSelectedUserId('');
      refetchMembers();
    },
    onError: (err) => toast.error(err.message),
  });

  const removeMember = trpc.masterdata.removeProjectMember.useMutation({
    onSuccess: () => {
      toast.success('Member removed');
      refetchMembers();
    },
    onError: (err) => toast.error(err.message),
  });

  // Data
  const workItems = workItemsData?.data || [];
  const totalPages = workItemsData?.totalPages || 1;
  const total = workItemsData?.total || 0;
  const containers = containersData || [];
  const members = membersData || [];

  // Helpers
  const resetWorkItemForm = () => {
    setWorkItemForm({
      typeId: workItemTypes?.[0]?.id || '',
      title: '',
      description: '',
      priority: 2,
      assigneeId: '',
      containerId: '',
      estimateMinutes: '',
      dueDate: '',
    });
  };

  const resetContainerForm = () => {
    setContainerForm({
      containerType: 'sprint',
      name: '',
      description: '',
      startPlan: '',
      endPlan: '',
    });
  };

  const openCreateWorkItem = () => {
    resetWorkItemForm();
    setWorkItemForm((prev) => ({ ...prev, typeId: workItemTypes?.[0]?.id || '' }));
    setEditingWorkItem(null);
    setShowWorkItemModal(true);
  };

  const openEditWorkItem = (item: (typeof workItems)[0]) => {
    setEditingWorkItem(item.id);
    setWorkItemForm({
      typeId: item.type.id,
      title: item.title,
      description: item.description || '',
      priority: item.priority,
      assigneeId: item.assignee?.id || '',
      containerId: item.container?.id || '',
      estimateMinutes: item.estimateMinutes?.toString() || '',
      dueDate: item.dueDate ? item.dueDate.toString().split('T')[0] : '',
    });
    setShowWorkItemModal(true);
  };

  const handleWorkItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingWorkItem) {
      updateWorkItem.mutate({
        tenantId,
        workItemId: editingWorkItem,
        title: workItemForm.title,
        description: workItemForm.description || null,
        priority: workItemForm.priority,
        assigneeId: workItemForm.assigneeId || null,
        containerId: workItemForm.containerId || null,
        estimateMinutes: workItemForm.estimateMinutes
          ? parseInt(workItemForm.estimateMinutes)
          : null,
        dueDate: workItemForm.dueDate || null,
      });
    } else {
      createWorkItem.mutate({
        tenantId,
        projectId,
        typeId: workItemForm.typeId,
        title: workItemForm.title,
        description: workItemForm.description || undefined,
        priority: workItemForm.priority,
        assigneeId: workItemForm.assigneeId || undefined,
        containerId: workItemForm.containerId || undefined,
        estimateMinutes: workItemForm.estimateMinutes
          ? parseInt(workItemForm.estimateMinutes)
          : undefined,
        dueDate: workItemForm.dueDate || undefined,
      });
    }
  };

  const openCreateContainer = () => {
    resetContainerForm();
    setEditingContainer(null);
    setShowContainerModal(true);
  };

  const openEditContainer = (container: (typeof containers)[0]) => {
    setEditingContainer(container.id);
    setContainerForm({
      containerType: container.containerType,
      name: container.name,
      description: container.description || '',
      startPlan: container.startPlan
        ? new Date(container.startPlan).toISOString().split('T')[0]
        : '',
      endPlan: container.endPlan ? new Date(container.endPlan).toISOString().split('T')[0] : '',
    });
    setShowContainerModal(true);
  };

  const handleContainerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingContainer) {
      updateContainer.mutate({
        tenantId,
        containerId: editingContainer,
        name: containerForm.name,
        description: containerForm.description || null,
        startPlan: containerForm.startPlan || null,
        endPlan: containerForm.endPlan || null,
      });
    } else {
      createContainer.mutate({
        tenantId,
        projectId,
        containerType: containerForm.containerType as
          | 'sprint'
          | 'epic'
          | 'phase'
          | 'stage'
          | 'board_column'
          | 'milestone'
          | 'custom',
        name: containerForm.name,
        description: containerForm.description || undefined,
        startPlan: containerForm.startPlan || undefined,
        endPlan: containerForm.endPlan || undefined,
      });
    }
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    addMember.mutate({ tenantId, projectId, userId: selectedUserId });
  };

  const getPriorityLabel = (priority: number) => {
    const labels: Record<number, { label: string; color: string }> = {
      1: { label: 'Highest', color: 'text-red-600' },
      2: { label: 'High', color: 'text-orange-500' },
      3: { label: 'Medium', color: 'text-yellow-500' },
      4: { label: 'Low', color: 'text-blue-500' },
      5: { label: 'Lowest', color: 'text-gray-400' },
    };
    return labels[priority] || labels[3];
  };

  return (
    <div className="page-padding">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
          <Link href="/superadmin/masterdata" className="hover:text-primary">
            Master Data
          </Link>
          <ChevronLeft className="h-4 w-4 rotate-180" />
          <Link
            href="/superadmin/masterdata/modules/project-management"
            className="hover:text-primary"
          >
            Projects
          </Link>
          <ChevronLeft className="h-4 w-4 rotate-180" />
          <Link
            href={`/superadmin/masterdata/modules/project-management/${tenantId}`}
            className="hover:text-primary"
          >
            {tenant?.name || 'Tenant'}
          </Link>
          <ChevronLeft className="h-4 w-4 rotate-180" />
          <span>{project?.name || 'Project'}</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
          <FolderKanban className="h-5 w-5 sm:h-7 sm:w-7" />
          {project?.name || 'Project'} - Details
        </h1>
        {project && (
          <p className="text-muted-foreground mt-1 flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            {tenant?.name} • {project.codePrefix}
          </p>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b mb-6">
        <nav className="flex gap-4">
          <button
            onClick={() => {
              setActiveTab('workitems');
              setPage(1);
            }}
            className={`flex items-center gap-2 px-4 py-2 border-b-2 -mb-px transition-colors ${
              activeTab === 'workitems'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <ListTodo className="h-4 w-4" />
            Work Items
            <span className="text-xs bg-muted px-2 py-0.5 rounded-full">{total}</span>
          </button>
          <button
            onClick={() => setActiveTab('containers')}
            className={`flex items-center gap-2 px-4 py-2 border-b-2 -mb-px transition-colors ${
              activeTab === 'containers'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Layers className="h-4 w-4" />
            Containers
            <span className="text-xs bg-muted px-2 py-0.5 rounded-full">{containers.length}</span>
          </button>
          <button
            onClick={() => setActiveTab('members')}
            className={`flex items-center gap-2 px-4 py-2 border-b-2 -mb-px transition-colors ${
              activeTab === 'members'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Users className="h-4 w-4" />
            Members
            <span className="text-xs bg-muted px-2 py-0.5 rounded-full">{members.length}</span>
          </button>
          <button
            onClick={() => setActiveTab('financials')}
            className={`flex items-center gap-2 px-4 py-2 border-b-2 -mb-px transition-colors ${
              activeTab === 'financials'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            💰 Financials
          </button>
        </nav>
      </div>

      {/* Work Items Tab */}
      {activeTab === 'workitems' && (
        <>
          <div className="flex flex-wrap items-center gap-4 mb-6">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search work items..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-10 pr-4 py-2 border rounded-md bg-background text-sm"
              />
            </div>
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
            <button
              onClick={openCreateWorkItem}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" /> New Work Item
            </button>
          </div>

          <div className="bg-card border rounded-lg mb-4">
            <div className="table-responsive">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium">Key</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Title</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Type</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">State</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Priority</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Assignee</th>
                    <th className="px-4 py-3 text-right text-sm font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {isLoadingWorkItems ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                      </td>
                    </tr>
                  ) : !workItems.length ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                        <ListTodo className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No work items found</p>
                      </td>
                    </tr>
                  ) : (
                    workItems.map((item) => {
                      const priority = getPriorityLabel(item.priority);
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-muted/30 cursor-pointer"
                          onClick={() => setSelectedWorkItemId(item.id)}
                        >
                          <td className="px-4 py-3">
                            <span className="font-mono text-sm text-primary">{item.key}</span>
                          </td>
                          <td className="px-4 py-3 max-w-[300px] truncate">{item.title}</td>
                          <td className="px-4 py-3">
                            <span
                              className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs"
                              style={{
                                backgroundColor: item.type.color
                                  ? `${item.type.color}20`
                                  : '#88888820',
                                color: item.type.color || '#888888',
                              }}
                            >
                              {item.type.icon && <span>{item.type.icon}</span>}
                              {item.type.name}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-sm">{item.state.name}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-sm ${priority.color}`}>{priority.label}</span>
                          </td>
                          <td className="px-4 py-3">
                            {item.assignee ? (
                              <span className="flex items-center gap-1 text-sm">
                                <User className="h-3 w-3" />
                                {item.assignee.name}
                              </span>
                            ) : (
                              <span className="text-muted-foreground text-sm">Unassigned</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => openEditWorkItem(item)}
                                className="p-1.5 hover:bg-accent rounded-md"
                                title="Edit"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => {
                                  if (confirm('Delete this work item?'))
                                    deleteWorkItem.mutate({ tenantId, workItemId: item.id });
                                }}
                                className="p-1.5 hover:bg-destructive/10 text-destructive rounded-md"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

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
        </>
      )}

      {/* Containers Tab */}
      {activeTab === 'containers' && (
        <>
          <div className="flex justify-end mb-4">
            <button
              onClick={openCreateContainer}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" /> New Container
            </button>
          </div>
          <div className="bg-card border rounded-lg">
            <div className="table-responsive">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium">Name</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Type</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Start Date</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">End Date</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                    <th className="px-4 py-3 text-right text-sm font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {isLoadingContainers ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                      </td>
                    </tr>
                  ) : !containers.length ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                        <Layers className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No containers found</p>
                      </td>
                    </tr>
                  ) : (
                    containers.map((container) => (
                      <tr key={container.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3 font-medium">{container.name}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-muted rounded text-xs">
                            {CONTAINER_TYPES.find((t) => t.value === container.containerType)
                              ?.label || container.containerType}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {container.startPlan ? (
                            <span className="flex items-center gap-1 text-sm">
                              <Calendar className="h-3 w-3 text-muted-foreground" />
                              {new Date(container.startPlan).toLocaleDateString()}
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {container.endPlan ? (
                            <span className="flex items-center gap-1 text-sm">
                              <Calendar className="h-3 w-3 text-muted-foreground" />
                              {new Date(container.endPlan).toLocaleDateString()}
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {container.isClosed ? (
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded dark:bg-gray-800 dark:text-gray-400">
                              Closed
                            </span>
                          ) : (
                            <span className="text-xs bg-green-100 text-green-600 px-2 py-1 rounded dark:bg-green-900/30 dark:text-green-400">
                              Open
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEditContainer(container)}
                              className="p-1.5 hover:bg-accent rounded-md"
                              title="Edit"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm('Delete this container?'))
                                  deleteContainer.mutate({ tenantId, containerId: container.id });
                              }}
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
        </>
      )}

      {/* Members Tab */}
      {activeTab === 'members' && (
        <>
          <div className="flex justify-end mb-4">
            <button
              onClick={() => setShowAddMemberModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" /> Add Member
            </button>
          </div>
          <div className="bg-card border rounded-lg">
            <div className="table-responsive">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium">User</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Email</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Role</th>
                    <th className="px-4 py-3 text-right text-sm font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {isLoadingMembers ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                      </td>
                    </tr>
                  ) : !members.length ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                        <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No members found</p>
                      </td>
                    </tr>
                  ) : (
                    members.map((member) => (
                      <tr key={member.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                              <User className="h-4 w-4" />
                            </div>
                            <span className="font-medium">{member.user.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {member.user.email}
                        </td>
                        <td className="px-4 py-3">
                          {member.role ? (
                            <span className="text-xs bg-muted px-2 py-1 rounded">
                              {member.role.name}
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-sm">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => {
                              if (confirm('Remove this member?'))
                                removeMember.mutate({ tenantId, projectId, memberId: member.id });
                            }}
                            className="p-1.5 hover:bg-destructive/10 text-destructive rounded-md"
                            title="Remove"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Work Item Modal */}
      {showWorkItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background border rounded-lg shadow-lg w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                {editingWorkItem ? 'Edit Work Item' : 'Create Work Item'}
              </h2>
              <button
                onClick={() => setShowWorkItemModal(false)}
                className="p-1 hover:bg-muted rounded"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleWorkItemSubmit} className="space-y-4">
              {!editingWorkItem && (
                <div>
                  <label className="block text-sm font-medium mb-1">Type *</label>
                  <select
                    value={workItemForm.typeId}
                    onChange={(e) => setWorkItemForm({ ...workItemForm, typeId: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                    required
                  >
                    <option value="">Select type</option>
                    {workItemTypes?.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">Title *</label>
                <input
                  type="text"
                  value={workItemForm.title}
                  onChange={(e) => setWorkItemForm({ ...workItemForm, title: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  required
                  maxLength={500}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  value={workItemForm.description}
                  onChange={(e) =>
                    setWorkItemForm({ ...workItemForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Priority</label>
                  <select
                    value={workItemForm.priority}
                    onChange={(e) =>
                      setWorkItemForm({ ...workItemForm, priority: parseInt(e.target.value) })
                    }
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  >
                    <option value={1}>Highest</option>
                    <option value={2}>High</option>
                    <option value={3}>Medium</option>
                    <option value={4}>Low</option>
                    <option value={5}>Lowest</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Assignee</label>
                  <select
                    value={workItemForm.assigneeId}
                    onChange={(e) =>
                      setWorkItemForm({ ...workItemForm, assigneeId: e.target.value })
                    }
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Container</label>
                  <select
                    value={workItemForm.containerId}
                    onChange={(e) =>
                      setWorkItemForm({ ...workItemForm, containerId: e.target.value })
                    }
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  >
                    <option value="">None</option>
                    {containers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Estimate (min)</label>
                  <input
                    type="number"
                    value={workItemForm.estimateMinutes}
                    onChange={(e) =>
                      setWorkItemForm({ ...workItemForm, estimateMinutes: e.target.value })
                    }
                    className="w-full px-3 py-2 border rounded-md bg-background"
                    min={0}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Due Date</label>
                <input
                  type="date"
                  value={workItemForm.dueDate}
                  onChange={(e) => setWorkItemForm({ ...workItemForm, dueDate: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowWorkItemModal(false)}
                  className="px-4 py-2 border rounded-md hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createWorkItem.isPending || updateWorkItem.isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {(createWorkItem.isPending || updateWorkItem.isPending) && (
                    <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                  )}
                  {editingWorkItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Container Modal */}
      {showContainerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background border rounded-lg shadow-lg w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                {editingContainer ? 'Edit Container' : 'Create Container'}
              </h2>
              <button
                onClick={() => setShowContainerModal(false)}
                className="p-1 hover:bg-muted rounded"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleContainerSubmit} className="space-y-4">
              {!editingContainer && (
                <div>
                  <label className="block text-sm font-medium mb-1">Type *</label>
                  <select
                    value={containerForm.containerType}
                    onChange={(e) =>
                      setContainerForm({ ...containerForm, containerType: e.target.value })
                    }
                    className="w-full px-3 py-2 border rounded-md bg-background"
                    required
                  >
                    {CONTAINER_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">Name *</label>
                <input
                  type="text"
                  value={containerForm.name}
                  onChange={(e) => setContainerForm({ ...containerForm, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  required
                  maxLength={255}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  value={containerForm.description}
                  onChange={(e) =>
                    setContainerForm({ ...containerForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  rows={2}
                  maxLength={1000}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Start Date</label>
                  <input
                    type="date"
                    value={containerForm.startPlan}
                    onChange={(e) =>
                      setContainerForm({ ...containerForm, startPlan: e.target.value })
                    }
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">End Date</label>
                  <input
                    type="date"
                    value={containerForm.endPlan}
                    onChange={(e) =>
                      setContainerForm({ ...containerForm, endPlan: e.target.value })
                    }
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowContainerModal(false)}
                  className="px-4 py-2 border rounded-md hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createContainer.isPending || updateContainer.isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {(createContainer.isPending || updateContainer.isPending) && (
                    <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                  )}
                  {editingContainer ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showAddMemberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background border rounded-lg shadow-lg w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Add Project Member</h2>
              <button
                onClick={() => setShowAddMemberModal(false)}
                className="p-1 hover:bg-muted rounded"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddMember} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Select User *</label>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  required
                >
                  <option value="">Select a user</option>
                  {users
                    .filter((u) => !members.some((m) => m.user.id === u.id))
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddMemberModal(false)}
                  className="px-4 py-2 border rounded-md hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addMember.isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {addMember.isPending && <Loader2 className="h-4 w-4 animate-spin inline mr-2" />}
                  Add Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Financials Tab */}
      {activeTab === 'financials' && (
        <ProjectFinancialsTab tenantId={tenantId} projectId={projectId} />
      )}

      {/* Work Item Detail Drawer */}
      {selectedWorkItemId && (
        <WorkItemDetailDrawer
          tenantId={tenantId}
          projectId={projectId}
          workItemId={selectedWorkItemId}
          onClose={() => setSelectedWorkItemId(null)}
        />
      )}
    </div>
  );
}

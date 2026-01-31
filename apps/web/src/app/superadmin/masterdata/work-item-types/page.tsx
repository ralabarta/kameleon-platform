'use client';

import { useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc';
import {
  Layers,
  ChevronLeft,
  Plus,
  Edit,
  Trash2,
  Loader2,
  Shield,
  Workflow,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

interface WorkItemTypeFormData {
  name: string;
  icon: string;
  color: string;
  workflowId: string;
  isSystem: boolean;
}

const ICON_OPTIONS = [
  { value: '', label: 'Default' },
  { value: 'bug', label: 'Bug' },
  { value: 'feature', label: 'Feature' },
  { value: 'task', label: 'Task' },
  { value: 'story', label: 'Story' },
  { value: 'epic', label: 'Epic' },
  { value: 'improvement', label: 'Improvement' },
  { value: 'subtask', label: 'Subtask' },
];

const COLOR_OPTIONS = [
  { value: '', label: 'Default', bg: 'bg-gray-400' },
  { value: 'blue', label: 'Blue', bg: 'bg-blue-500' },
  { value: 'green', label: 'Green', bg: 'bg-green-500' },
  { value: 'yellow', label: 'Yellow', bg: 'bg-yellow-500' },
  { value: 'orange', label: 'Orange', bg: 'bg-orange-500' },
  { value: 'red', label: 'Red', bg: 'bg-red-500' },
  { value: 'purple', label: 'Purple', bg: 'bg-purple-500' },
  { value: 'pink', label: 'Pink', bg: 'bg-pink-500' },
  { value: 'cyan', label: 'Cyan', bg: 'bg-cyan-500' },
];

export default function WorkItemTypesPage() {
  const t = useTranslations('superadmin');
  const utils = trpc.useUtils();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingType, setEditingType] = useState<string | null>(null);
  const [formData, setFormData] = useState<WorkItemTypeFormData>({
    name: '',
    icon: '',
    color: '',
    workflowId: '',
    isSystem: false,
  });

  const { data: types, isLoading } = trpc.masterdata.listGlobalWorkItemTypes.useQuery({});
  const { data: workflows } = trpc.masterdata.listGlobalWorkflows.useQuery({});

  const createType = trpc.masterdata.createGlobalWorkItemType.useMutation({
    onSuccess: () => {
      toast.success('Work item type created');
      utils.masterdata.listGlobalWorkItemTypes.invalidate();
      closeForm();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateType = trpc.masterdata.updateGlobalWorkItemType.useMutation({
    onSuccess: () => {
      toast.success('Work item type updated');
      utils.masterdata.listGlobalWorkItemTypes.invalidate();
      closeForm();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteType = trpc.masterdata.deleteGlobalWorkItemType.useMutation({
    onSuccess: () => {
      toast.success('Work item type deleted');
      utils.masterdata.listGlobalWorkItemTypes.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const openCreateForm = () => {
    setEditingType(null);
    setFormData({
      name: '',
      icon: '',
      color: '',
      workflowId: '',
      isSystem: false,
    });
    setIsFormOpen(true);
  };

  const openEditForm = (type: {
    id: string;
    name: string;
    icon: string | null;
    color: string | null;
    workflowId: string | null;
    isSystem: boolean;
  }) => {
    setEditingType(type.id);
    setFormData({
      name: type.name,
      icon: type.icon || '',
      color: type.color || '',
      workflowId: type.workflowId || '',
      isSystem: type.isSystem,
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingType(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingType) {
      updateType.mutate({
        typeId: editingType,
        name: formData.name,
        icon: formData.icon || null,
        color: formData.color || null,
        workflowId: formData.workflowId || null,
      });
    } else {
      createType.mutate({
        name: formData.name,
        icon: formData.icon || undefined,
        color: formData.color || undefined,
        workflowId: formData.workflowId || undefined,
        isSystem: formData.isSystem,
      });
    }
  };

  const handleDelete = (id: string, name: string, isSystem: boolean, workItemCount: number) => {
    if (isSystem) {
      toast.error('Cannot delete system work item types');
      return;
    }
    if (workItemCount > 0) {
      toast.error(`Cannot delete: ${workItemCount} work items use this type`);
      return;
    }
    if (confirm(`Delete work item type "${name}"? This cannot be undone.`)) {
      deleteType.mutate({ typeId: id });
    }
  };

  const getColorClass = (color: string | null) => {
    if (!color) return 'bg-gray-400';
    return COLOR_OPTIONS.find((c) => c.value === color)?.bg || 'bg-gray-400';
  };

  return (
    <div className="page-padding">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
            <Link href="/superadmin/masterdata" className="hover:text-primary">
              {t('nav.masterData')}
            </Link>
            <ChevronLeft className="h-4 w-4 rotate-180" />
            <span>{t('masterdata.workItemTypes.title', { fallback: 'Work Item Types' })}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <Layers className="h-5 w-5 sm:h-7 sm:w-7" />
            {t('masterdata.workItemTypes.title', { fallback: 'Work Item Types' })}
            <span className="text-sm font-normal text-muted-foreground ml-2">
              ({types?.length || 0} total)
            </span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('masterdata.workItemTypes.description', {
              fallback: 'Manage global work item types like Task, Bug, Story, Epic',
            })}
          </p>
        </div>
        <button
          onClick={openCreateForm}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          New Type
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : !types?.length ? (
        <div className="bg-card border rounded-xl p-12 text-center">
          <Layers className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No work item types yet</h3>
          <p className="text-muted-foreground mb-4">
            Create your first work item type to categorize work items.
          </p>
          <button
            onClick={openCreateForm}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            Create Work Item Type
          </button>
        </div>
      ) : (
        <div className="bg-card border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted/50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">
                  Name
                </th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">
                  Color
                </th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">
                  Icon
                </th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">
                  Workflow
                </th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">
                  Usage
                </th>
                <th className="text-right px-4 py-3 text-sm font-medium text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {types.map((type) => (
                <tr key={type.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{type.name}</span>
                      {type.isSystem && (
                        <span className="px-1.5 py-0.5 text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded flex items-center gap-1">
                          <Shield className="h-3 w-3" />
                          System
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-4 h-4 rounded ${getColorClass(type.color)}`} />
                      <span className="text-sm text-muted-foreground capitalize">
                        {type.color || 'Default'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm text-muted-foreground capitalize">
                      {type.icon || '-'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {type.workflow ? (
                      <div className="flex items-center gap-1.5 text-sm">
                        <Workflow className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{type.workflow.name}</span>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-sm text-muted-foreground">
                      {type._count.workItems} work items
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openEditForm(type)}
                        className="p-2 hover:bg-accent rounded-md"
                        title="Edit"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() =>
                          handleDelete(type.id, type.name, type.isSystem, type._count.workItems)
                        }
                        disabled={type.isSystem || type._count.workItems > 0}
                        className="p-2 hover:bg-destructive/10 text-destructive rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                        title={
                          type.isSystem
                            ? 'Cannot delete system type'
                            : type._count.workItems > 0
                              ? 'Has work items'
                              : 'Delete'
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 bg-muted/50 border rounded-lg p-4 flex gap-3">
        <AlertCircle className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
        <div className="text-sm text-muted-foreground">
          <p className="font-medium text-foreground mb-1">About Workflow Assignment</p>
          <p>
            Each work item type can be associated with a workflow. When a work item is created with
            this type, it will use the assigned workflow to determine its available states and
            transitions. If no workflow is assigned, the system default workflow will be used.
          </p>
        </div>
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background border rounded-lg shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-semibold mb-4">
              {editingType ? 'Edit Work Item Type' : 'Create New Work Item Type'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  required
                  placeholder="e.g., Bug, Task, Story"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Icon</label>
                <select
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Color</label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, color: opt.value })}
                      className={`w-8 h-8 rounded-full ${opt.bg} border-2 ${
                        formData.color === opt.value
                          ? 'border-foreground ring-2 ring-offset-2 ring-primary'
                          : 'border-transparent'
                      }`}
                      title={opt.label}
                    />
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Workflow</label>
                <select
                  value={formData.workflowId}
                  onChange={(e) => setFormData({ ...formData, workflowId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  <option value="">None (use default)</option>
                  {workflows?.map((wf) => (
                    <option key={wf.id} value={wf.id}>
                      {wf.name}
                      {wf.isSystem ? ' (System)' : ''}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground mt-1">
                  Assign a workflow to define available states for this work item type.
                </p>
              </div>
              {!editingType && (
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.isSystem}
                    onChange={(e) => setFormData({ ...formData, isSystem: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm">System type (cannot be deleted)</span>
                </label>
              )}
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
                  disabled={createType.isPending || updateType.isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {(createType.isPending || updateType.isPending) && (
                    <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                  )}
                  {editingType ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc';
import {
  Workflow,
  ChevronLeft,
  Plus,
  Edit,
  Trash2,
  Loader2,
  GripVertical,
  RefreshCw,
  Shield,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

interface WorkflowFormData {
  name: string;
  description: string;
  isSystem: boolean;
}

interface StateFormData {
  name: string;
  category: 'open' | 'in_progress' | 'done' | 'cancelled';
  isInitial: boolean;
  isTerminal: boolean;
  color: string;
}

const CATEGORY_OPTIONS = [
  { value: 'open', label: 'Open', color: 'bg-blue-500' },
  { value: 'in_progress', label: 'In Progress', color: 'bg-yellow-500' },
  { value: 'done', label: 'Done', color: 'bg-green-500' },
  { value: 'cancelled', label: 'Cancelled', color: 'bg-gray-500' },
] as const;

const COLOR_OPTIONS = [
  { value: '', label: 'Default' },
  { value: 'blue', label: 'Blue' },
  { value: 'green', label: 'Green' },
  { value: 'yellow', label: 'Yellow' },
  { value: 'orange', label: 'Orange' },
  { value: 'red', label: 'Red' },
  { value: 'purple', label: 'Purple' },
  { value: 'gray', label: 'Gray' },
];

export default function WorkflowsPage() {
  const t = useTranslations('superadmin');
  const utils = trpc.useUtils();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState<string | null>(null);
  const [formData, setFormData] = useState<WorkflowFormData>({
    name: '',
    description: '',
    isSystem: false,
  });

  const [expandedWorkflow, setExpandedWorkflow] = useState<string | null>(null);
  const [isStateFormOpen, setIsStateFormOpen] = useState(false);
  const [editingState, setEditingState] = useState<{ workflowId: string; stateId: string } | null>(
    null
  );
  const [stateFormData, setStateFormData] = useState<StateFormData>({
    name: '',
    category: 'open',
    isInitial: false,
    isTerminal: false,
    color: '',
  });

  const { data: workflows, isLoading } = trpc.masterdata.listGlobalWorkflows.useQuery({});

  const createWorkflow = trpc.masterdata.createGlobalWorkflow.useMutation({
    onSuccess: () => {
      toast.success('Workflow created');
      utils.masterdata.listGlobalWorkflows.invalidate();
      closeForm();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateWorkflow = trpc.masterdata.updateGlobalWorkflow.useMutation({
    onSuccess: () => {
      toast.success('Workflow updated');
      utils.masterdata.listGlobalWorkflows.invalidate();
      closeForm();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteWorkflow = trpc.masterdata.deleteGlobalWorkflow.useMutation({
    onSuccess: () => {
      toast.success('Workflow deleted');
      utils.masterdata.listGlobalWorkflows.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const addState = trpc.masterdata.addGlobalWorkflowState.useMutation({
    onSuccess: () => {
      toast.success('State added');
      utils.masterdata.listGlobalWorkflows.invalidate();
      closeStateForm();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateState = trpc.masterdata.updateGlobalWorkflowState.useMutation({
    onSuccess: () => {
      toast.success('State updated');
      utils.masterdata.listGlobalWorkflows.invalidate();
      closeStateForm();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteState = trpc.masterdata.deleteGlobalWorkflowState.useMutation({
    onSuccess: () => {
      toast.success('State deleted');
      utils.masterdata.listGlobalWorkflows.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const generateTransitions = trpc.masterdata.generateAllGlobalTransitions.useMutation({
    onSuccess: () => {
      toast.success('Transitions regenerated');
      utils.masterdata.listGlobalWorkflows.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const openCreateForm = () => {
    setEditingWorkflow(null);
    setFormData({ name: '', description: '', isSystem: false });
    setIsFormOpen(true);
  };

  const openEditForm = (workflow: {
    id: string;
    name: string;
    description: string | null;
    isSystem: boolean;
  }) => {
    setEditingWorkflow(workflow.id);
    setFormData({
      name: workflow.name,
      description: workflow.description || '',
      isSystem: workflow.isSystem,
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingWorkflow(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingWorkflow) {
      updateWorkflow.mutate({
        workflowId: editingWorkflow,
        name: formData.name,
        description: formData.description || null,
      });
    } else {
      createWorkflow.mutate({
        name: formData.name,
        description: formData.description || undefined,
        isSystem: formData.isSystem,
      });
    }
  };

  const handleDelete = (id: string, isSystem: boolean) => {
    if (isSystem) {
      toast.error('Cannot delete system workflows');
      return;
    }
    if (confirm('Delete this workflow? This cannot be undone.')) {
      deleteWorkflow.mutate({ workflowId: id });
    }
  };

  const openStateCreateForm = (workflowId: string) => {
    setEditingState(null);
    setStateFormData({
      name: '',
      category: 'open',
      isInitial: false,
      isTerminal: false,
      color: '',
    });
    setIsStateFormOpen(true);
    setExpandedWorkflow(workflowId);
  };

  const openStateEditForm = (
    workflowId: string,
    state: {
      id: string;
      name: string;
      category: string;
      isInitial: boolean;
      isTerminal: boolean;
      color: string | null;
    }
  ) => {
    setEditingState({ workflowId, stateId: state.id });
    setStateFormData({
      name: state.name,
      category: state.category as StateFormData['category'],
      isInitial: state.isInitial,
      isTerminal: state.isTerminal,
      color: state.color || '',
    });
    setIsStateFormOpen(true);
  };

  const closeStateForm = () => {
    setIsStateFormOpen(false);
    setEditingState(null);
  };

  const handleStateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingState) {
      updateState.mutate({
        stateId: editingState.stateId,
        name: stateFormData.name,
        category: stateFormData.category,
        isInitial: stateFormData.isInitial,
        isTerminal: stateFormData.isTerminal,
        color: stateFormData.color || null,
      });
    } else if (expandedWorkflow) {
      addState.mutate({
        workflowId: expandedWorkflow,
        name: stateFormData.name,
        category: stateFormData.category,
        isInitial: stateFormData.isInitial,
        isTerminal: stateFormData.isTerminal,
        color: stateFormData.color || undefined,
      });
    }
  };

  const handleStateDelete = (stateId: string) => {
    if (confirm('Delete this state? Work items using it must be moved first.')) {
      deleteState.mutate({ stateId });
    }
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
            <span>{t('masterdata.workflows.title', { fallback: 'Workflows' })}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <Workflow className="h-5 w-5 sm:h-7 sm:w-7" />
            {t('masterdata.workflows.title', { fallback: 'Workflows' })}
            <span className="text-sm font-normal text-muted-foreground ml-2">
              ({workflows?.length || 0} total)
            </span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('masterdata.workflows.description', {
              fallback: 'Manage global workflow definitions with states and transitions',
            })}
          </p>
        </div>
        <button
          onClick={openCreateForm}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          New Workflow
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : !workflows?.length ? (
        <div className="bg-card border rounded-xl p-12 text-center">
          <Workflow className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No workflows yet</h3>
          <p className="text-muted-foreground mb-4">
            Create your first workflow to define work item states.
          </p>
          <button
            onClick={openCreateForm}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            Create Workflow
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {workflows.map((workflow) => (
            <div key={workflow.id} className="bg-card border rounded-xl overflow-hidden">
              <div className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                    <Workflow className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{workflow.name}</h3>
                      {workflow.isSystem && (
                        <span className="px-1.5 py-0.5 text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded flex items-center gap-1">
                          <Shield className="h-3 w-3" />
                          System
                        </span>
                      )}
                    </div>
                    {workflow.description && (
                      <p className="text-sm text-muted-foreground">{workflow.description}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      {workflow.states.length} states · {workflow.transitions.length} transitions ·{' '}
                      {workflow._count.workItemTypes} work item types
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => generateTransitions.mutate({ workflowId: workflow.id })}
                    disabled={generateTransitions.isPending}
                    className="p-2 hover:bg-accent rounded-md"
                    title="Regenerate all transitions"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${generateTransitions.isPending ? 'animate-spin' : ''}`}
                    />
                  </button>
                  <button
                    onClick={() =>
                      setExpandedWorkflow(expandedWorkflow === workflow.id ? null : workflow.id)
                    }
                    className="p-2 hover:bg-accent rounded-md"
                  >
                    {expandedWorkflow === workflow.id ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    onClick={() => openEditForm(workflow)}
                    className="p-2 hover:bg-accent rounded-md"
                    title="Edit"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(workflow.id, workflow.isSystem)}
                    disabled={workflow.isSystem}
                    className="p-2 hover:bg-destructive/10 text-destructive rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                    title={workflow.isSystem ? 'Cannot delete system workflow' : 'Delete'}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {expandedWorkflow === workflow.id && (
                <div className="border-t bg-muted/30 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-sm">States</h4>
                    <button
                      onClick={() => openStateCreateForm(workflow.id)}
                      className="flex items-center gap-1 text-sm text-primary hover:underline"
                    >
                      <Plus className="h-4 w-4" />
                      Add State
                    </button>
                  </div>
                  {workflow.states.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No states defined yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {workflow.states.map((state, idx) => (
                        <div
                          key={state.id}
                          className="flex items-center justify-between bg-background border rounded-lg px-3 py-2"
                        >
                          <div className="flex items-center gap-3">
                            <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                            <span className="text-sm text-muted-foreground w-6">{idx + 1}</span>
                            <div
                              className={`w-3 h-3 rounded-full ${
                                CATEGORY_OPTIONS.find((c) => c.value === state.category)?.color ||
                                'bg-gray-400'
                              }`}
                            />
                            <span className="font-medium">{state.name}</span>
                            <span className="text-xs text-muted-foreground capitalize">
                              {state.category.replace('_', ' ')}
                            </span>
                            {state.isInitial && (
                              <span className="text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 px-1.5 py-0.5 rounded">
                                Initial
                              </span>
                            )}
                            {state.isTerminal && (
                              <span className="text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 px-1.5 py-0.5 rounded">
                                Terminal
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => openStateEditForm(workflow.id, state)}
                              className="p-1.5 hover:bg-accent rounded"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleStateDelete(state.id)}
                              className="p-1.5 hover:bg-destructive/10 text-destructive rounded"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background border rounded-lg shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-semibold mb-4">
              {editingWorkflow ? 'Edit Workflow' : 'Create New Workflow'}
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
                  placeholder="e.g., Agile Workflow"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  rows={3}
                  placeholder="Optional description"
                />
              </div>
              {!editingWorkflow && (
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.isSystem}
                    onChange={(e) => setFormData({ ...formData, isSystem: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm">System workflow (cannot be deleted)</span>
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
                  disabled={createWorkflow.isPending || updateWorkflow.isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {(createWorkflow.isPending || updateWorkflow.isPending) && (
                    <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                  )}
                  {editingWorkflow ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isStateFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background border rounded-lg shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-semibold mb-4">
              {editingState ? 'Edit State' : 'Add New State'}
            </h2>
            <form onSubmit={handleStateSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name *</label>
                <input
                  type="text"
                  value={stateFormData.name}
                  onChange={(e) => setStateFormData({ ...stateFormData, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  required
                  placeholder="e.g., In Progress"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Category *</label>
                <select
                  value={stateFormData.category}
                  onChange={(e) =>
                    setStateFormData({
                      ...stateFormData,
                      category: e.target.value as StateFormData['category'],
                    })
                  }
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Color</label>
                <select
                  value={stateFormData.color}
                  onChange={(e) => setStateFormData({ ...stateFormData, color: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  {COLOR_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-6">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={stateFormData.isInitial}
                    onChange={(e) =>
                      setStateFormData({ ...stateFormData, isInitial: e.target.checked })
                    }
                    className="rounded"
                  />
                  <span className="text-sm">Initial state</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={stateFormData.isTerminal}
                    onChange={(e) =>
                      setStateFormData({ ...stateFormData, isTerminal: e.target.checked })
                    }
                    className="rounded"
                  />
                  <span className="text-sm">Terminal state</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={closeStateForm}
                  className="px-4 py-2 border rounded-md hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addState.isPending || updateState.isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {(addState.isPending || updateState.isPending) && (
                    <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                  )}
                  {editingState ? 'Update' : 'Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

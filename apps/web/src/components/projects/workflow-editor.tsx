'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Loader2,
  Plus,
  Trash2,
  RefreshCw,
  GripVertical,
  ArrowRight,
  Settings2,
  Edit2,
} from 'lucide-react';

interface WorkflowEditorProps {
  workflowId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type StateCategory = 'open' | 'in_progress' | 'done' | 'cancelled';

const CATEGORY_COLORS: Record<StateCategory, string> = {
  open: '#3b82f6',
  in_progress: '#f59e0b',
  done: '#22c55e',
  cancelled: '#ef4444',
};

export function WorkflowEditor({ workflowId, open, onOpenChange }: WorkflowEditorProps) {
  const t = useTranslations('projects');
  const utils = trpc.useUtils();

  const [isAddingState, setIsAddingState] = useState(false);
  const [newStateName, setNewStateName] = useState('');
  const [newStateCategory, setNewStateCategory] = useState<StateCategory>('open');
  const [newStateColor, setNewStateColor] = useState('#6b7280');
  const [editingState, setEditingState] = useState<{
    id: string;
    name: string;
    category: StateCategory;
    color: string;
  } | null>(null);
  const [draggedStateId, setDraggedStateId] = useState<string | null>(null);
  const [dragOverStateId, setDragOverStateId] = useState<string | null>(null);

  const { data: workflow, isLoading } = trpc.workflows.getById.useQuery(
    { id: workflowId },
    { enabled: open && !!workflowId }
  );

  const addStateMutation = trpc.workflows.addState.useMutation({
    onSuccess: () => {
      toast.success(t('workflow.stateAdded'));
      utils.workflows.getById.invalidate({ id: workflowId });
      setNewStateName('');
      setNewStateCategory('open');
      setIsAddingState(false);
    },
    onError: (error) => {
      toast.error(t('workflow.stateError'), { description: error.message });
    },
  });

  const deleteStateMutation = trpc.workflows.deleteState.useMutation({
    onSuccess: () => {
      toast.success(t('workflow.stateDeleted'));
      utils.workflows.getById.invalidate({ id: workflowId });
    },
    onError: (error) => {
      toast.error(t('workflow.stateError'), { description: error.message });
    },
  });

  const updateStateMutation = trpc.workflows.updateState.useMutation({
    onSuccess: () => {
      toast.success(t('workflow.stateUpdated'));
      utils.workflows.getById.invalidate({ id: workflowId });
      setEditingState(null);
    },
    onError: (error) => {
      toast.error(t('workflow.stateError'), { description: error.message });
    },
  });

  const generateTransitionsMutation = trpc.workflows.generateAllTransitions.useMutation({
    onSuccess: () => {
      toast.success(t('workflow.syncSuccess'));
      utils.workflows.getById.invalidate({ id: workflowId });
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteTransitionMutation = trpc.workflows.deleteTransition.useMutation({
    onSuccess: () => {
      utils.workflows.getById.invalidate({ id: workflowId });
    },
  });

  const reorderStatesMutation = trpc.workflows.reorderStates.useMutation({
    onSuccess: () => {
      utils.workflows.getById.invalidate({ id: workflowId });
    },
    onError: (error) => {
      toast.error(t('workflow.stateError'), { description: error.message });
    },
  });

  const handleAddState = () => {
    if (!newStateName.trim()) return;
    addStateMutation.mutate({
      workflowId,
      name: newStateName.trim(),
      category: newStateCategory,
      color: newStateColor,
    });
  };

  const handleDeleteState = (stateId: string) => {
    if (confirm(t('workflow.deleteStateConfirm'))) {
      deleteStateMutation.mutate({ stateId });
    }
  };

  const handleGenerateTransitions = () => {
    generateTransitionsMutation.mutate({ workflowId });
  };

  const handleDragStart = (e: React.DragEvent, stateId: string) => {
    e.dataTransfer.setData('text/plain', stateId);
    setDraggedStateId(stateId);
  };

  const handleDragOver = (e: React.DragEvent, stateId: string) => {
    e.preventDefault();
    if (stateId !== draggedStateId) {
      setDragOverStateId(stateId);
    }
  };

  const handleDragEnd = () => {
    setDraggedStateId(null);
    setDragOverStateId(null);
  };

  const handleDrop = (e: React.DragEvent, targetStateId: string) => {
    e.preventDefault();
    const sourceStateId = e.dataTransfer.getData('text/plain');

    if (sourceStateId && sourceStateId !== targetStateId) {
      const sourceIndex = states.findIndex((s) => s.id === sourceStateId);
      const targetIndex = states.findIndex((s) => s.id === targetStateId);

      if (sourceIndex !== -1 && targetIndex !== -1) {
        const newOrder = [...states];
        const [removed] = newOrder.splice(sourceIndex, 1);
        newOrder.splice(targetIndex, 0, removed);

        reorderStatesMutation.mutate({
          workflowId,
          stateIds: newOrder.map((s) => s.id),
        });
      }
    }
    handleDragEnd();
  };

  const states = workflow?.states || [];
  const transitions = workflow?.transitions || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            {t('workflow.title')}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">{t('workflow.description')}</p>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium">{t('workflow.states')}</h3>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGenerateTransitions}
                    disabled={generateTransitionsMutation.isPending || states.length < 2}
                  >
                    {generateTransitionsMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <RefreshCw className="h-4 w-4 mr-2" />
                    )}
                    {t('workflow.generateTransitions')}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setIsAddingState(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    {t('workflow.addState')}
                  </Button>
                </div>
              </div>

              {states.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">{t('workflow.noStates')}</p>
              ) : (
                <div className="space-y-2">
                  {states.map((state) => (
                    <div
                      key={state.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, state.id)}
                      onDragOver={(e) => handleDragOver(e, state.id)}
                      onDragEnd={handleDragEnd}
                      onDrop={(e) => handleDrop(e, state.id)}
                      className={cn(
                        'flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-all',
                        draggedStateId === state.id && 'opacity-50',
                        dragOverStateId === state.id && 'ring-2 ring-primary ring-offset-2'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{
                            backgroundColor:
                              state.color || CATEGORY_COLORS[state.category as StateCategory],
                          }}
                        />
                        <span className="font-medium">{state.name}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                          {state.category}
                        </span>
                        {state.isInitial && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                            Initial
                          </span>
                        )}
                        {state.isTerminal && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                            Terminal
                          </span>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground"
                          onClick={() =>
                            setEditingState({
                              id: state.id,
                              name: state.name,
                              category: state.category as StateCategory,
                              color:
                                state.color || CATEGORY_COLORS[state.category as StateCategory],
                            })
                          }
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDeleteState(state.id)}
                          disabled={deleteStateMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="font-medium mb-3">
                {t('workflow.transitions')} ({transitions.length})
              </h3>
              {transitions.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">{t('workflow.noTransitions')}</p>
              ) : (
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                  {transitions.map((tr) => (
                    <div
                      key={tr.id}
                      className="flex items-center justify-between p-2 rounded border bg-card text-sm"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="truncate">{tr.fromState?.name}</span>
                        <ArrowRight className="h-3 w-3 flex-shrink-0 text-muted-foreground" />
                        <span className="truncate">{tr.toState?.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 flex-shrink-0"
                        onClick={() => deleteTransitionMutation.mutate({ transitionId: tr.id })}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <Dialog open={isAddingState} onOpenChange={setIsAddingState}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>{t('workflow.addState')}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>{t('workflow.stateName')}</Label>
                <Input
                  value={newStateName}
                  onChange={(e) => setNewStateName(e.target.value)}
                  placeholder="e.g., Backlog, In Review"
                />
              </div>
              <div className="space-y-2">
                <Label>{t('workflow.stateCategory')}</Label>
                <Select
                  value={newStateCategory}
                  onValueChange={(v) => setNewStateCategory(v as StateCategory)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">{t('board.categoryOpen')}</SelectItem>
                    <SelectItem value="in_progress">{t('board.categoryInProgress')}</SelectItem>
                    <SelectItem value="done">{t('board.categoryDone')}</SelectItem>
                    <SelectItem value="cancelled">{t('board.categoryCancelled')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex gap-2 flex-wrap">
                  {[
                    '#6b7280',
                    '#3b82f6',
                    '#f59e0b',
                    '#22c55e',
                    '#ef4444',
                    '#8b5cf6',
                    '#ec4899',
                    '#06b6d4',
                  ].map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`w-8 h-8 rounded-full border-2 ${
                        newStateColor === color ? 'border-primary' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => setNewStateColor(color)}
                    />
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddingState(false)}>
                {t('form.cancel')}
              </Button>
              <Button onClick={handleAddState} disabled={addStateMutation.isPending}>
                {addStateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                {t('form.create')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!editingState} onOpenChange={(open) => !open && setEditingState(null)}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>{t('workflow.editState')}</DialogTitle>
            </DialogHeader>
            {editingState && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>{t('workflow.stateName')}</Label>
                  <Input
                    value={editingState.name}
                    onChange={(e) =>
                      setEditingState((p) => (p ? { ...p, name: e.target.value } : null))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t('workflow.stateCategory')}</Label>
                  <Select
                    value={editingState.category}
                    onValueChange={(v) =>
                      setEditingState((p) => (p ? { ...p, category: v as StateCategory } : null))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">{t('board.categoryOpen')}</SelectItem>
                      <SelectItem value="in_progress">{t('board.categoryInProgress')}</SelectItem>
                      <SelectItem value="done">{t('board.categoryDone')}</SelectItem>
                      <SelectItem value="cancelled">{t('board.categoryCancelled')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Color</Label>
                  <div className="flex gap-2 flex-wrap">
                    {[
                      '#6b7280',
                      '#3b82f6',
                      '#f59e0b',
                      '#22c55e',
                      '#ef4444',
                      '#8b5cf6',
                      '#ec4899',
                      '#06b6d4',
                    ].map((color) => (
                      <button
                        key={color}
                        type="button"
                        className={`w-8 h-8 rounded-full border-2 ${
                          editingState.color === color ? 'border-primary' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: color }}
                        onClick={() => setEditingState((p) => (p ? { ...p, color } : null))}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingState(null)}>
                {t('form.cancel')}
              </Button>
              <Button
                onClick={() => {
                  if (editingState) {
                    updateStateMutation.mutate({
                      stateId: editingState.id,
                      name: editingState.name,
                      category: editingState.category,
                      color: editingState.color,
                    });
                  }
                }}
                disabled={!editingState?.name || updateStateMutation.isPending}
              >
                {updateStateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                {t('form.save')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
}

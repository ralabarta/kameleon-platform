'use client';

/**
 * Work Item Board Component
 *
 * Kanban-style board view with drag and drop support.
 */

import { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { WorkItemCard, type WorkItemCardData } from './work-item-card';
import { WorkItemForm } from './work-item-form';
import { WorkflowEditor } from './workflow-editor';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, GripVertical, Settings2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface WorkItemBoardProps {
  projectId: string;
  onWorkItemClick?: (id: string) => void;
  onCreateInState?: (stateId: string) => void;
  canManage?: boolean; // True for admin users who can manage workflow
}

interface BoardColumn {
  id: string;
  name: string;
  category: 'open' | 'in_progress' | 'done' | 'cancelled';
  color?: string | null;
  orderIndex: number;
  items: WorkItemCardData[];
}

export function WorkItemBoard({
  projectId,
  onWorkItemClick,
  onCreateInState,
  canManage = false,
}: WorkItemBoardProps) {
  const t = useTranslations('projects');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [createInStateId, setCreateInStateId] = useState<string | null>(null);
  const [draggedItem, setDraggedItem] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [transitioningItemId, setTransitioningItemId] = useState<string | null>(null);
  const [isAddColumnOpen, setIsAddColumnOpen] = useState(false);
  const [isWorkflowEditorOpen, setIsWorkflowEditorOpen] = useState(false);
  const [newColumnName, setNewColumnName] = useState('');
  const [newColumnCategory, setNewColumnCategory] = useState<
    'open' | 'in_progress' | 'done' | 'cancelled'
  >('open');

  const { data: workItemsData, isLoading } = trpc.workItems.list.useQuery({ projectId });
  const workItems = workItemsData?.workItems;

  const { data: project } = trpc.projects.getById.useQuery({ projectId });

  // Global Default Kanban workflow ID (seeded in database)
  const GLOBAL_DEFAULT_WORKFLOW_ID = '00000000-0000-0000-0000-000000000001';

  // Priority: 1) methodology workflow, 2) work item type workflow, 3) global default
  const methodology = project?.methodology as { defaultWorkflowId?: string } | undefined;
  const itemType = workItems?.[0]?.type as { workflowId?: string } | undefined;
  const workflowId =
    methodology?.defaultWorkflowId || itemType?.workflowId || GLOBAL_DEFAULT_WORKFLOW_ID;

  const { data: workflow } = trpc.workflows.getById.useQuery(
    { id: workflowId },
    { enabled: !!workflowId }
  );

  const transitionMutation = trpc.workItems.transition.useMutation();
  const addStateMutation = trpc.workflows.addState.useMutation();
  const utils = trpc.useUtils();

  const handleAddColumn = async () => {
    if (!workflowId || !newColumnName.trim()) return;

    try {
      await addStateMutation.mutateAsync({
        workflowId,
        name: newColumnName.trim(),
        category: newColumnCategory,
        orderIndex: columns.length,
      });
      await utils.workflows.getById.invalidate();
      setNewColumnName('');
      setNewColumnCategory('open');
      setIsAddColumnOpen(false);
    } catch (error) {
      console.error('Failed to add column:', error);
    }
  };

  const columns = useMemo<BoardColumn[]>(() => {
    if (!workflow?.states || workflow.states.length === 0) {
      return [];
    }

    const statesMap = new Map<string, BoardColumn>();

    workflow.states.forEach((state) => {
      statesMap.set(state.id, {
        id: state.id,
        name: state.name,
        category: state.category as BoardColumn['category'],
        color: state.color,
        orderIndex: state.orderIndex,
        items: [],
      });
    });

    const initialState = workflow.states.find((s) => s.isInitial);

    workItems?.forEach((item) => {
      if (item.state && statesMap.has(item.state.id)) {
        statesMap.get(item.state.id)!.items.push(item as unknown as WorkItemCardData);
      } else if (initialState && statesMap.has(initialState.id)) {
        statesMap.get(initialState.id)!.items.push(item as unknown as WorkItemCardData);
      }
    });

    return Array.from(statesMap.values()).sort((a, b) => a.orderIndex - b.orderIndex);
  }, [workflow?.states, workItems]);

  const handleDragStart = (e: React.DragEvent, itemId: string) => {
    e.dataTransfer.setData('text/plain', itemId);
    setDraggedItem(itemId);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e: React.DragEvent, columnId: string) => {
    e.preventDefault();
    setDragOverColumn(columnId);
  };

  const handleDrop = async (e: React.DragEvent, toStateId: string) => {
    e.preventDefault();
    const itemId = e.dataTransfer.getData('text/plain');

    if (itemId && itemId !== draggedItem) return;

    const item = workItems?.find((w) => w.id === itemId);
    if (!item || item.state?.id === toStateId) {
      handleDragEnd();
      return;
    }

    const targetColumn = columns.find((c) => c.id === toStateId);
    const fromStateName = item.state?.name || 'Unknown';
    const toStateName = targetColumn?.name || 'Unknown';

    handleDragEnd();
    setTransitioningItemId(itemId);

    try {
      await transitionMutation.mutateAsync({
        workItemId: itemId,
        toStateId,
      });
      await utils.workItems.list.invalidate();
      toast.success(t('board.transitionSuccess'), {
        description: `${item.key}: ${fromStateName} → ${toStateName}`,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : t('board.transitionError');
      const isInvalidTransition = errorMessage.includes('Invalid state transition');
      toast.error(isInvalidTransition ? t('board.invalidTransition') : t('board.transitionError'), {
        description: isInvalidTransition
          ? t('board.invalidTransitionHint', { from: fromStateName, to: toStateName })
          : errorMessage,
      });
    } finally {
      setTransitioningItemId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex-shrink-0 w-72">
            <Skeleton className="h-10 w-full mb-3" />
            <div className="space-y-2">
              {[...Array(3)].map((_, j) => (
                <Skeleton key={j} className="h-24 w-full" />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (columns.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 mb-4">{t('board.description')}</p>
        <Button onClick={() => setIsFormOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          {t('createWorkItem')}
        </Button>
        <WorkItemForm projectId={projectId} open={isFormOpen} onOpenChange={setIsFormOpen} />
      </div>
    );
  }

  const handleCreateInState = (stateId: string) => {
    if (onCreateInState) {
      onCreateInState(stateId);
    } else {
      setCreateInStateId(stateId);
      setIsFormOpen(true);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {workflowId && canManage && (
        <div className="flex justify-end gap-2 mb-4 flex-shrink-0">
          <Button variant="outline" size="sm" onClick={() => setIsAddColumnOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            {t('board.addColumn')}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setIsWorkflowEditorOpen(true)}>
            <Settings2 className="mr-2 h-4 w-4" />
            {t('workflow.title')}
          </Button>
        </div>
      )}

      {/* Board */}
      <div className="flex gap-4 overflow-x-auto pb-4 min-h-0 flex-1">
        {columns.map((column) => {
          return (
            <div
              key={column.id}
              className={cn(
                'flex-shrink-0 w-72 rounded-lg bg-gray-50 dark:bg-gray-900',
                dragOverColumn === column.id && 'ring-2 ring-blue-400 ring-offset-2'
              )}
              onDragOver={(e) => handleDragOver(e, column.id)}
              onDragLeave={() => setDragOverColumn(null)}
              onDrop={(e) => handleDrop(e, column.id)}
            >
              {/* Column Header */}
              <div className="p-3 border-b dark:border-gray-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: column.color || getCategoryColor(column.category) }}
                    />
                    <h3 className="font-medium text-sm">{column.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleCreateInState(column.id)}
                      className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-primary"
                      title={t('board.createInState')}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <span className="text-xs text-gray-500 bg-gray-200 dark:bg-gray-800 px-2 py-0.5 rounded-full">
                      {column.items.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Column Items */}
              <div className="p-2 space-y-2 min-h-[200px]">
                {column.items.map((item) => {
                  const isTransitioning = transitioningItemId === item.id;
                  return (
                    <div
                      key={item.id}
                      draggable={!isTransitioning}
                      onDragStart={(e) => handleDragStart(e, item.id)}
                      onDragEnd={handleDragEnd}
                      className={cn(
                        'relative',
                        draggedItem === item.id && 'opacity-50',
                        isTransitioning && 'opacity-70 pointer-events-none animate-pulse'
                      )}
                    >
                      <div className="absolute left-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 cursor-grab">
                        <GripVertical className="w-4 h-4 text-gray-400" />
                      </div>
                      <WorkItemCard workItem={item} onClick={onWorkItemClick} compact />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Form */}
      <WorkItemForm
        projectId={projectId}
        defaultStateId={createInStateId}
        open={isFormOpen}
        onOpenChange={(open) => {
          setIsFormOpen(open);
          if (!open) setCreateInStateId(null);
        }}
      />

      {/* Add Column Dialog */}
      <Dialog open={isAddColumnOpen} onOpenChange={setIsAddColumnOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('board.addColumn')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="column-name">{t('board.columnName')}</Label>
              <Input
                id="column-name"
                value={newColumnName}
                onChange={(e) => setNewColumnName(e.target.value)}
                placeholder={t('board.columnNamePlaceholder')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="column-category">{t('board.columnCategory')}</Label>
              <Select
                value={newColumnCategory}
                onValueChange={(v) => setNewColumnCategory(v as typeof newColumnCategory)}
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddColumnOpen(false)}>
              {t('form.cancel')}
            </Button>
            <Button
              onClick={handleAddColumn}
              disabled={!newColumnName.trim() || addStateMutation.isPending}
            >
              {t('form.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {workflowId && (
        <WorkflowEditor
          workflowId={workflowId}
          open={isWorkflowEditorOpen}
          onOpenChange={setIsWorkflowEditorOpen}
        />
      )}
    </div>
  );
}

function getCategoryColor(category: string): string {
  switch (category) {
    case 'open':
      return '#64748b';
    case 'in_progress':
      return '#3b82f6';
    case 'done':
      return '#22c55e';
    case 'cancelled':
      return '#9ca3af';
    default:
      return '#64748b';
  }
}

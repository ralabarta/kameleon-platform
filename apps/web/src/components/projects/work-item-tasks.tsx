'use client';

/**
 * Work Item Tasks Component
 * 
 * Subtask/checklist manager for work items.
 */

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { trpc } from '@/lib/trpc';
import { Plus, Trash2, GripVertical } from 'lucide-react';

interface WorkItemTasksProps {
  workItemId: string;
}

export function WorkItemTasks({ workItemId }: WorkItemTasksProps) {
  const t = useTranslations('projects');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const { data: tasks, isLoading } = trpc.workItems.listTasks.useQuery({ workItemId });
  const addTaskMutation = trpc.workItems.addTask.useMutation();
  const toggleTaskMutation = trpc.workItems.toggleTask.useMutation();
  const deleteTaskMutation = trpc.workItems.removeTask.useMutation();
  const utils = trpc.useUtils();

  const handleAddTask = async () => {
    if (!newTaskTitle.trim()) return;
    
    setIsAdding(true);
    try {
      await addTaskMutation.mutateAsync({
        workItemId,
        title: newTaskTitle.trim(),
      });
      await utils.workItems.listTasks.invalidate({ workItemId });
      setNewTaskTitle('');
    } catch (error) {
      console.error('Failed to add task:', error);
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggle = async (taskId: string, isDone: boolean) => {
    try {
      await toggleTaskMutation.mutateAsync({ taskId, isDone });
      await utils.workItems.listTasks.invalidate({ workItemId });
    } catch (error) {
      console.error('Failed to toggle task:', error);
    }
  };

  const handleDelete = async (taskId: string) => {
    try {
      await deleteTaskMutation.mutateAsync({ taskId });
      await utils.workItems.listTasks.invalidate({ workItemId });
    } catch (error) {
      console.error('Failed to delete task:', error);
    }
  };

  const completedCount = tasks?.filter((t: { isDone: boolean }) => t.isDone).length || 0;
  const totalCount = tasks?.length || 0;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Progress bar */}
      {totalCount > 0 && (
        <div className="space-y-1">
          <div className="flex justify-between text-sm text-gray-500">
            <span>{t('tasks.progress')}</span>
            <span>{completedCount}/{totalCount}</span>
          </div>
          <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Task list */}
      <div className="space-y-1">
        {tasks?.map((task: { id: string; title: string; isDone: boolean }) => (
          <div
            key={task.id}
            className={cn(
              'group flex items-center gap-2 p-2 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800',
              task.isDone && 'opacity-60'
            )}
          >
            <GripVertical className="w-4 h-4 text-gray-400 opacity-0 group-hover:opacity-100 cursor-grab" />
            <Checkbox
              checked={task.isDone}
              onCheckedChange={(checked) => handleToggle(task.id, checked as boolean)}
            />
            <span className={cn('flex-1 text-sm', task.isDone && 'line-through text-gray-500')}>
              {task.title}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="opacity-0 group-hover:opacity-100 h-8 w-8 p-0 text-gray-400 hover:text-red-500"
              onClick={() => handleDelete(task.id)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
      </div>

      {/* Add new task */}
      <div className="flex gap-2">
        <Input
          placeholder={t('tasks.addPlaceholder')}
          value={newTaskTitle}
          onChange={(e) => setNewTaskTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddTask()}
          disabled={isAdding}
        />
        <Button onClick={handleAddTask} disabled={isAdding || !newTaskTitle.trim()}>
          <Plus className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

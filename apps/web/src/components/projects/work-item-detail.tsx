'use client';

/**
 * Work Item Detail Component
 *
 * Full detail view of a work item with all sections.
 */

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { format } from 'date-fns';

import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { StateBadge } from './state-badge';
import { PriorityBadge } from './priority-badge';
import { WorkItemTasks } from './work-item-tasks';
import { TimeEntryList } from './time-entry-list';
import { trpc } from '@/lib/trpc';
import { X, Edit2, Clock, User, Calendar, MessageSquare, CheckSquare } from 'lucide-react';

interface WorkItemDetailProps {
  workItemId: string | null;
  onClose: () => void;
  onEdit?: (id: string) => void;
}

export function WorkItemDetail({ workItemId, onClose, onEdit }: WorkItemDetailProps) {
  const t = useTranslations('projects');
  const [activeTab, setActiveTab] = useState('details');

  const { data: workItem, isLoading } = trpc.workItems.getById.useQuery(
    { workItemId: workItemId! },
    { enabled: !!workItemId }
  );

  if (!workItemId) return null;

  const formatMinutes = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}h ${m}m`;
  };

  return (
    <Sheet open={!!workItemId} onOpenChange={() => onClose()}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : workItem ? (
          <>
            <SheetHeader className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  {/* Key and Type */}
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className="px-2 py-0.5 rounded text-xs font-medium text-white"
                      style={{ backgroundColor: workItem.type.color || '#6b7280' }}
                    >
                      {workItem.type.name}
                    </span>
                    <span className="font-mono text-sm text-gray-500">{workItem.key}</span>
                  </div>
                  <SheetTitle className="text-xl">{workItem.title}</SheetTitle>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => onEdit?.(workItem.id)}>
                    <Edit2 className="w-4 h-4 mr-1" />
                    {t('actions.edit')}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={onClose}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Status Row */}
              <div className="flex items-center gap-4 flex-wrap">
                <StateBadge
                  name={workItem.state.name}
                  category={
                    workItem.state.category as 'open' | 'in_progress' | 'done' | 'cancelled'
                  }
                  color={workItem.state.color}
                />
                <PriorityBadge priorityValue={workItem.priority} />
              </div>
            </SheetHeader>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
              <TabsList className="grid grid-cols-4 w-full">
                <TabsTrigger value="details" className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {t('tabs.details')}
                </TabsTrigger>
                <TabsTrigger value="tasks" className="flex items-center gap-1">
                  <CheckSquare className="w-4 h-4" />
                  {t('tabs.tasks')}
                </TabsTrigger>
                <TabsTrigger value="time" className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {t('tabs.time')}
                </TabsTrigger>
                <TabsTrigger value="activity" className="flex items-center gap-1">
                  <MessageSquare className="w-4 h-4" />
                  {t('tabs.activity')}
                </TabsTrigger>
              </TabsList>

              {/* Details Tab */}
              <TabsContent value="details" className="space-y-6 mt-4">
                {/* Description */}
                {workItem.description && (
                  <div>
                    <h4 className="text-sm font-medium mb-2">{t('workItem.description')}</h4>
                    <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                      {workItem.description}
                    </div>
                  </div>
                )}

                {/* Metadata */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">{t('list.assignee')}</span>
                    <p className="font-medium flex items-center gap-1 mt-1">
                      <User className="w-4 h-4" />
                      {workItem.assignee?.name || '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-500">{t('workItem.reporter')}</span>
                    <p className="font-medium flex items-center gap-1 mt-1">
                      <User className="w-4 h-4" />
                      {workItem.reporter?.name || '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-500">{t('workItem.estimate')}</span>
                    <p className="font-medium flex items-center gap-1 mt-1">
                      <Clock className="w-4 h-4" />
                      {workItem.estimateMinutes ? formatMinutes(workItem.estimateMinutes) : '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-500">{t('workItem.logged')}</span>
                    <p className="font-medium flex items-center gap-1 mt-1">
                      <Clock className="w-4 h-4" />
                      {formatMinutes(workItem.loggedMinutes)}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-500">{t('workItem.created')}</span>
                    <p className="font-medium mt-1">
                      {format(new Date(workItem.createdAt), 'MMM d, yyyy')}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-500">{t('workItem.updated')}</span>
                    <p className="font-medium mt-1">
                      {format(new Date(workItem.updatedAt), 'MMM d, yyyy')}
                    </p>
                  </div>
                </div>
              </TabsContent>

              {/* Tasks Tab */}
              <TabsContent value="tasks" className="mt-4">
                <WorkItemTasks workItemId={workItem.id} />
              </TabsContent>

              {/* Time Tab */}
              <TabsContent value="time" className="mt-4">
                <TimeEntryList projectId={workItem.projectId} workItemId={workItem.id} />
              </TabsContent>

              {/* Activity Tab */}
              <TabsContent value="activity" className="mt-4">
                <div className="text-center py-8 text-gray-500">{t('workItem.noActivity')}</div>
              </TabsContent>
            </Tabs>
          </>
        ) : (
          <div className="text-center py-8 text-gray-500">{t('workItem.notFound')}</div>
        )}
      </SheetContent>
    </Sheet>
  );
}

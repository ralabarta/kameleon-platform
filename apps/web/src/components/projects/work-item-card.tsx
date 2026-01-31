'use client';

/**
 * Work Item Card Component
 * 
 * Card representation of a work item for board and list views.
 */

import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { StateBadge } from './state-badge';
import { PriorityIndicator } from './priority-badge';
import { 
  CheckSquare, 
  MessageSquare, 
  Paperclip,
  Clock,
  User,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface WorkItemCardData {
  id: string;
  key: string;
  title: string;
  priority: number;
  estimateMinutes?: number | null;
  loggedMinutes?: number;
  type: {
    name: string;
    icon?: string | null;
    color?: string | null;
  };
  state: {
    name: string;
    category: 'open' | 'in_progress' | 'done' | 'cancelled';
    color?: string | null;
  };
  assignee?: {
    id: string;
    name: string;
  } | null;
  _count?: {
    tasks?: number;
    comments?: number;
    attachments?: number;
  };
}

interface WorkItemCardProps {
  workItem: WorkItemCardData;
  onClick?: (id: string) => void;
  selected?: boolean;
  compact?: boolean;
  className?: string;
}

export function WorkItemCard({ 
  workItem, 
  onClick, 
  selected,
  compact = false,
  className 
}: WorkItemCardProps) {
  const t = useTranslations('projects');

  const taskCount = workItem._count?.tasks || 0;
  const commentCount = workItem._count?.comments || 0;
  const attachmentCount = workItem._count?.attachments || 0;
  
  const timeDisplay = useMemo(() => {
    if (!workItem.estimateMinutes && !workItem.loggedMinutes) return null;
    const estimate = workItem.estimateMinutes || 0;
    const logged = workItem.loggedMinutes || 0;
    const hours = Math.floor(logged / 60);
    const mins = logged % 60;
    return `${hours}h ${mins}m${estimate ? ` / ${Math.floor(estimate / 60)}h` : ''}`;
  }, [workItem.estimateMinutes, workItem.loggedMinutes]);

  return (
    <div
      onClick={() => onClick?.(workItem.id)}
      className={cn(
        'group bg-white dark:bg-gray-800 border rounded-lg p-3 cursor-pointer',
        'hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-sm transition-all',
        selected && 'ring-2 ring-blue-500 border-blue-500',
        compact ? 'space-y-1' : 'space-y-2',
        className
      )}
    >
      {/* Header: Key + Type + Priority */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span 
            className="w-4 h-4 rounded-sm flex items-center justify-center text-[10px] font-bold text-white"
            style={{ backgroundColor: workItem.type.color || '#6b7280' }}
          >
            {workItem.type.icon || workItem.type.name.charAt(0).toUpperCase()}
          </span>
          <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
            {workItem.key}
          </span>
        </div>
        <PriorityIndicator value={workItem.priority} />
      </div>

      {/* Title */}
      <h4 className={cn(
        'font-medium text-gray-900 dark:text-gray-100 line-clamp-2',
        compact ? 'text-sm' : 'text-base'
      )}>
        {workItem.title}
      </h4>

      {/* Footer: State + Metrics + Assignee */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <StateBadge 
          name={workItem.state.name} 
          category={workItem.state.category}
          color={workItem.state.color}
        />
        
        <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
          {taskCount > 0 && (
            <span className="flex items-center gap-0.5" title={t('workItem.subtasks')}>
              <CheckSquare className="w-3.5 h-3.5" />
              {taskCount}
            </span>
          )}
          {commentCount > 0 && (
            <span className="flex items-center gap-0.5" title={t('workItem.comments')}>
              <MessageSquare className="w-3.5 h-3.5" />
              {commentCount}
            </span>
          )}
          {attachmentCount > 0 && (
            <span className="flex items-center gap-0.5" title={t('workItem.attachments')}>
              <Paperclip className="w-3.5 h-3.5" />
              {attachmentCount}
            </span>
          )}
          {timeDisplay && (
            <span className="flex items-center gap-0.5" title={t('time.logged')}>
              <Clock className="w-3.5 h-3.5" />
              {timeDisplay}
            </span>
          )}
        </div>
      </div>

      {/* Assignee */}
      {workItem.assignee && !compact && (
        <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
          <User className="w-3.5 h-3.5" />
          <span className="truncate">{workItem.assignee.name}</span>
        </div>
      )}
    </div>
  );
}

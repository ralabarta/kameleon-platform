'use client';

/**
 * State Badge Component
 * 
 * Displays the current workflow state of a work item with color coding.
 */

import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const stateBadgeVariants = cva(
  'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap',
  {
    variants: {
      category: {
        open: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
        in_progress: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
        done: 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300',
        cancelled: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400 line-through',
      },
      size: {
        sm: 'text-xs px-1.5 py-0.5',
        md: 'text-sm px-2 py-1',
        lg: 'text-sm px-3 py-1.5',
      },
    },
    defaultVariants: {
      category: 'open',
      size: 'sm',
    },
  }
);

interface StateBadgeProps extends VariantProps<typeof stateBadgeVariants> {
  name: string;
  color?: string | null;
  showDot?: boolean;
  className?: string;
}

export function StateBadge({ name, category, color, size, showDot = true, className }: StateBadgeProps) {
  const dotColor = color || getCategoryColor(category);
  
  return (
    <span className={cn(stateBadgeVariants({ category, size }), className)}>
      {showDot && (
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
      )}
      {name}
    </span>
  );
}

function getCategoryColor(category: StateBadgeProps['category']): string {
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

// Type mappings for convenience
export const STATE_CATEGORY_LABELS: Record<string, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  done: 'Done',
  cancelled: 'Cancelled',
};

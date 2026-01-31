'use client';

/**
 * Priority Badge Component
 * 
 * Displays the priority level of a work item with visual indicators.
 */

import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { 
  ArrowDown, 
  ArrowUp, 
  ArrowRight, 
  ChevronsUp, 
  Minus 
} from 'lucide-react';

const priorityBadgeVariants = cva(
  'inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium',
  {
    variants: {
      priority: {
        critical: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300',
        high: 'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300',
        medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/50 dark:text-yellow-300',
        low: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
        lowest: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
      },
      size: {
        sm: 'text-xs',
        md: 'text-sm',
        lg: 'text-base',
      },
    },
    defaultVariants: {
      priority: 'medium',
      size: 'sm',
    },
  }
);

export type PriorityLevel = 'critical' | 'high' | 'medium' | 'low' | 'lowest';

interface PriorityBadgeProps extends VariantProps<typeof priorityBadgeVariants> {
  priorityValue?: number;
  showLabel?: boolean;
  showIcon?: boolean;
  className?: string;
}

// Map numeric priority to level
export function getPriorityLevel(value: number): PriorityLevel {
  if (value >= 4) return 'critical';
  if (value === 3) return 'high';
  if (value === 2) return 'medium';
  if (value === 1) return 'low';
  return 'lowest';
}

// Map level to label
export const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  lowest: 'Lowest',
};

function PriorityIcon({ priority, className }: { priority: PriorityLevel; className?: string }) {
  const iconProps = { className: cn('w-3 h-3', className) };
  
  switch (priority) {
    case 'critical':
      return <ChevronsUp {...iconProps} />;
    case 'high':
      return <ArrowUp {...iconProps} />;
    case 'medium':
      return <ArrowRight {...iconProps} />;
    case 'low':
      return <ArrowDown {...iconProps} />;
    case 'lowest':
      return <Minus {...iconProps} />;
  }
}

export function PriorityBadge({ 
  priority, 
  priorityValue, 
  size, 
  showLabel = true,
  showIcon = true,
  className 
}: PriorityBadgeProps) {
  const level = priority || (priorityValue !== undefined ? getPriorityLevel(priorityValue) : 'medium');
  
  return (
    <span className={cn(priorityBadgeVariants({ priority: level, size }), className)}>
      {showIcon && <PriorityIcon priority={level} />}
      {showLabel && PRIORITY_LABELS[level]}
    </span>
  );
}

// Compact version - just the icon
export function PriorityIndicator({ value, className }: { value: number; className?: string }) {
  const level = getPriorityLevel(value);
  const colors: Record<PriorityLevel, string> = {
    critical: 'text-red-500',
    high: 'text-orange-500',
    medium: 'text-yellow-500',
    low: 'text-blue-500',
    lowest: 'text-gray-400',
  };
  
  return <PriorityIcon priority={level} className={cn(colors[level], className)} />;
}

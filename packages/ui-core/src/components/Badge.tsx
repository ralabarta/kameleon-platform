import type { ReactNode } from 'react';

import { cn } from '../utils';

export type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info';

export interface BadgeProps {
  /**
   * Content to display inside the badge.
   */
  children: ReactNode;
  /**
   * Visual style variant of the badge.
   * @default 'default'
   */
  variant?: BadgeVariant;
  /**
   * Size of the badge.
   * @default 'md'
   */
  size?: 'sm' | 'md';
  /**
   * Additional CSS classes.
   */
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-[var(--color-background-tertiary)] text-[var(--color-text-secondary)]',
  success: 'bg-[var(--color-success-light)] text-green-700',
  warning: 'bg-[var(--color-warning-light)] text-amber-700',
  error: 'bg-[var(--color-error-light)] text-red-700',
  info: 'bg-[var(--color-info-light)] text-blue-700',
};

const sizeClasses = {
  sm: 'px-2 py-0.5 text-[var(--font-size-xs)]',
  md: 'px-2.5 py-1 text-[var(--font-size-sm)]',
};

export function Badge({ children, variant = 'default', size = 'md', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center font-medium',
        'rounded-[var(--radius-full)]',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
    >
      {children}
    </span>
  );
}

Badge.displayName = 'Badge';

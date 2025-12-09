import type { ReactNode } from 'react';

import { cn } from '../utils';

export interface EmptyStateProps {
  /**
   * Optional icon to display above the title.
   * Typically an SVG element or icon component.
   */
  icon?: ReactNode;
  /**
   * Main title text.
   */
  title: string;
  /**
   * Optional description text below the title.
   */
  description?: string;
  /**
   * Optional action element (typically a button) displayed below the description.
   */
  action?: ReactNode;
  /**
   * Additional CSS classes.
   */
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center',
        'py-12 px-4',
        'text-center',
        className
      )}
    >
      {icon && (
        <div className="mb-4 text-[var(--color-text-muted)]">{icon}</div>
      )}
      <h3 className="text-[var(--font-size-lg)] font-medium text-[var(--color-text)]">
        {title}
      </h3>
      {description && (
        <p className="mt-1 text-[var(--font-size-sm)] text-[var(--color-text-muted)] max-w-sm">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

EmptyState.displayName = 'EmptyState';

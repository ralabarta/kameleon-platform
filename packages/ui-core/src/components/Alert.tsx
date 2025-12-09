import type { ReactNode } from 'react';

import { cn } from '../utils';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  /**
   * Visual style variant of the alert.
   * @default 'info'
   */
  variant?: AlertVariant;
  /**
   * Optional title displayed at the top of the alert.
   */
  title?: string;
  /**
   * Content to display inside the alert.
   */
  children: ReactNode;
  /**
   * Optional icon to display. If not provided, a default icon based on variant is shown.
   */
  icon?: ReactNode;
  /**
   * Whether to show the default icon.
   * @default true
   */
  showIcon?: boolean;
  /**
   * Additional CSS classes.
   */
  className?: string;
}

const variantClasses: Record<AlertVariant, string> = {
  info: 'bg-[var(--color-info-light)] border-[var(--color-info)] text-blue-800',
  success: 'bg-[var(--color-success-light)] border-[var(--color-success)] text-green-800',
  warning: 'bg-[var(--color-warning-light)] border-[var(--color-warning)] text-amber-800',
  error: 'bg-[var(--color-error-light)] border-[var(--color-error)] text-red-800',
};

const defaultIcons: Record<AlertVariant, ReactNode> = {
  info: (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
      <path
        fillRule="evenodd"
        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
        clipRule="evenodd"
      />
    </svg>
  ),
  success: (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
        clipRule="evenodd"
      />
    </svg>
  ),
  warning: (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
      <path
        fillRule="evenodd"
        d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
        clipRule="evenodd"
      />
    </svg>
  ),
  error: (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
        clipRule="evenodd"
      />
    </svg>
  ),
};

export function Alert({
  variant = 'info',
  title,
  children,
  icon,
  showIcon = true,
  className,
}: AlertProps) {
  const displayIcon = icon ?? (showIcon ? defaultIcons[variant] : null);

  return (
    <div
      className={cn(
        'flex gap-3 p-4',
        'border-l-4 rounded-[var(--radius-md)]',
        variantClasses[variant],
        className
      )}
      role="alert"
    >
      {displayIcon && <div className="flex-shrink-0">{displayIcon}</div>}
      <div className="flex-1">
        {title && (
          <h4 className="font-semibold text-[var(--font-size-sm)] mb-1">{title}</h4>
        )}
        <div className="text-[var(--font-size-sm)]">{children}</div>
      </div>
    </div>
  );
}

Alert.displayName = 'Alert';

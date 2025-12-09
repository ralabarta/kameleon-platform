import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { forwardRef } from 'react';

import { cn } from '../utils';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * Icon element to display.
   */
  icon: ReactNode;
  /**
   * Visual style variant.
   * @default 'ghost'
   */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  /**
   * Size of the button.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * Accessible label for screen readers.
   */
  'aria-label': string;
  /**
   * Whether the button is in a loading state.
   */
  loading?: boolean;
}

const variantClasses = {
  primary: [
    'bg-[var(--color-primary)] text-[var(--color-text-inverse)]',
    'hover:bg-[var(--color-primary-hover)]',
    'focus:ring-[var(--color-primary)]',
  ],
  secondary: [
    'bg-[var(--color-background-secondary)] text-[var(--color-text)]',
    'hover:bg-[var(--color-background-tertiary)]',
    'focus:ring-[var(--color-primary)]',
  ],
  ghost: [
    'bg-transparent text-[var(--color-text-secondary)]',
    'hover:bg-[var(--color-background-secondary)] hover:text-[var(--color-text)]',
    'focus:ring-[var(--color-primary)]',
  ],
  danger: [
    'bg-transparent text-[var(--color-error)]',
    'hover:bg-[var(--color-error-light)]',
    'focus:ring-[var(--color-error)]',
  ],
};

const sizeClasses = {
  sm: 'p-1.5',
  md: 'p-2',
  lg: 'p-3',
};

const iconSizeClasses = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      className,
      icon,
      variant = 'ghost',
      size = 'md',
      disabled,
      loading,
      'aria-label': ariaLabel,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        className={cn(
          // Base styles
          'inline-flex items-center justify-center',
          'rounded-[var(--radius-md)]',
          'transition-[var(--transition-fast)]',
          'focus:outline-none focus:ring-2 focus:ring-offset-2',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          // Variant
          variantClasses[variant],
          // Size
          sizeClasses[size],
          className
        )}
        disabled={disabled || loading}
        aria-label={ariaLabel}
        {...props}
      >
        {loading ? (
          <svg
            className={cn('animate-spin', iconSizeClasses[size])}
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        ) : (
          <span className={iconSizeClasses[size]}>{icon}</span>
        )}
      </button>
    );
  }
);

IconButton.displayName = 'IconButton';

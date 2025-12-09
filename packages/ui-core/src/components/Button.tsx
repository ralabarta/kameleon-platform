import { forwardRef, type ButtonHTMLAttributes } from 'react';

import { cn } from '../utils';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => {
    const baseStyles = [
      'inline-flex items-center justify-center',
      'font-medium rounded-[var(--radius-md)]',
      'transition-[var(--transition-fast)]',
      'focus:outline-none focus:ring-2 focus:ring-offset-2',
      'disabled:opacity-50 disabled:cursor-not-allowed',
    ];

    const variantStyles = {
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
      outline: [
        'border border-[var(--color-border)] bg-transparent text-[var(--color-text)]',
        'hover:bg-[var(--color-background-secondary)]',
        'focus:ring-[var(--color-primary)]',
      ],
      ghost: [
        'bg-transparent text-[var(--color-text)]',
        'hover:bg-[var(--color-background-secondary)]',
        'focus:ring-[var(--color-primary)]',
      ],
      danger: [
        'bg-[var(--color-error)] text-[var(--color-text-inverse)]',
        'hover:opacity-90',
        'focus:ring-[var(--color-error)]',
      ],
    };

    const sizeStyles = {
      sm: 'text-[var(--font-size-sm)] px-3 py-1.5',
      md: 'text-[var(--font-size-base)] px-4 py-2',
      lg: 'text-[var(--font-size-lg)] px-6 py-3',
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4"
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
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

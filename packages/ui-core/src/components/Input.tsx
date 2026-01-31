import { forwardRef, type InputHTMLAttributes } from 'react';

import { cn } from '../utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /**
   * Error message to display below the input.
   * When provided, the input will be styled to indicate an error state.
   */
  error?: string;
  /**
   * Label text displayed above the input.
   */
  label?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, label, id, ...props }, ref) => {
    const inputId = id || props.name;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[var(--font-size-sm)] font-medium text-[var(--color-text)] mb-1"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            // Base styles
            'w-full px-3 py-2',
            'rounded-[var(--radius-md)]',
            'border border-[var(--color-border)]',
            'bg-[var(--color-background)]',
            'text-[var(--color-text)]',
            'text-[var(--font-size-base)]',
            'placeholder:text-[var(--color-text-muted)]',
            // Focus styles
            'focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent',
            // Disabled styles
            'disabled:bg-[var(--color-background-secondary)] disabled:cursor-not-allowed disabled:opacity-50',
            // Error styles
            error && 'border-[var(--color-error)] focus:ring-[var(--color-error)]',
            // Transition
            'transition-[var(--transition-fast)]',
            className
          )}
          {...props}
        />
        {error && (
          <p className="mt-1 text-[var(--font-size-sm)] text-[var(--color-error)]">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

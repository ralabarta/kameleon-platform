import type { TextareaHTMLAttributes } from 'react';
import { forwardRef } from 'react';

import { cn } from '../utils';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /**
   * Error message to display below the textarea.
   * When provided, the textarea will be styled to indicate an error state.
   */
  error?: string;
  /**
   * Label text displayed above the textarea.
   */
  label?: string;
  /**
   * Whether to allow the textarea to be resized.
   * @default 'vertical'
   */
  resize?: 'none' | 'vertical' | 'horizontal' | 'both';
}

const resizeClasses = {
  none: 'resize-none',
  vertical: 'resize-y',
  horizontal: 'resize-x',
  both: 'resize',
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, label, id, resize = 'vertical', rows = 3, ...props }, ref) => {
    const textareaId = id || props.name;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-[var(--font-size-sm)] font-medium text-[var(--color-text)] mb-1"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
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
            // Resize
            resizeClasses[resize],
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

Textarea.displayName = 'Textarea';

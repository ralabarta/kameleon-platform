import { forwardRef, type SelectHTMLAttributes } from 'react';

import { cn } from '../utils';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /**
   * Array of options to display in the select dropdown.
   */
  options: SelectOption[];
  /**
   * Error message to display below the select.
   * When provided, the select will be styled to indicate an error state.
   */
  error?: string;
  /**
   * Label text displayed above the select.
   */
  label?: string;
  /**
   * Placeholder text shown when no option is selected.
   */
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, options, error, label, placeholder, id, ...props }, ref) => {
    const selectId = id || props.name;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-[var(--font-size-sm)] font-medium text-[var(--color-text)] mb-1"
          >
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={cn(
            // Base styles
            'w-full px-3 py-2',
            'rounded-[var(--radius-md)]',
            'border border-[var(--color-border)]',
            'bg-[var(--color-background)]',
            'text-[var(--color-text)]',
            'text-[var(--font-size-base)]',
            // Focus styles
            'focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent',
            // Disabled styles
            'disabled:bg-[var(--color-background-secondary)] disabled:cursor-not-allowed disabled:opacity-50',
            // Error styles
            error && 'border-[var(--color-error)] focus:ring-[var(--color-error)]',
            // Transition
            'transition-[var(--transition-fast)]',
            // Cursor
            'cursor-pointer',
            className
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        {error && (
          <p className="mt-1 text-[var(--font-size-sm)] text-[var(--color-error)]">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';

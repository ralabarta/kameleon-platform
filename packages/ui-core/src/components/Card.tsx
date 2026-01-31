import type { ReactNode, HTMLAttributes, KeyboardEvent } from 'react';

import { cn } from '../utils';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Content to render inside the card.
   */
  children: ReactNode;
  /**
   * Additional CSS classes.
   */
  className?: string;
  /**
   * Padding size of the card.
   * @default 'md'
   */
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /**
   * Whether the card should show hover effects.
   * @default false
   */
  hover?: boolean;
  /**
   * Click handler. When provided, the card becomes interactive.
   */
  onClick?: () => void;
}

const paddingClasses = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
};

export function Card({
  children,
  className,
  padding = 'md',
  hover = false,
  onClick,
  ...props
}: CardProps) {
  const isInteractive = !!onClick;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (isInteractive && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      onClick?.();
    }
  };

  return (
    <div
      className={cn(
        // Base styles
        'bg-[var(--color-background)]',
        'border border-[var(--color-border)]',
        'rounded-[var(--radius-lg)]',
        // Padding
        paddingClasses[padding],
        // Hover effects
        hover && [
          'hover:shadow-[var(--shadow-md)]',
          'hover:border-[var(--color-border-hover)]',
          'transition-all duration-[var(--transition-normal)]',
        ],
        // Interactive styles
        isInteractive && 'cursor-pointer',
        className
      )}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      {...props}
    >
      {children}
    </div>
  );
}

Card.displayName = 'Card';

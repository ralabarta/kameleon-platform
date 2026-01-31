import { cn } from '../utils';

export interface SkeletonProps {
  /**
   * Additional CSS classes.
   */
  className?: string;
  /**
   * Shape variant of the skeleton.
   * @default 'rectangular'
   */
  variant?: 'text' | 'rectangular' | 'circular';
  /**
   * Width of the skeleton. Can be a number (px) or string (e.g., '100%').
   */
  width?: string | number;
  /**
   * Height of the skeleton. Can be a number (px) or string (e.g., '2rem').
   */
  height?: string | number;
  /**
   * Number of text lines to render (only applies when variant is 'text').
   * @default 1
   */
  lines?: number;
}

export function Skeleton({
  className,
  variant = 'rectangular',
  width,
  height,
  lines = 1,
}: SkeletonProps) {
  const baseClasses = 'animate-pulse bg-[var(--color-background-tertiary)]';

  const variantClasses = {
    text: 'h-4 rounded-[var(--radius-sm)]',
    rectangular: 'rounded-[var(--radius-md)]',
    circular: 'rounded-full',
  };

  // Convert number dimensions to pixel strings
  const computedWidth = typeof width === 'number' ? `${width}px` : width;
  const computedHeight = typeof height === 'number' ? `${height}px` : height;

  // Render multiple lines for text variant
  if (variant === 'text' && lines > 1) {
    return (
      <div className={cn('space-y-2', className)}>
        {Array.from({ length: lines }).map((_, index) => (
          <div
            key={index}
            className={cn(baseClasses, variantClasses.text)}
            style={{
              // Make the last line shorter for a more natural look
              width: index === lines - 1 ? '70%' : computedWidth,
              height: computedHeight,
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(baseClasses, variantClasses[variant], className)}
      style={{
        width: computedWidth,
        height: computedHeight,
      }}
    />
  );
}

Skeleton.displayName = 'Skeleton';

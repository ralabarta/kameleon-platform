'use client';

/**
 * Skeleton Loading Components
 *
 * Provides consistent loading skeletons to prevent layout shift.
 */

import React from 'react';

interface SkeletonProps {
  className?: string;
  /** Width in pixels or CSS value */
  width?: number | string;
  /** Height in pixels or CSS value */
  height?: number | string;
  /** Whether to use rounded corners */
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'full';
  /** Animation type */
  animation?: 'pulse' | 'shimmer' | 'none';
}

/**
 * Base skeleton element
 */
export function Skeleton({
  className = '',
  width,
  height,
  rounded = 'md',
  animation = 'pulse',
}: SkeletonProps) {
  const roundedClass = {
    none: '',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    full: 'rounded-full',
  }[rounded];

  const animationClass = {
    pulse: 'animate-pulse',
    shimmer: 'animate-shimmer',
    none: '',
  }[animation];

  return (
    <div
      className={`bg-muted ${roundedClass} ${animationClass} ${className}`}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
      }}
      aria-hidden="true"
    />
  );
}

/**
 * Text skeleton - matches text line height
 */
export function SkeletonText({
  lines = 1,
  className = '',
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          height={16}
          width={i === lines - 1 && lines > 1 ? '75%' : '100%'}
          rounded="sm"
        />
      ))}
    </div>
  );
}

/**
 * Avatar skeleton
 */
export function SkeletonAvatar({
  size = 40,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Skeleton
      width={size}
      height={size}
      rounded="full"
      className={className}
    />
  );
}

/**
 * Card skeleton
 */
export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div className={`bg-card border rounded-lg p-4 ${className}`}>
      <div className="flex items-start gap-4">
        <SkeletonAvatar />
        <div className="flex-1 space-y-2">
          <Skeleton height={20} width="60%" />
          <Skeleton height={16} width="40%" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <Skeleton height={14} width="100%" />
        <Skeleton height={14} width="85%" />
        <Skeleton height={14} width="70%" />
      </div>
    </div>
  );
}

/**
 * Table row skeleton
 */
export function SkeletonTableRow({
  columns = 4,
  className = '',
}: {
  columns?: number;
  className?: string;
}) {
  return (
    <tr className={className}>
      {Array.from({ length: columns }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <Skeleton height={16} width={i === 0 ? '70%' : '50%'} />
        </td>
      ))}
    </tr>
  );
}

/**
 * Table skeleton
 */
export function SkeletonTable({
  rows = 5,
  columns = 4,
  className = '',
}: {
  rows?: number;
  columns?: number;
  className?: string;
}) {
  return (
    <div className={`bg-card border rounded-lg overflow-hidden ${className}`}>
      <table className="w-full">
        <thead className="bg-muted/50 border-b">
          <tr>
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i} className="px-4 py-3 text-left">
                <Skeleton height={14} width={80} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {Array.from({ length: rows }).map((_, i) => (
            <SkeletonTableRow key={i} columns={columns} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * List item skeleton
 */
export function SkeletonListItem({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 p-3 ${className}`}>
      <SkeletonAvatar size={32} />
      <div className="flex-1 space-y-1.5">
        <Skeleton height={14} width="60%" />
        <Skeleton height={12} width="40%" />
      </div>
      <Skeleton height={24} width={60} rounded="sm" />
    </div>
  );
}

/**
 * Stats card skeleton
 */
export function SkeletonStats({ className = '' }: { className?: string }) {
  return (
    <div className={`bg-card border rounded-lg p-4 ${className}`}>
      <Skeleton height={12} width={80} className="mb-2" />
      <Skeleton height={32} width={100} className="mb-1" />
      <Skeleton height={12} width={60} />
    </div>
  );
}

/**
 * Page skeleton with header and content
 */
export function SkeletonPage({
  showSidebar = false,
}: {
  showSidebar?: boolean;
}) {
  return (
    <div className="flex h-full">
      {showSidebar && (
        <div className="w-64 border-r bg-card p-4 space-y-4">
          <Skeleton height={24} width="60%" className="mb-6" />
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton width={20} height={20} rounded="sm" />
              <Skeleton height={16} width="70%" />
            </div>
          ))}
        </div>
      )}
      <div className="flex-1 p-8">
        <div className="mb-8">
          <Skeleton height={32} width={200} className="mb-2" />
          <Skeleton height={16} width={300} />
        </div>
        <div className="grid grid-cols-3 gap-4 mb-8">
          <SkeletonStats />
          <SkeletonStats />
          <SkeletonStats />
        </div>
        <SkeletonTable rows={5} columns={4} />
      </div>
    </div>
  );
}

/**
 * Shimmer animation CSS (add to globals.css)
 */
export const shimmerCSS = `
@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

.animate-shimmer {
  background: linear-gradient(
    90deg,
    hsl(var(--muted)) 25%,
    hsl(var(--muted-foreground) / 0.1) 50%,
    hsl(var(--muted)) 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}
`;

export default Skeleton;

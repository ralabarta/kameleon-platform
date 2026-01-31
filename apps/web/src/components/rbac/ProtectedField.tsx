/**
 * RBAC Component: ProtectedField
 *
 * Conditionally shows/hides form fields based on field-level permissions.
 * Useful for sensitive data like salaries, cost rates, etc.
 */

'use client';

import { ReactNode } from 'react';
import { usePermissions } from '@/lib/permission-context';

interface ProtectedFieldProps {
  /**
   * Entity type (e.g., 'task', 'invoice', 'employee')
   */
  entity: string;

  /**
   * Field name (e.g., 'cost_rate', 'salary')
   */
  field: string;

  /**
   * Access type to check
   * @default 'read'
   */
  action?: 'read' | 'write';

  /**
   * Content to render when access is granted
   */
  children: ReactNode;

  /**
   * Fallback to render when access is denied
   * @default null (hide completely)
   */
  fallback?: ReactNode;

  /**
   * Mask pattern to show instead of actual value
   * If provided, shows this instead of fallback
   * @example "***" or "●●●●"
   */
  mask?: string;
}

/**
 * Protected Field Component
 *
 * @example
 * // Hide field completely if no access
 * <ProtectedField entity="task" field="cost_rate">
 *   <CostRateInput value={task.costRate} />
 * </ProtectedField>
 *
 * @example
 * // Show masked value if no access
 * <ProtectedField entity="employee" field="salary" mask="$●●●,●●●">
 *   <span>{formatCurrency(employee.salary)}</span>
 * </ProtectedField>
 *
 * @example
 * // Check write access
 * <ProtectedField entity="invoice" field="discount" action="write">
 *   <DiscountEditor />
 * </ProtectedField>
 */
export function ProtectedField({
  entity,
  field,
  action = 'read',
  children,
  fallback = null,
  mask,
}: ProtectedFieldProps) {
  const { canAccessField, isSuperAdmin, isLoading } = usePermissions();

  // SuperAdmin can access all fields
  if (isSuperAdmin) {
    return <>{children}</>;
  }

  // While loading, hide protected content
  if (isLoading) {
    return <>{mask ? <span className="text-muted-foreground">{mask}</span> : fallback}</>;
  }

  // Check field access
  const hasAccess = canAccessField(entity, field, action);

  if (!hasAccess) {
    if (mask) {
      return <span className="text-muted-foreground select-none">{mask}</span>;
    }
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Hook for checking field access programmatically
 *
 * @example
 * const canEditSalary = useFieldAccess('employee', 'salary', 'write');
 */
export function useFieldAccess(
  entity: string,
  field: string,
  action: 'read' | 'write' = 'read'
): boolean {
  const { canAccessField, isSuperAdmin } = usePermissions();

  if (isSuperAdmin) return true;
  return canAccessField(entity, field, action);
}

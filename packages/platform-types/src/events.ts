/**
 * Audit Event Schema
 *
 * Defines the structure of audit events emitted throughout the platform.
 * These events are captured by the audit system and stored in the database.
 */

import { z } from 'zod';

/**
 * Base audit event schema
 */
export const AuditEventSchema = z.object({
  tenantId: z.string().uuid(),
  userId: z.string().uuid().nullable(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string().uuid().nullable(),
  before: z.any().nullable(),
  after: z.any().nullable(),
  requestId: z.string(),
  ipAddress: z.string().nullable().optional(),
  userAgent: z.string().nullable().optional(),
  timestamp: z.date().default(() => new Date()),
});

export type AuditEvent = z.infer<typeof AuditEventSchema>;

/**
 * Audit action types
 */
export const AUDIT_ACTIONS = {
  // Role actions
  ROLE_CREATED: 'role.created',
  ROLE_UPDATED: 'role.updated',
  ROLE_DELETED: 'role.deleted',

  // Membership actions
  MEMBERSHIP_INVITED: 'membership.invited',
  MEMBERSHIP_ACTIVATED: 'membership.activated',
  MEMBERSHIP_SUSPENDED: 'membership.suspended',
  MEMBERSHIP_ROLE_CHANGED: 'membership.role_changed',
  MEMBERSHIP_DELETED: 'membership.deleted',

  // Module actions
  MODULE_ENABLED: 'module.enabled',
  MODULE_DISABLED: 'module.disabled',

  // Subscription actions
  SUBSCRIPTION_CREATED: 'subscription.created',
  SUBSCRIPTION_UPDATED: 'subscription.updated',
  SUBSCRIPTION_PLAN_CHANGED: 'subscription.plan_changed',

  // Tenant actions
  TENANT_CREATED: 'tenant.created',
  TENANT_UPDATED: 'tenant.updated',
  TENANT_DELETED: 'tenant.deleted',

  // Permission actions
  PERMISSION_ASSIGNED: 'permission.assigned',
  PERMISSION_REVOKED: 'permission.revoked',
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

/**
 * Entity types that can be audited
 */
export const ENTITY_TYPES = {
  ROLE: 'Role',
  MEMBERSHIP: 'Membership',
  TENANT_MODULE: 'TenantModule',
  SUBSCRIPTION: 'Subscription',
  TENANT: 'Tenant',
  PERMISSION: 'Permission',
  ROLE_PERMISSION: 'RolePermission',
} as const;

export type EntityType = (typeof ENTITY_TYPES)[keyof typeof ENTITY_TYPES];

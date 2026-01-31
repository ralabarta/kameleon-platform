/**
 * Audit Helper
 *
 * Utility functions to emit audit events from API routers.
 * Simplifies audit event creation with consistent formatting.
 */

import { AUDIT_ACTIONS, ENTITY_TYPES, AuditEvent } from '@kameleon/platform-types';
import { auditService } from '../services/audit.service';

/**
 * Request context for audit events
 */
export interface AuditContext {
  tenantId: string;
  userId: string | null;
  requestId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * Create and emit an audit event
 *
 * @param ctx - Request context
 * @param action - Audit action (from AUDIT_ACTIONS)
 * @param entityType - Entity type (from ENTITY_TYPES)
 * @param entityId - Entity ID
 * @param before - State before change
 * @param after - State after change
 */
export async function audit(
  ctx: AuditContext,
  action: string,
  entityType: string,
  entityId: string | null,
  before: any = null,
  after: any = null
): Promise<void> {
  const event: AuditEvent = {
    tenantId: ctx.tenantId,
    userId: ctx.userId,
    action,
    entityType,
    entityId,
    before,
    after,
    requestId: ctx.requestId,
    ipAddress: ctx.ipAddress || null,
    userAgent: ctx.userAgent || null,
    timestamp: new Date(),
  };

  // Write directly to database in development / synchronous mode
  // In production, this would queue to BullMQ
  try {
    await auditService.writeEvent(event);
  } catch (error) {
    console.error('[Audit] Failed to write audit event:', error);
    // Don't throw - audit failures shouldn't break the main operation
  }
}

/**
 * Audit helper for role operations
 */
export const auditRole = {
  async created(ctx: AuditContext, role: any): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.ROLE_CREATED, ENTITY_TYPES.ROLE, role.id, null, {
      name: role.name,
      description: role.description,
    });
  },

  async updated(ctx: AuditContext, roleId: string, before: any, after: any): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.ROLE_UPDATED, ENTITY_TYPES.ROLE, roleId, before, after);
  },

  async deleted(ctx: AuditContext, role: any): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.ROLE_DELETED, ENTITY_TYPES.ROLE, role.id, {
      name: role.name,
    }, null);
  },

  async permissionsAssigned(ctx: AuditContext, roleId: string, permissions: any[]): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.PERMISSION_ASSIGNED, ENTITY_TYPES.ROLE_PERMISSION, roleId, null, {
      permissions: permissions.map((p) => ({ permissionId: p.permissionId, scope: p.scope })),
    });
  },
};

/**
 * Audit helper for membership operations
 */
export const auditMembership = {
  async invited(ctx: AuditContext, membership: any): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.MEMBERSHIP_INVITED, ENTITY_TYPES.MEMBERSHIP, membership.id, null, {
      email: membership.email,
      roleId: membership.roleId,
    });
  },

  async activated(ctx: AuditContext, membershipId: string): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.MEMBERSHIP_ACTIVATED, ENTITY_TYPES.MEMBERSHIP, membershipId, {
      status: 'invited',
    }, {
      status: 'active',
    });
  },

  async suspended(ctx: AuditContext, membershipId: string): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.MEMBERSHIP_SUSPENDED, ENTITY_TYPES.MEMBERSHIP, membershipId, {
      status: 'active',
    }, {
      status: 'suspended',
    });
  },

  async roleChanged(ctx: AuditContext, membershipId: string, oldRoleId: string | null, newRoleId: string): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.MEMBERSHIP_ROLE_CHANGED, ENTITY_TYPES.MEMBERSHIP, membershipId, {
      roleId: oldRoleId,
    }, {
      roleId: newRoleId,
    });
  },

  async deleted(ctx: AuditContext, membership: any): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.MEMBERSHIP_DELETED, ENTITY_TYPES.MEMBERSHIP, membership.id, {
      userId: membership.userId,
      tenantId: membership.tenantId,
      roleId: membership.roleId,
      status: membership.status,
    }, null);
  },
};

/**
 * Audit helper for module operations
 */
export const auditModule = {
  async enabled(ctx: AuditContext, moduleKey: string): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.MODULE_ENABLED, ENTITY_TYPES.TENANT_MODULE, null, null, {
      moduleKey,
    });
  },

  async disabled(ctx: AuditContext, moduleKey: string): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.MODULE_DISABLED, ENTITY_TYPES.TENANT_MODULE, null, {
      moduleKey,
    }, null);
  },
};

/**
 * Audit helper for subscription operations
 */
export const auditSubscription = {
  async planChanged(ctx: AuditContext, subscriptionId: string, oldPlan: string, newPlan: string): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.SUBSCRIPTION_PLAN_CHANGED, ENTITY_TYPES.SUBSCRIPTION, subscriptionId, {
      planKey: oldPlan,
    }, {
      planKey: newPlan,
    });
  },
};

/**
 * Audit helper for tenant operations (SuperAdmin)
 */
export const auditTenant = {
  async created(ctx: AuditContext, tenant: any, adminEmail: string): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.TENANT_CREATED, ENTITY_TYPES.TENANT, tenant.id, null, {
      name: tenant.name,
      slug: tenant.slug,
      adminEmail,
    });
  },

  async updated(ctx: AuditContext, tenantId: string, before: any, after: any): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.TENANT_UPDATED, ENTITY_TYPES.TENANT, tenantId, before, after);
  },

  async deleted(ctx: AuditContext, tenant: any): Promise<void> {
    await audit(ctx, AUDIT_ACTIONS.TENANT_DELETED, ENTITY_TYPES.TENANT, tenant.id, {
      name: tenant.name,
      slug: tenant.slug,
    }, null);
  },
};

/**
 * Audit helper for subscription plan operations (SuperAdmin)
 */
export const auditPlan = {
  async created(ctx: AuditContext, plan: any): Promise<void> {
    await audit(ctx, 'plan.created', 'subscription_plan', plan.id, null, {
      key: plan.key,
      name: plan.name,
      maxUsers: plan.maxUsers,
      maxProjects: plan.maxProjects,
    });
  },

  async updated(ctx: AuditContext, planId: string, before: any, after: any): Promise<void> {
    await audit(ctx, 'plan.updated', 'subscription_plan', planId, before, after);
  },

  async deleted(ctx: AuditContext, plan: any): Promise<void> {
    await audit(ctx, 'plan.deleted', 'subscription_plan', plan.id, {
      key: plan.key,
      name: plan.name,
    }, null);
  },
};

/**
 * Audit helper for platform settings operations (SuperAdmin)
 */
export const auditPlatformSettings = {
  async updated(ctx: AuditContext, settings: any[]): Promise<void> {
    await audit(ctx, 'platform_settings.updated', 'platform_settings', null, null, {
      settingsUpdated: settings.map(s => ({ key: s.key, value: s.value })),
    });
  },
};

/**
 * Re-export constants for convenience
 */
export { AUDIT_ACTIONS, ENTITY_TYPES };

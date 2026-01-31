/**
 * SuperAdmin Router
 *
 * tRPC procedures for global platform administration.
 * All procedures require SuperAdmin privileges.
 */

import { z } from 'zod';
import { router, superAdminProcedure } from '../trpc';
import * as superadminService from '../services/superadmin.service';
import { AuditContext, auditTenant, auditPlan, auditPlatformSettings, auditMembership } from '../helpers/audit.helper';
import { Context } from '../trpc';

// Special tenant ID for platform-level SuperAdmin operations
const PLATFORM_TENANT_ID = '00000000-0000-0000-0000-000000000000';

function getSuperAdminAuditContext(ctx: Context): AuditContext {
  if (!ctx.auth?.user) {
    throw new Error('Missing user context for audit');
  }
  return {
    tenantId: PLATFORM_TENANT_ID, // Special ID for platform-level operations
    userId: ctx.auth.user.id,
    requestId: ctx.requestId,
    ipAddress: ctx.request?.ip || null,
    userAgent: ctx.request?.userAgent || null,
  };
}

/**
 * Zod schemas for input validation
 */

const updatePlatformSettingsSchema = z.object({
  settings: z.array(
    z.object({
      key: z.string(),
      value: z.string(),
      description: z.string().optional(),
    })
  ),
});

const createSubscriptionPlanSchema = z.object({
  key: z.string().min(1).max(50),
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  priceMonthly: z.number().min(0).optional(),
  priceYearly: z.number().min(0).optional(),
  maxUsers: z.number().int().positive(),
  maxProjects: z.number().int().positive(),
  allowedModules: z.array(z.string()),
  features: z.record(z.any()).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

const updateSubscriptionPlanSchema = z.object({
  planId: z.string().uuid(),
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  priceMonthly: z.number().min(0).optional(),
  priceYearly: z.number().min(0).optional(),
  maxUsers: z.number().int().positive().optional(),
  maxProjects: z.number().int().positive().optional(),
  allowedModules: z.array(z.string()).optional(),
  features: z.record(z.any()).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

const deleteSubscriptionPlanSchema = z.object({
  planId: z.string().uuid(),
});

const listTenantsSchema = z.object({
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().min(1).max(500).default(25),
  search: z.string().optional(),
  planId: z.string().uuid().optional(),
  status: z.enum(['active', 'deactivated', 'archived']).optional(),
  includeInactive: z.boolean().optional(),
});

const createTenantSchema = z.object({
  name: z.string().min(1).max(255),
  slug: z.string().min(1).max(63).regex(/^[a-z0-9-]+$/, 'Slug must only contain lowercase letters, numbers, and hyphens'),
  adminName: z.string().min(1).max(255),
  adminEmail: z.string().email(),
  adminPassword: z.string().min(8),
  planId: z.string().uuid(),
});

const updateTenantSchema = z.object({
  tenantId: z.string().uuid(),
  name: z.string().min(1).max(255).optional(),
  slug: z.string().min(1).max(63).optional(),
  mfaRequired: z.boolean().optional(),
  mfaEnforced: z.boolean().optional(),
  planId: z.string().uuid().optional(),
  status: z.enum(['active', 'deactivated', 'archived']).optional(),
  // Admin user updates
  adminName: z.string().min(1).max(255).optional(),
  adminEmail: z.string().email().optional(),
});

const deleteTenantSchema = z.object({
  tenantId: z.string().uuid(),
});

const listUsersSchema = z.object({
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().min(1).max(100).default(25),
  search: z.string().optional(),
  // Filters
  isSuperAdmin: z.boolean().optional(),
  hasMfa: z.boolean().optional(),
  hasMemberships: z.boolean().optional(),
  tenantId: z.string().uuid().optional(),
});

// User Management Schemas
const getUserDetailsSchema = z.object({
  userId: z.string().uuid(),
});

const updateUserSchema = z.object({
  userId: z.string().uuid(),
  name: z.string().min(1).max(255).optional(),
  email: z.string().email().optional(),
  isSuperAdmin: z.boolean().optional(),
});

const setUserStatusSchema = z.object({
  userId: z.string().uuid(),
  status: z.enum(['active', 'suspended']),
});

const assignUserToTenantSchema = z.object({
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
  roleId: z.string().uuid(),
});

const removeUserFromTenantSchema = z.object({
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
});

const deleteMembershipSchema = z.object({
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
});

const updateUserRoleSchema = z.object({
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
  roleId: z.string().uuid(),
});

const listLogsSchema = z.object({
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().min(1).max(100).default(25),
  filters: z.object({
    action: z.string().optional(),
    entityType: z.string().optional(),
    tenantId: z.string().uuid().optional(),
    userId: z.string().uuid().optional(),
    dateFrom: z.date().optional(),
    dateTo: z.date().optional(),
  }).optional(),
});

/**
 * SuperAdmin Router
 */
export const superadminRouter = router({
  /**
   * Get all platform settings
   */
  getPlatformSettings: superAdminProcedure.query(async () => {
    return await superadminService.getPlatformSettings();
  }),

  /**
   * Update platform settings
   */
  updatePlatformSettings: superAdminProcedure
    .input(updatePlatformSettingsSchema)
    .mutation(async ({ input, ctx }) => {
      const result = await superadminService.updatePlatformSettings(input.settings);

      // Audit log
      await auditPlatformSettings.updated(getSuperAdminAuditContext(ctx), input.settings);

      return result;
    }),

  /**
   * List all subscription plans
   */
  listSubscriptionPlans: superAdminProcedure.query(async () => {
    return await superadminService.listSubscriptionPlans();
  }),

  /**
   * Get all subscription plans (alias for listSubscriptionPlans)
   * Used by frontend components
   */
  getSubscriptionPlans: superAdminProcedure.query(async () => {
    return await superadminService.listSubscriptionPlans();
  }),

  /**
   * Create a new subscription plan
   */
  createSubscriptionPlan: superAdminProcedure
    .input(createSubscriptionPlanSchema)
    .mutation(async ({ input, ctx }) => {
      const plan = await superadminService.createSubscriptionPlan(input);

      // Audit log
      await auditPlan.created(getSuperAdminAuditContext(ctx), plan);

      return plan;
    }),

  /**
   * Update a subscription plan
   */
  updateSubscriptionPlan: superAdminProcedure
    .input(updateSubscriptionPlanSchema)
    .mutation(async ({ input, ctx }) => {
      const { planId, ...data } = input;

      // Get before state for audit
      const plans = await superadminService.listSubscriptionPlans();
      const before = plans.find(p => p.id === planId);

      const result = await superadminService.updateSubscriptionPlan(planId, data);

      // Audit log
      if (before) {
        await auditPlan.updated(getSuperAdminAuditContext(ctx), planId, before, result);
      }

      return result;
    }),

  /**
   * Delete a subscription plan
   */
  deleteSubscriptionPlan: superAdminProcedure
    .input(deleteSubscriptionPlanSchema)
    .mutation(async ({ input, ctx }) => {
      // Get before state for audit
      const plans = await superadminService.listSubscriptionPlans();
      const plan = plans.find(p => p.id === input.planId);

      const result = await superadminService.deleteSubscriptionPlan(input.planId);

      // Audit log
      if (plan) {
        await auditPlan.deleted(getSuperAdminAuditContext(ctx), plan);
      }

      return result;
    }),

  /**
   * List all tenants
   */
  listAllTenants: superAdminProcedure
    .input(listTenantsSchema)
    .query(async ({ input }) => {
      return await superadminService.listAllTenants(input);
    }),

  /**
   * Get all tenants (alias for listAllTenants)
   * Used by frontend components
   */
  getTenants: superAdminProcedure
    .input(listTenantsSchema.optional())
    .query(async ({ input }) => {
      return await superadminService.listAllTenants(input || {});
    }),

  /**
   * Get detailed tenant information
   * Includes memberships, modules, settings, and subscription details
   */
  getTenantDetails: superAdminProcedure
    .input(z.object({ tenantId: z.string().uuid() }))
    .query(async ({ input }) => {
      return await superadminService.getTenantDetails(input.tenantId);
    }),

  /**
   * Create a new tenant
   */
  createTenant: superAdminProcedure
    .input(createTenantSchema)
    .mutation(async ({ input, ctx }) => {
      const tenant = await superadminService.createTenant(input);

      // Audit log
      await auditTenant.created(getSuperAdminAuditContext(ctx), tenant, input.adminEmail);

      return tenant;
    }),

  /**
   * Update a tenant
   */
  updateTenant: superAdminProcedure
    .input(updateTenantSchema)
    .mutation(async ({ input, ctx }) => {
      const { tenantId, ...data } = input;

      // Get before state for audit
      const tenantsResult = await superadminService.listAllTenants({ page: 1, pageSize: 1000 });
      const before = tenantsResult.tenants.find(t => t.id === tenantId);

      const result = await superadminService.updateTenant(tenantId, data);

      // Audit log
      if (before) {
        await auditTenant.updated(getSuperAdminAuditContext(ctx), tenantId, before, result);
      }

      return result;
    }),

  /**
   * Delete a tenant
   */
  deleteTenant: superAdminProcedure
    .input(deleteTenantSchema)
    .mutation(async ({ input, ctx }) => {
      // Get before state for audit
      const tenantsResult = await superadminService.listAllTenants({ page: 1, pageSize: 1000 });
      const tenant = tenantsResult.tenants.find(t => t.id === input.tenantId);

      const result = await superadminService.deleteTenant(input.tenantId);

      // Audit log
      if (tenant) {
        await auditTenant.deleted(getSuperAdminAuditContext(ctx), tenant);
      }

      return result;
    }),

  /**
   * Set tenant status (activate, deactivate, archive, unarchive)
   */
  setTenantStatus: superAdminProcedure
    .input(z.object({
      tenantId: z.string().uuid(),
      status: z.enum(['active', 'deactivated', 'archived']),
    }))
    .mutation(async ({ input, ctx }) => {
      const result = await superadminService.setTenantStatus(input.tenantId, input.status);
      
      // Audit log
      await auditPlatformSettings.updated(
        getSuperAdminAuditContext(ctx),
        [{ key: `tenant:${input.tenantId}:status`, value: input.status }]
      );

      return result;
    }),

  /**
   * Check if current user is SuperAdmin
   * 
   * Lightweight check - just returns true if user passes superAdminProcedure.
   * Used by frontend to conditionally show SuperAdmin links.
   */
  isSuperAdmin: superAdminProcedure.query(() => {
    return { isSuperAdmin: true };
  }),

  /**
   * Get dashboard statistics
   */
  getDashboard: superAdminProcedure.query(async () => {
    return await superadminService.getDashboardStats();
  }),

  /**
   * List all users across all tenants
   */
  listAllUsers: superAdminProcedure
    .input(listUsersSchema)
    .query(async ({ input }) => {
      return await superadminService.listAllUsers(input);
    }),

  /**
   * Get detailed user information
   */
  getUserDetails: superAdminProcedure
    .input(getUserDetailsSchema)
    .query(async ({ input }) => {
      return await superadminService.getUserDetails(input.userId);
    }),

  /**
   * Update user information
   */
  updateUser: superAdminProcedure
    .input(updateUserSchema)
    .mutation(async ({ input }) => {
      const { userId, ...data } = input;
      return await superadminService.updateUser(userId, data);
    }),

  /**
   * Set user status (active/inactive)
   */
  setUserStatus: superAdminProcedure
    .input(setUserStatusSchema)
    .mutation(async ({ input }) => {
      return await superadminService.setUserStatus(input.userId, input.status);
    }),

  /**
   * Delete a user permanently
   */
  deleteUser: superAdminProcedure
    .input(z.object({ userId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      return await superadminService.deleteUser(input.userId);
    }),

  /**
   * Assign user to a tenant with a role
   */
  assignUserToTenant: superAdminProcedure
    .input(assignUserToTenantSchema)
    .mutation(async ({ input }) => {
      return await superadminService.assignUserToTenant(input.userId, input.tenantId, input.roleId);
    }),

  /**
   * Remove user from a tenant
   */
  removeUserFromTenant: superAdminProcedure
    .input(removeUserFromTenantSchema)
    .mutation(async ({ input }) => {
      return await superadminService.removeUserFromTenant(input.userId, input.tenantId);
    }),

  /**
   * Hard delete a membership (permanent deletion)
   */
  deleteMembership: superAdminProcedure
    .input(deleteMembershipSchema)
    .mutation(async ({ input, ctx }) => {
      const result = await superadminService.deleteMembership(input.userId, input.tenantId);

      // Audit log
      const auditContext = getSuperAdminAuditContext(ctx);
      await auditMembership.deleted(auditContext, {
        id: result.deletedMembership.userId + '-' + result.deletedMembership.tenantId,
        userId: result.deletedMembership.userId,
        tenantId: result.deletedMembership.tenantId,
        roleId: null,
        status: result.deletedMembership.status,
      });

      return result;
    }),

  /**
   * Update user's role in a tenant
   */
  updateUserRole: superAdminProcedure
    .input(updateUserRoleSchema)
    .mutation(async ({ input }) => {
      return await superadminService.updateUserRole(input.userId, input.tenantId, input.roleId);
    }),

  /**
   * Get all roles for a tenant
   */
  getTenantRoles: superAdminProcedure
    .input(z.object({ tenantId: z.string().uuid() }))
    .query(async ({ input }) => {
      return await superadminService.getTenantRoles(input.tenantId);
    }),

  /**
   * Invite a new user to a tenant
   * Creates user if doesn't exist and sends invitation email
   */
  inviteToTenant: superAdminProcedure
    .input(z.object({
      email: z.string().email(),
      name: z.string().min(1).max(255),
      tenantId: z.string().uuid(),
      roleId: z.string().uuid().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const inviterName = ctx.auth?.user?.name || 'Platform Administrator';
      return await superadminService.inviteUserToTenant({
        ...input,
        inviterName,
      });
    }),

  /**
   * List all audit logs from all tenants
   */
  listAllLogs: superAdminProcedure
    .input(listLogsSchema)
    .query(async ({ input }) => {
      return await superadminService.listAllLogs(input);
    }),

  /**
   * Get distinct log actions for filtering
   */
  getLogActions: superAdminProcedure.query(async () => {
    return await superadminService.getLogActions();
  }),

  /**
   * Get distinct entity types for filtering
   */
  getLogEntityTypes: superAdminProcedure.query(async () => {
    return await superadminService.getLogEntityTypes();
  }),

  /**
   * List tenants (simple alias for logs page)
   */
  listTenants: superAdminProcedure
    .input(listTenantsSchema)
    .query(async ({ input }) => {
      return await superadminService.listAllTenants(input);
    }),

  /**
   * List all permissions from catalog
   */
  listAllPermissions: superAdminProcedure.query(async () => {
    return await superadminService.listAllPermissions();
  }),

  /**
   * Get permission usage statistics across tenants
   */
  getPermissionStats: superAdminProcedure.query(async () => {
    return await superadminService.getPermissionStats();
  }),

  // ================================
  // Platform Module Management
  // ================================

  /**
   * List all platform modules with their status
   */
  listPlatformModules: superAdminProcedure.query(async () => {
    return await superadminService.listPlatformModules();
  }),

  /**
   * Update platform module (enable/disable)
   */
  updatePlatformModule: superAdminProcedure
    .input(z.object({
      moduleKey: z.string(),
      enabled: z.boolean().optional(),
      status: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const result = await superadminService.updatePlatformModule(input.moduleKey, {
        enabled: input.enabled,
        status: input.status,
      });

      // Audit log
      await auditPlatformSettings.updated(
        getSuperAdminAuditContext(ctx),
        [{ key: `module:${input.moduleKey}`, value: String(input.enabled) }]
      );

      return result;
    }),

  /**
   * Check if a module is enabled at platform level
   */
  isModuleEnabled: superAdminProcedure
    .input(z.object({ moduleKey: z.string() }))
    .query(async ({ input }) => {
      return await superadminService.isModuleEnabled(input.moduleKey);
    }),

  // ================================
  // Maintenance Mode
  // ================================

  /**
   * Get current maintenance mode status
   */
  getMaintenanceMode: superAdminProcedure.query(async () => {
    return await superadminService.isMaintenanceMode();
  }),

  /**
   * Toggle platform maintenance mode
   */
  setMaintenanceMode: superAdminProcedure
    .input(z.object({
      enabled: z.boolean(),
      message: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const result = await superadminService.setMaintenanceMode(input.enabled, input.message);

      // Audit log
      await auditPlatformSettings.updated(
        getSuperAdminAuditContext(ctx),
        [{ key: 'maintenance_mode', value: String(input.enabled) }]
      );

      return result;
    }),

  // ================================
  // Roles Management (Tenant-scoped)
  // ================================

  /**
   * Get all roles for a tenant with permissions
   */
  getTenantRolesWithPermissions: superAdminProcedure
    .input(z.object({ tenantId: z.string().uuid() }))
    .query(async ({ input }) => {
      return await superadminService.getTenantRolesWithPermissions(input.tenantId);
    }),

  /**
   * Create a role in a tenant
   */
  createTenantRole: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        name: z.string().min(1).max(100),
        description: z.string().max(500).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { tenantId, ...data } = input;
      return await superadminService.createTenantRole(tenantId, data);
    }),

  /**
   * Update a role in a tenant
   */
  updateTenantRole: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        roleId: z.string().uuid(),
        name: z.string().min(1).max(100).optional(),
        description: z.string().max(500).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { tenantId, roleId, ...data } = input;
      return await superadminService.updateTenantRole(tenantId, roleId, data);
    }),

  /**
   * Delete a role in a tenant
   */
  deleteTenantRole: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        roleId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      return await superadminService.deleteTenantRole(input.tenantId, input.roleId);
    }),

  /**
   * Assign permissions to a role
   */
  assignPermissionsToRole: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        roleId: z.string().uuid(),
        permissions: z.array(
          z.object({
            permissionId: z.string().uuid(),
            scope: z.enum(['all', 'own', 'team']),
          })
        ),
      })
    )
    .mutation(async ({ input }) => {
      return await superadminService.assignPermissionsToRole(
        input.tenantId,
        input.roleId,
        input.permissions
      );
    }),

  // ================================
  // User Groups Management (Tenant-scoped)
  // ================================

  /**
   * List all groups for a tenant
   */
  listTenantGroups: superAdminProcedure
    .input(z.object({ tenantId: z.string().uuid() }))
    .query(async ({ input }) => {
      return await superadminService.listTenantGroups(input.tenantId);
    }),

  /**
   * Get group details with members and roles
   */
  getTenantGroup: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        groupId: z.string().uuid(),
      })
    )
    .query(async ({ input }) => {
      return await superadminService.getTenantGroup(input.tenantId, input.groupId);
    }),

  /**
   * Create a group in a tenant
   */
  createTenantGroup: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        name: z.string().min(1).max(100),
        description: z.string().max(500).optional(),
        color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { tenantId, ...data } = input;
      return await superadminService.createTenantGroup(tenantId, data);
    }),

  /**
   * Update a group
   */
  updateTenantGroup: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        groupId: z.string().uuid(),
        name: z.string().min(1).max(100).optional(),
        description: z.string().max(500).optional(),
        color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { tenantId, groupId, ...data } = input;
      return await superadminService.updateTenantGroup(tenantId, groupId, data);
    }),

  /**
   * Delete a group
   */
  deleteTenantGroup: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        groupId: z.string().uuid(),
      })
    )
    .mutation(async ({ input }) => {
      return await superadminService.deleteTenantGroup(input.tenantId, input.groupId);
    }),

  /**
   * Get tenant members for group assignment
   */
  getTenantMembers: superAdminProcedure
    .input(z.object({ tenantId: z.string().uuid() }))
    .query(async ({ input }) => {
      return await superadminService.getTenantMembers(input.tenantId);
    }),

  /**
   * Add members to a group
   */
  addMembersToGroup: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        groupId: z.string().uuid(),
        userIds: z.array(z.string().uuid()).min(1),
      })
    )
    .mutation(async ({ input }) => {
      return await superadminService.addMembersToGroup(
        input.tenantId,
        input.groupId,
        input.userIds
      );
    }),

  /**
   * Remove members from a group
   */
  removeMembersFromGroup: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        groupId: z.string().uuid(),
        userIds: z.array(z.string().uuid()).min(1),
      })
    )
    .mutation(async ({ input }) => {
      return await superadminService.removeMembersFromGroup(
        input.tenantId,
        input.groupId,
        input.userIds
      );
    }),

  /**
   * Assign roles to a group
   */
  assignRolesToTenantGroup: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        groupId: z.string().uuid(),
        roleIds: z.array(z.string().uuid()).min(1),
      })
    )
    .mutation(async ({ input }) => {
      return await superadminService.assignRolesToGroup(
        input.tenantId,
        input.groupId,
        input.roleIds
      );
    }),

  /**
   * Remove roles from a group
   */
  removeRolesFromTenantGroup: superAdminProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
        groupId: z.string().uuid(),
        roleIds: z.array(z.string().uuid()).min(1),
      })
    )
    .mutation(async ({ input }) => {
      return await superadminService.removeRolesFromGroup(
        input.tenantId,
        input.groupId,
        input.roleIds
      );
    }),

  // ================================
  // Stripe Configuration
  // ================================

  /**
   * Get Stripe settings (masked secrets for display)
   */
  getStripeSettings: superAdminProcedure.query(async () => {
    const { platformSettingsService } = await import('../services/platform-settings.service');
    return await platformSettingsService.getStripeSettingsForDisplay();
  }),

  /**
   * Update Stripe settings
   */
  updateStripeSettings: superAdminProcedure
    .input(
      z.object({
        secretKey: z.string().optional(),
        publishableKey: z.string().optional(),
        webhookSecret: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { platformSettingsService } = await import('../services/platform-settings.service');
      const { billingService } = await import('../services/billing.service');

      const updates: Array<{ key: string; value: string; isSecret?: boolean }> = [];

      if (input.secretKey) {
        updates.push({ key: 'stripe_secret_key', value: input.secretKey, isSecret: true });
      }
      if (input.publishableKey) {
        updates.push({ key: 'stripe_publishable_key', value: input.publishableKey, isSecret: false });
      }
      if (input.webhookSecret) {
        updates.push({ key: 'stripe_webhook_secret', value: input.webhookSecret, isSecret: true });
      }

      await platformSettingsService.setMultiple(updates, 'stripe', ctx.auth?.user?.id);

      // Clear billing cache to force re-initialization
      billingService.clearCache();

      // Audit log
      await auditPlatformSettings.updated(
        getSuperAdminAuditContext(ctx),
        [{ key: 'stripe_configuration', value: 'updated' }]
      );

      return { success: true };
    }),

  /**
   * Test Stripe connection
   */
  testStripeConnection: superAdminProcedure.mutation(async () => {
    const { billingService } = await import('../services/billing.service');
    return await billingService.testConnection();
  }),

  // ================================
  // Admin Permissions Repair
  // ================================

  /**
   * Repair Admin role permissions for a specific tenant
   * Use this to fix tenants where Admin role doesn't have proper permissions
   */
  repairTenantAdminPermissions: superAdminProcedure
    .input(z.object({ tenantId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      return await superadminService.repairTenantAdminPermissions(input.tenantId);
    }),

  /**
   * Repair Admin role permissions for ALL tenants at once
   * Bulk operation for platform-wide fix
   */
  repairAllTenantsAdminPermissions: superAdminProcedure.mutation(async () => {
    return await superadminService.repairAllTenantsAdminPermissions();
  }),
});

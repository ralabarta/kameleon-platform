/**
 * RBAC Router
 *
 * tRPC procedures for Role-Based Access Control management.
 * Handles role CRUD, permission assignment, and permission listing.
 */

import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure, permissionProcedure } from '../trpc';
import { rbacService } from '../services/rbac.service';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import { AuditContext } from '../helpers/audit.helper';
import { Context } from '../trpc';

function getAuditContext(ctx: Context): AuditContext {
  if (!ctx.tenant || !ctx.auth?.user) {
    throw new Error('Missing context for audit');
  }
  return {
    tenantId: ctx.tenant.tenantId,
    userId: ctx.auth.user.id,
    requestId: ctx.requestId,
    ipAddress: ctx.request.ip,
    userAgent: ctx.request.userAgent,
  };
}

/**
 * Zod schemas for input validation
 */
const createRoleSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
});

const updateRoleSchema = z.object({
  roleId: z.string().uuid(),
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
});

const deleteRoleSchema = z.object({
  roleId: z.string().uuid(),
});

const getRoleSchema = z.object({
  roleId: z.string().uuid(),
});

const assignPermissionsSchema = z.object({
  roleId: z.string().uuid(),
  permissions: z.array(
    z.object({
      permissionId: z.string().uuid(),
      scope: z.enum(['all', 'own', 'team']),
    })
  ),
});

/**
 * RBAC Router
 */
export const rbacRouter = router({
  /**
   * Create a new role
   *
   * Requires: platform.role.create permission
   */
  createRole: permissionProcedure(PLATFORM_PERMISSIONS.ROLE_CREATE)
    .input(createRoleSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      try {
        const role = await rbacService.createRole({
          tenantId: ctx.tenant.tenantId,
          name: input.name,
          description: input.description,
          auditContext: getAuditContext(ctx),
        });

        return {
          id: role.id,
          name: role.name,
          description: role.description,
          isSystem: role.isSystem,
          createdAt: role.createdAt,
        };
      } catch (error) {
        if (error instanceof Error && error.message.includes('already exists')) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: error.message,
          });
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create role',
        });
      }
    }),

  /**
   * Update an existing role
   *
   * Requires: platform.role.manage permission
   */
  updateRole: permissionProcedure(PLATFORM_PERMISSIONS.ROLE_MANAGE)
    .input(updateRoleSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      try {
        const role = await rbacService.updateRole({
          roleId: input.roleId,
          tenantId: ctx.tenant.tenantId,
          name: input.name,
          description: input.description,
          auditContext: getAuditContext(ctx),
        });

        return {
          id: role.id,
          name: role.name,
          description: role.description,
          isSystem: role.isSystem,
          updatedAt: role.updatedAt,
        };
      } catch (error) {
        if (error instanceof Error) {
          if (error.message === 'Role not found') {
            throw new TRPCError({
              code: 'NOT_FOUND',
              message: error.message,
            });
          }
          if (error.message.includes('Cannot modify')) {
            throw new TRPCError({
              code: 'FORBIDDEN',
              message: error.message,
            });
          }
          if (error.message.includes('already exists')) {
            throw new TRPCError({
              code: 'CONFLICT',
              message: error.message,
            });
          }
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update role',
        });
      }
    }),

  /**
   * Delete a role
   *
   * Requires: platform.role.delete permission
   */
  deleteRole: permissionProcedure(PLATFORM_PERMISSIONS.ROLE_DELETE)
    .input(deleteRoleSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      try {
        await rbacService.deleteRole(input.roleId, ctx.tenant.tenantId, getAuditContext(ctx));
        return { success: true };
      } catch (error) {
        if (error instanceof Error) {
          if (error.message === 'Role not found') {
            throw new TRPCError({
              code: 'NOT_FOUND',
              message: error.message,
            });
          }
          if (error.message.includes('Cannot delete')) {
            throw new TRPCError({
              code: 'FORBIDDEN',
              message: error.message,
            });
          }
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to delete role',
        });
      }
    }),

  /**
   * List all roles in the tenant
   *
   * Requires: authenticated user (all can view roles)
   */
  listRoles: authedProcedure.query(async ({ ctx }) => {
    if (!ctx.tenant) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Tenant context required',
      });
    }

    const roles = await rbacService.listRoles(ctx.tenant.tenantId);

    return roles.map((role) => ({
      id: role.id,
      name: role.name,
      description: role.description,
      isSystem: role.isSystem,
      createdAt: role.createdAt,
      permissions: role.rolePermissions.map((rp) => ({
        id: rp.permission.id,
        key: rp.permission.key,
        description: rp.permission.description,
        module: rp.permission.module,
        scope: rp.scope,
      })),
    }));
  }),

  /**
   * Get a specific role by ID
   */
  getRole: authedProcedure
    .input(getRoleSchema)
    .query(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      const role = await rbacService.getRole(input.roleId, ctx.tenant.tenantId);

      if (!role) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Role not found',
        });
      }

      return {
        id: role.id,
        name: role.name,
        description: role.description,
        isSystem: role.isSystem,
        createdAt: role.createdAt,
        permissions: role.rolePermissions.map((rp) => ({
          id: rp.permission.id,
          key: rp.permission.key,
          description: rp.permission.description,
          module: rp.permission.module,
          scope: rp.scope,
        })),
      };
    }),

  /**
   * Assign permissions to a role
   *
   * Requires: platform.role.manage permission
   */
  assignPermissions: permissionProcedure(PLATFORM_PERMISSIONS.ROLE_MANAGE)
    .input(assignPermissionsSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      try {
        const role = await rbacService.assignPermissions({
          roleId: input.roleId,
          tenantId: ctx.tenant.tenantId,
          permissions: input.permissions,
          auditContext: getAuditContext(ctx),
        });

        return {
          id: role.id,
          name: role.name,
          permissions: role.rolePermissions.map((rp) => ({
            id: rp.permission.id,
            key: rp.permission.key,
            scope: rp.scope,
          })),
        };
      } catch (error) {
        if (error instanceof Error) {
          if (error.message === 'Role not found') {
            throw new TRPCError({
              code: 'NOT_FOUND',
              message: error.message,
            });
          }
          if (error.message.includes('Cannot modify')) {
            throw new TRPCError({
              code: 'FORBIDDEN',
              message: error.message,
            });
          }
          if (error.message.includes('invalid')) {
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: error.message,
            });
          }
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to assign permissions',
        });
      }
    }),

  /**
   * List all permissions in the catalog
   *
   * Requires: authenticated user (all can view permissions)
   */
  listPermissions: authedProcedure.query(async ({ ctx: _ctx }) => {
    const permissions = await rbacService.listPermissions();

    return permissions.map((p) => ({
      id: p.id,
      key: p.key,
      description: p.description,
      module: p.module,
      scopeSupport: p.scopeSupport,
    }));
  }),

  /**
   * Get permission definitions (static catalog)
   */
  getPermissionDefinitions: authedProcedure.query(() => {
    return rbacService.getPermissionDefinitions();
  }),

  /**
   * Get current user's effective permissions
   *
   * Returns all permissions the authenticated user has in the current tenant context.
   * Includes action permissions, UI permissions, and field permissions.
   * This endpoint is used by the frontend PermissionProvider to cache permissions.
   */
  getMyPermissions: authedProcedure.query(async ({ ctx }) => {
    if (!ctx.tenant) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Tenant context required',
      });
    }

    if (!ctx.auth?.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    // Use the loaded permissions from auth context (already fetched during auth)
    const permissions = ctx.auth.permissions || [];

    // Categorize permissions for frontend
    const actionPermissions: string[] = [];
    const uiPermissions: string[] = [];
    const fieldPermissions: { key: string; scope: string }[] = [];

    for (const perm of permissions) {
      if (perm.key.startsWith('ui.')) {
        uiPermissions.push(perm.key);
      } else if (perm.key.startsWith('field.')) {
        fieldPermissions.push({ key: perm.key, scope: perm.scope });
      } else {
        actionPermissions.push(perm.key);
      }
    }

    return {
      // Raw permissions array for backward compatibility
      permissions: permissions.map((p) => ({
        key: p.key,
        scope: p.scope,
      })),
      // Categorized for easier frontend use
      actionPermissions,
      uiPermissions,
      fieldPermissions,
      // Tenant context
      tenantId: ctx.tenant.tenantId,
      userId: ctx.auth.user.id,
      isSuperAdmin: !!(ctx.auth.user as { superAdmin?: { id: string } }).superAdmin,
    };
  }),
});

/**
 * RBAC Service
 *
 * Business logic for Role-Based Access Control operations.
 * Handles role and permission management within tenant scope.
 */

import { prisma, Prisma as _Prisma } from '@kameleon/db';
import type { Role, Permission, RolePermission } from '@kameleon/db';
import { 
  PLATFORM_PERMISSION_DEFINITIONS, 
  PLATFORM_PERMISSIONS as _PLATFORM_PERMISSIONS,
  type PermissionDefinition 
} from '@kameleon/platform-types';
import { AuditContext, auditRole } from '../helpers/audit.helper';

/**
 * Role with permissions - explicitly typed to ensure all Role fields are accessible
 */
export interface RoleWithPermissions {
  id: string;
  tenantId: string | null;
  name: string;
  description: string | null;
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
  rolePermissions: (RolePermission & {
    permission: Permission;
  })[];
}

/**
 * Create role input
 */
export interface CreateRoleInput {
  tenantId: string;
  name: string;
  description?: string;
  auditContext: AuditContext;
}

/**
 * Update role input
 */
export interface UpdateRoleInput {
  roleId: string;
  tenantId: string;
  name?: string;
  description?: string;
  auditContext: AuditContext;
}

/**
 * Assign permissions input
 */
export interface AssignPermissionsInput {
  roleId: string;
  tenantId: string;
  permissions: {
    permissionId: string;
    scope: 'all' | 'own' | 'team';
  }[];
  auditContext: AuditContext;
}

/**
 * RBAC Service
 */
export const rbacService = {
  /**
   * Create a new role in a tenant
   *
   * @param input - Role creation parameters
   * @param input.tenantId - UUID of the tenant
   * @param input.name - Unique role name within tenant
   * @param input.description - Optional role description
   * @returns The newly created Role
   * @throws {Error} If role name already exists in tenant
   *
   * @example
   * ```typescript
   * const role = await rbacService.createRole({
   *   tenantId: 'uuid',
   *   name: 'Editor',
   *   description: 'Can edit content'
   * });
   * ```
   */
  async createRole(input: CreateRoleInput): Promise<Role> {
    // Check if role name already exists in tenant
    const existingRole = await prisma.role.findFirst({
      where: {
        tenantId: input.tenantId,
        name: input.name,
      },
    });

    if (existingRole) {
      throw new Error(`Role with name "${input.name}" already exists`);
    }

    const role = await prisma.role.create({
      data: {
        tenantId: input.tenantId,
        name: input.name,
        description: input.description,
        isSystem: false,
      },
    });

    // Emit audit event
    await auditRole.created(input.auditContext, role);

    return role;
  },

  /**
   * Update an existing role
   *
   * @param input - Role update parameters
   * @param input.roleId - UUID of the role to update
   * @param input.tenantId - UUID of the tenant (for authorization)
   * @param input.name - New role name (optional)
   * @param input.description - New description (optional)
   * @returns The updated Role
   * @throws {Error} If role not found, is a system role, or name conflicts
   */
  async updateRole(input: UpdateRoleInput): Promise<Role> {
    // Verify role exists and belongs to tenant
    const role = await prisma.role.findFirst({
      where: {
        id: input.roleId,
        tenantId: input.tenantId,
      },
    });

    if (!role) {
      throw new Error('Role not found');
    }

    if (role.isSystem) {
      throw new Error('Cannot modify system roles');
    }

    // Check for name conflicts if name is being updated
    if (input.name && input.name !== role.name) {
      const existingRole = await prisma.role.findFirst({
        where: {
          tenantId: input.tenantId,
          name: input.name,
          id: { not: input.roleId },
        },
      });

      if (existingRole) {
        throw new Error(`Role with name "${input.name}" already exists`);
      }
    }

    const updatedRole = await prisma.role.update({
      where: { id: input.roleId },
      data: {
        name: input.name,
        description: input.description,
      },
    });

    // Emit audit event if changes were made
    if (input.name !== role.name || input.description !== role.description) {
      await auditRole.updated(
        input.auditContext,
        updatedRole.id,
        {
          name: role.name,
          description: role.description,
        },
        {
          name: updatedRole.name,
          description: updatedRole.description,
        }
      );
    }

    return updatedRole;
  },

  /**
   * Delete a role
   *
   * Permanently removes a custom role from the tenant.
   * System roles cannot be deleted.
   *
   * @param roleId - UUID of the role to delete
   * @param tenantId - UUID of the tenant (for authorization)
   * @throws {Error} If role not found, is a system role, or has members
   */
  async deleteRole(roleId: string, tenantId: string, auditContext: AuditContext): Promise<void> {
    // Verify role exists and belongs to tenant
    const role = await prisma.role.findFirst({
      where: {
        id: roleId,
        tenantId: tenantId,
      },
      include: {
        memberships: {
          take: 1,
        },
      },
    });

    if (!role) {
      throw new Error('Role not found');
    }

    if (role.isSystem) {
      throw new Error('Cannot delete system roles');
    }

    // Check if role is in use
    if (role.memberships.length > 0) {
      throw new Error(
        'Cannot delete role that is assigned to members. Remove role assignments first.'
      );
    }

    // Delete role (will cascade delete RolePermissions)
    await prisma.role.delete({
      where: { id: roleId },
    });

    // Emit audit event
    await auditRole.deleted(auditContext, role);
  },

  /**
   * List all roles in a tenant
   *
   * Returns roles sorted by system status (system first) then name.
   * Includes all permissions for each role.
   *
   * @param tenantId - UUID of the tenant
   * @returns Array of roles with their permissions
   */
  async listRoles(tenantId: string): Promise<RoleWithPermissions[]> {
    return prisma.role.findMany({
      where: { tenantId },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
      orderBy: [
        { isSystem: 'desc' }, // System roles first
        { name: 'asc' },
      ],
    });
  },

  /**
   * Get a role by ID
   *
   * @param roleId - UUID of the role
   * @param tenantId - UUID of the tenant (for authorization)
   * @returns Role with permissions or null if not found
   */
  async getRole(roleId: string, tenantId: string): Promise<RoleWithPermissions | null> {
    return prisma.role.findFirst({
      where: {
        id: roleId,
        tenantId: tenantId,
      },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });
  },

  /**
   * Assign permissions to a role
   *
   * Replaces all existing permissions with the provided list.
   */
  async assignPermissions(input: AssignPermissionsInput): Promise<RoleWithPermissions> {
    // Verify role exists and belongs to tenant
    const role = await prisma.role.findFirst({
      where: {
        id: input.roleId,
        tenantId: input.tenantId,
      },
    });

    if (!role) {
      throw new Error('Role not found');
    }

    if (role.isSystem) {
      throw new Error('Cannot modify permissions on system roles');
    }

    // Validate all permission IDs exist
    const permissionIds = input.permissions.map((p) => p.permissionId);
    const existingPermissions = await prisma.permission.findMany({
      where: {
        id: { in: permissionIds },
      },
    });

    if (existingPermissions.length !== permissionIds.length) {
      throw new Error('One or more permission IDs are invalid');
    }

    // Replace permissions in a transaction
    await prisma.$transaction([
      // Delete all existing role permissions
      prisma.rolePermission.deleteMany({
        where: { roleId: input.roleId },
      }),
      // Create new role permissions
      prisma.rolePermission.createMany({
        data: input.permissions.map((p) => ({
          roleId: input.roleId,
          permissionId: p.permissionId,
          scope: p.scope,
        })),
      }),
    ]);

    // Return updated role with permissions
    const updatedRole = await prisma.role.findFirstOrThrow({
      where: { id: input.roleId },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    // Emit audit event
    await auditRole.permissionsAssigned(
      input.auditContext, 
      updatedRole.id, 
      input.permissions
    );

    return updatedRole;
  },

  /**
   * List all permissions in the catalog
   */
  async listPermissions(): Promise<Permission[]> {
    return prisma.permission.findMany({
      orderBy: [
        { module: 'asc' },
        { key: 'asc' },
      ],
    });
  },

  /**
   * Get all permission definitions from the catalog (static)
   */
  getPermissionDefinitions(): PermissionDefinition[] {
    return PLATFORM_PERMISSION_DEFINITIONS;
  },

  /**
   * Seed permissions into database
   *
   * Call this during migration/seed to ensure all platform
   * permissions exist in the database.
   */
  async seedPermissions(): Promise<void> {
    for (const definition of PLATFORM_PERMISSION_DEFINITIONS) {
      await prisma.permission.upsert({
        where: { key: definition.key },
        create: {
          key: definition.key,
          description: definition.description,
          module: definition.module,
          scopeSupport: definition.scopeSupport,
        },
        update: {
          description: definition.description,
          module: definition.module,
          scopeSupport: definition.scopeSupport,
        },
      });
    }
  },

  /**
   * Create default system roles for a new tenant
   */
  async createDefaultRoles(tenantId: string): Promise<void> {
    // Get all permissions for admin role
    const allPermissions = await prisma.permission.findMany();

    // Create Admin role with all permissions
    const adminRole = await prisma.role.upsert({
      where: {
        tenantId_name: {
          tenantId,
          name: 'Admin',
        },
      },
      create: {
        tenantId,
        name: 'Admin',
        description: 'Full access to all features',
        isSystem: true,
      },
      update: {},
    });

    // Assign all permissions to Admin role
    for (const permission of allPermissions) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: adminRole.id,
            permissionId: permission.id,
          },
        },
        create: {
          roleId: adminRole.id,
          permissionId: permission.id,
          scope: 'all',
        },
        update: {},
      });
    }

    // Create Member role with limited permissions
    await prisma.role.upsert({
      where: {
        tenantId_name: {
          tenantId,
          name: 'Member',
        },
      },
      create: {
        tenantId,
        name: 'Member',
        description: 'Basic read access',
        isSystem: true,
      },
      update: {},
    });
  },

  /**
   * Get user permissions for a specific tenant
   *
   * Fetches all permissions granted to a user through their role
   * in the specified tenant.
   */
  async getUserPermissions(
    userId: string,
    tenantId: string
  ): Promise<{ key: string; scope: 'all' | 'own' | 'team' }[]> {
    const membership = await prisma.membership.findFirst({
      where: {
        userId,
        tenantId,
        status: 'active',
      },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    if (!membership || !membership.role) {
      return [];
    }

    return membership.role.rolePermissions.map((rp) => ({
      key: rp.permission.key,
      scope: rp.scope as 'all' | 'own' | 'team',
    }));
  },
};

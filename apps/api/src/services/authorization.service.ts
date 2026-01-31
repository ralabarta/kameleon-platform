/**
 * Authorization Service
 *
 * Unified authorization engine that evaluates permissions based on context.
 * Implements the 3-step check: Action → Scope → Relationship
 *
 * This service is the central point for all authorization decisions.
 */

import { prisma } from '@kameleon/db';
import type { PermissionScope } from '@kameleon/db';
import { permissionRegistryService } from './permission-registry.service';

/**
 * Authorization context for permission evaluation
 */
export interface AuthorizationContext {
  userId: string;
  tenantId: string;
  resourceType?: string;    // e.g., 'project', 'contact', 'task'
  resourceId?: string;      // UUID of the specific resource
  isSuperAdmin: boolean;
}

/**
 * Authorization result
 */
export interface AuthResult {
  allowed: boolean;
  reason?: string;
  scope?: PermissionScope;
}

/**
 * Effective permission with context
 */
export interface EffectivePermission {
  key: string;
  scope: PermissionScope;
  source: 'membership' | 'group' | 'resource';
}

/**
 * Field access definition
 */
export interface FieldAccess {
  field: string;
  canRead: boolean;
  canWrite: boolean;
}

/**
 * Authorization Service
 */
export const authorizationService = {
  /**
   * Evaluate if user has permission in the given context.
   *
   * Implements 3-step authorization:
   * 1. Action check - Does user have the permission?
   * 2. Scope check - Does the scope satisfy the requirement?
   * 3. Relationship check - (Future) Does user have relationship to resource?
   *
   * @param ctx - Authorization context
   * @param permission - Permission key to check
   * @param requiredScope - Minimum scope required (default: 'all')
   */
  async evaluate(
    ctx: AuthorizationContext,
    permission: string,
    requiredScope: PermissionScope = 'all'
  ): Promise<AuthResult> {
    // SuperAdmin bypass
    if (ctx.isSuperAdmin) {
      return { allowed: true, scope: 'all' };
    }

    // Get effective permissions
    const effectivePerms = await this.getEffectivePermissions(ctx);

    // Check for matching permission (with wildcard support)
    const permissionKeys = effectivePerms.map((p) => p.key);
    if (!permissionRegistryService.matchesPermission(permissionKeys, permission)) {
      return {
        allowed: false,
        reason: `Missing permission: ${permission}`,
      };
    }

    // Find the matching permission to check scope
    const matchingPerm = effectivePerms.find(
      (p) => p.key === permission || permissionRegistryService.matchesWildcard(p.key, permission)
    );

    if (!matchingPerm) {
      return {
        allowed: false,
        reason: `Missing permission: ${permission}`,
      };
    }

    // Check scope compatibility
    // Scope hierarchy: 'all' > 'team' > 'own'
    const scopeHierarchy: Record<PermissionScope, number> = {
      all: 3,
      team: 2,
      own: 1,
    };

    const userScopeLevel = scopeHierarchy[matchingPerm.scope];
    const requiredScopeLevel = scopeHierarchy[requiredScope];

    if (userScopeLevel < requiredScopeLevel) {
      return {
        allowed: false,
        reason: `Insufficient scope: has '${matchingPerm.scope}', needs '${requiredScope}'`,
        scope: matchingPerm.scope,
      };
    }

    return {
      allowed: true,
      scope: matchingPerm.scope,
    };
  },

  /**
   * Get all effective permissions for a user in the given context.
   *
   * Combines permissions from:
   * 1. Direct membership role
   * 2. Group role assignments
   * 3. (Future) Resource-specific role
   */
  async getEffectivePermissions(ctx: AuthorizationContext): Promise<EffectivePermission[]> {
    const permissions: EffectivePermission[] = [];

    // 1. Get permissions from direct membership role
    const membership = await prisma.membership.findFirst({
      where: {
        userId: ctx.userId,
        tenantId: ctx.tenantId,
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

    if (membership?.role) {
      for (const rp of membership.role.rolePermissions) {
        permissions.push({
          key: rp.permission.key,
          scope: rp.scope,
          source: 'membership',
        });
      }
    }

    // 2. Get permissions from group roles
    const groupMemberships = await prisma.userGroupMembership.findMany({
      where: {
        userId: ctx.userId,
        group: {
          tenantId: ctx.tenantId,
        },
      },
      include: {
        group: {
          include: {
            roleAssignments: {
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
            },
          },
        },
      },
    });

    for (const gm of groupMemberships) {
      for (const ra of gm.group.roleAssignments) {
        for (const rp of ra.role.rolePermissions) {
          // Only add if not already present with higher scope
          const existing = permissions.find((p) => p.key === rp.permission.key);
          if (!existing) {
            permissions.push({
              key: rp.permission.key,
              scope: rp.scope,
              source: 'group',
            });
          } else if (this.compareScopes(rp.scope, existing.scope) > 0) {
            // Replace with higher scope
            existing.scope = rp.scope;
            existing.source = 'group';
          }
        }
      }
    }

    // 3. (Future) Resource-specific roles would be added here
    // This is where project roles, department roles, etc. would be fetched

    return permissions;
  },

  /**
   * Compare two scopes. Returns:
   * - Positive if a > b
   * - Negative if a < b
   * - Zero if equal
   */
  compareScopes(a: PermissionScope, b: PermissionScope): number {
    const hierarchy: Record<PermissionScope, number> = {
      all: 3,
      team: 2,
      own: 1,
    };
    return hierarchy[a] - hierarchy[b];
  },

  /**
   * Get field access permissions for an entity type.
   *
   * @param ctx - Authorization context
   * @param entityType - Entity type (e.g., 'task', 'invoice', 'employee')
   * @returns Map of field names to read/write access
   */
  async getFieldPermissions(
    ctx: AuthorizationContext,
    entityType: string
  ): Promise<Map<string, FieldAccess>> {
    const fieldAccessMap = new Map<string, FieldAccess>();

    // Get all field permissions for entity
    const fieldPerms = await permissionRegistryService.getFieldPermissionsForEntity(entityType);

    // Get user's effective permissions
    const effectivePerms = await this.getEffectivePermissions(ctx);
    const permissionKeys = effectivePerms.map((p) => p.key);

    for (const fieldPerm of fieldPerms) {
      // Parse field name from key: field.{entity}.{field}.{action}
      // e.g., field.task.cost_rate.read -> cost_rate
      const parts = fieldPerm.key.split('.');
      if (parts.length < 4) continue;

      const fieldName = parts[2];
      const action = parts[3]; // 'read' or 'write'

      // Check if user has this permission
      const hasPermission = permissionRegistryService.matchesPermission(permissionKeys, fieldPerm.key);

      // Get or create field access entry
      let access = fieldAccessMap.get(fieldName);
      if (!access) {
        access = { field: fieldName, canRead: false, canWrite: false };
        fieldAccessMap.set(fieldName, access);
      }

      if (action === 'read' && hasPermission) {
        access.canRead = true;
      } else if (action === 'write' && hasPermission) {
        access.canWrite = true;
      }
    }

    return fieldAccessMap;
  },

  /**
   * Filter sensitive fields from data based on permissions.
   *
   * @param data - Object to filter
   * @param ctx - Authorization context
   * @param entityType - Entity type
   * @param fieldsToCheck - Array of field names to check (if omitted, checks all)
   * @returns Filtered object with sensitive fields removed/masked
   */
  async filterFields<T extends Record<string, unknown>>(
    data: T,
    ctx: AuthorizationContext,
    entityType: string,
    fieldsToCheck?: string[]
  ): Promise<Partial<T>> {
    // SuperAdmin sees everything
    if (ctx.isSuperAdmin) {
      return data;
    }

    const fieldPerms = await this.getFieldPermissions(ctx, entityType);
    const result: Partial<T> = { ...data };

    // If no field permissions defined for this entity, return full data
    if (fieldPerms.size === 0) {
      return result;
    }

    const fields = fieldsToCheck || Object.keys(data);

    for (const field of fields) {
      const access = fieldPerms.get(field);

      // If field has explicit permission check and user can't read it
      if (access && !access.canRead) {
        delete result[field as keyof T];
      }
    }

    return result;
  },

  /**
   * Get UI permissions for the user.
   *
   * @param ctx - Authorization context
   * @returns Array of UI permission keys the user has
   */
  async getUIPermissions(ctx: AuthorizationContext): Promise<string[]> {
    if (ctx.isSuperAdmin) {
      // SuperAdmin has all UI permissions
      const allUIPerms = await permissionRegistryService.getUIPermissions();
      return allUIPerms.map((p) => p.key);
    }

    const effectivePerms = await this.getEffectivePermissions(ctx);

    // Filter to only UI permissions
    return effectivePerms
      .filter((p) => p.key.startsWith('ui.'))
      .map((p) => p.key);
  },

  /**
   * Check if user can view a specific UI element.
   *
   * @param ctx - Authorization context
   * @param uiPermissionKey - UI permission key (e.g., 'ui.form.project.settings.view')
   */
  async canViewUI(ctx: AuthorizationContext, uiPermissionKey: string): Promise<boolean> {
    if (ctx.isSuperAdmin) {
      return true;
    }

    const result = await this.evaluate(ctx, uiPermissionKey);
    return result.allowed;
  },
};

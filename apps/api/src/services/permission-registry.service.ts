/**
 * Permission Registry Service
 *
 * Handles dynamic permission registration from module manifests.
 * Syncs permissions to database on application startup.
 *
 * Industry pattern: Module Permission Registry
 * - Each module declares its permissions in its manifest
 * - Permissions are upserted to DB on startup
 * - Supports wildcard matching for efficient permission checks
 */

import { prisma } from '@kameleon/db';
import {
  PLATFORM_MODULES,
  type ModuleManifest,
} from '@kameleon/platform-types';
import { PLATFORM_PERMISSION_DEFINITIONS } from '@kameleon/platform-types';
import type { Permission, PermissionCategory } from '@kameleon/db';

/**
 * Result of permission sync operation
 */
export interface SyncResult {
  created: number;
  updated: number;
  total: number;
  modules: string[];
}

/**
 * Module permission definition for registration
 */
export interface ModulePermissionDefinition {
  key: string;
  description: string;
  category: 'action' | 'field' | 'ui';
  resourceType?: string;
  scopeSupport: ('all' | 'own' | 'team')[];
  isSystem?: boolean;
  defaultRoles?: string[];
}

/**
 * Extended module manifest with permissions array
 */
export interface ModuleWithPermissions extends Omit<ModuleManifest, 'requiredPermissions'> {
  permissions?: ModulePermissionDefinition[];
  requiredPermissions?: string[];
}

/**
 * Permission Registry Service
 */
export const permissionRegistryService = {
  /**
   * Sync all permissions from platform definitions and module manifests to database.
   * Called on application startup to ensure DB is in sync.
   *
   * @returns Sync result with counts
   */
  async syncAllPermissions(): Promise<SyncResult> {
    let created = 0;
    let updated = 0;
    const modules = new Set<string>();

    // 1. Sync permissions from PLATFORM_PERMISSION_DEFINITIONS (existing system)
    for (const definition of PLATFORM_PERMISSION_DEFINITIONS) {
      const result = await this.upsertPermission({
        key: definition.key,
        description: definition.description,
        category: 'action',
        resourceType: undefined,
        scopeSupport: definition.scopeSupport,
        isSystem: true,
      }, definition.module);

      if (result.created) created++;
      else updated++;
      modules.add(definition.module);
    }

    // 2. Sync permissions from module manifests (future modules)
    for (const module of PLATFORM_MODULES) {
      const moduleWithPerms = module as ModuleWithPermissions;

      if (moduleWithPerms.permissions && moduleWithPerms.permissions.length > 0) {
        for (const perm of moduleWithPerms.permissions) {
          const result = await this.upsertPermission(perm, module.key);

          if (result.created) created++;
          else updated++;
          modules.add(module.key);
        }
      }
    }

    const total = await prisma.permission.count();

    return {
      created,
      updated,
      total,
      modules: Array.from(modules),
    };
  },

  /**
   * Upsert a single permission to database
   */
  async upsertPermission(
    definition: ModulePermissionDefinition,
    moduleKey: string
  ): Promise<{ created: boolean }> {
    const existing = await prisma.permission.findUnique({
      where: { key: definition.key },
    });

    const categoryValue = definition.category as PermissionCategory;

    if (existing) {
      await prisma.permission.update({
        where: { key: definition.key },
        data: {
          description: definition.description,
          module: moduleKey,
          category: categoryValue,
          resourceType: definition.resourceType || null,
          scopeSupport: definition.scopeSupport,
          isSystem: definition.isSystem || false,
        },
      });
      return { created: false };
    }

    await prisma.permission.create({
      data: {
        key: definition.key,
        description: definition.description,
        module: moduleKey,
        category: categoryValue,
        resourceType: definition.resourceType || null,
        scopeSupport: definition.scopeSupport,
        isSystem: definition.isSystem || false,
      },
    });
    return { created: true };
  },

  /**
   * Register permissions for a specific module.
   * Used for dynamic module loading.
   *
   * @param manifest - Module manifest with permissions
   */
  async registerModulePermissions(manifest: ModuleWithPermissions): Promise<void> {
    if (!manifest.permissions || manifest.permissions.length === 0) {
      return;
    }

    for (const perm of manifest.permissions) {
      await this.upsertPermission(perm, manifest.key);
    }

    // Auto-assign to default roles if specified
    for (const perm of manifest.permissions) {
      if (perm.defaultRoles && perm.defaultRoles.length > 0) {
        await this.assignToDefaultRoles(perm.key, perm.defaultRoles);
      }
    }
  },

  /**
   * Assign a permission to default system roles
   */
  async assignToDefaultRoles(permissionKey: string, roleNames: string[]): Promise<void> {
    const permission = await prisma.permission.findUnique({
      where: { key: permissionKey },
    });

    if (!permission) return;

    // Find all system roles with matching names across all tenants
    const systemRoles = await prisma.role.findMany({
      where: {
        isSystem: true,
        name: { in: roleNames },
      },
    });

    for (const role of systemRoles) {
      // Upsert role-permission relationship
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        create: {
          roleId: role.id,
          permissionId: permission.id,
          scope: 'all',
        },
        update: {},
      });
    }
  },

  /**
   * Get all permissions for a module
   *
   * @param moduleKey - Module key (e.g., 'project-management')
   */
  async getModulePermissions(moduleKey: string): Promise<Permission[]> {
    return prisma.permission.findMany({
      where: { module: moduleKey },
      orderBy: { key: 'asc' },
    });
  },

  /**
   * Get permissions by category
   *
   * @param category - 'action', 'field', or 'ui'
   */
  async getPermissionsByCategory(category: PermissionCategory): Promise<Permission[]> {
    return prisma.permission.findMany({
      where: { category },
      orderBy: [{ module: 'asc' }, { key: 'asc' }],
    });
  },

  /**
   * Check if user permissions match a required permission with wildcard support.
   *
   * Supports patterns like:
   * - 'projects.*' matches 'projects.task.create', 'projects.project.view'
   * - 'projects.task.*' matches 'projects.task.create', 'projects.task.update'
   *
   * @param userPermissions - Array of permission keys the user has
   * @param requiredPermission - Permission key to check (may include wildcards)
   * @returns True if user has matching permission
   */
  matchesPermission(userPermissions: string[], requiredPermission: string): boolean {
    // Direct match
    if (userPermissions.includes(requiredPermission)) {
      return true;
    }

    // Wildcard matching
    for (const userPerm of userPermissions) {
      if (this.matchesWildcard(userPerm, requiredPermission)) {
        return true;
      }
    }

    return false;
  },

  /**
   * Check if a permission pattern matches a target permission.
   *
   * @param pattern - Permission pattern (may contain '*')
   * @param target - Target permission key
   * @returns True if pattern matches target
   */
  matchesWildcard(pattern: string, target: string): boolean {
    // No wildcard, direct comparison
    if (!pattern.includes('*')) {
      return pattern === target;
    }

    // Convert pattern to regex
    // 'projects.*' -> /^projects\..+$/
    // 'projects.task.*' -> /^projects\.task\..+$/
    const regexString = '^' + pattern
      .replace(/\./g, '\\.')
      .replace(/\*/g, '.+') + '$';

    const regex = new RegExp(regexString);
    return regex.test(target);
  },

  /**
   * Get all field permissions for an entity type.
   * Used for field-level security filtering.
   *
   * @param entityType - Entity type (e.g., 'task', 'invoice')
   */
  async getFieldPermissionsForEntity(entityType: string): Promise<Permission[]> {
    return prisma.permission.findMany({
      where: {
        category: 'field',
        resourceType: entityType,
      },
      orderBy: { key: 'asc' },
    });
  },

  /**
   * Get all UI permissions.
   * Used for screen/form visibility control.
   */
  async getUIPermissions(): Promise<Permission[]> {
    return prisma.permission.findMany({
      where: { category: 'ui' },
      orderBy: { key: 'asc' },
    });
  },

  /**
   * Delete non-system permissions for a module.
   * Used when a module is fully removed.
   *
   * @param moduleKey - Module key
   */
  async removeModulePermissions(moduleKey: string): Promise<number> {
    const result = await prisma.permission.deleteMany({
      where: {
        module: moduleKey,
        isSystem: false,
      },
    });
    return result.count;
  },
};

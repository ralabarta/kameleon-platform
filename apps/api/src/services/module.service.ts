/**
 * Module Service
 *
 * Business logic for module enablement and management.
 */

import { prisma } from '@kameleon/db';
import {
  PLATFORM_MODULES,
  getModuleByKey,
  isModuleInPlan,
  type ModuleManifest,
} from '@kameleon/platform-types';
import { AuditContext, auditModule } from '../helpers/audit.helper';

/**
 * Enabled module with metadata
 */
export interface EnabledModule {
  key: string;
  name: string;
  description: string;
  icon: string;
  route?: string;
  createdAt: Date;
}

/**
 * Available module (from plan)
 */
export interface AvailableModule extends ModuleManifest {
  isEnabled: boolean;
  isAvailableInPlan: boolean;
}

/**
 * Module service
 */
export const moduleService = {
  /**
   * List all modules available in the tenant's plan
   */
  async listAvailableModules(
    tenantId: string,
    planAllowedModules: string[]
  ): Promise<AvailableModule[]> {
    // Get currently enabled modules
    const enabledModules = await prisma.tenantModule.findMany({
      where: { tenantId },
      select: { moduleKey: true },
    });
    const enabledKeys = new Set(enabledModules.map((m) => m.moduleKey));

    // Map all platform modules with availability info
    return PLATFORM_MODULES.map((module) => ({
      ...module,
      isEnabled: enabledKeys.has(module.key) || module.isCore,
      isAvailableInPlan: module.isCore || planAllowedModules.includes(module.key),
    })).sort((a, b) => a.sortOrder - b.sortOrder);
  },

  /**
   * List enabled modules for a tenant
   */
  async listEnabledModules(tenantId: string): Promise<EnabledModule[]> {
    const enabledModules = await prisma.tenantModule.findMany({
      where: { tenantId },
    });

    // Always include core modules
    const coreModules = PLATFORM_MODULES.filter((m) => m.isCore).map((m) => ({
      key: m.key,
      name: m.name,
      description: m.description,
      icon: m.icon,
      route: m.route,
      createdAt: new Date(0), // Core modules are always enabled
    }));

    const tenantModules = enabledModules.map((tm) => {
      const manifest = getModuleByKey(tm.moduleKey);
      return {
        key: tm.moduleKey,
        name: manifest?.name || tm.moduleKey,
        description: manifest?.description || '',
        icon: manifest?.icon || 'Box',
        route: manifest?.route,
        createdAt: tm.createdAt,
      };
    });

    return [...coreModules, ...tenantModules];
  },

  /**
   * Enable a module for a tenant
   */
  async enableModule(
    tenantId: string,
    moduleKey: string,
    planAllowedModules: string[],
    auditContext: AuditContext
  ): Promise<void> {
    // Validate module exists
    const module = getModuleByKey(moduleKey);
    if (!module) {
      throw new Error(`Module '${moduleKey}' not found`);
    }

    // Core modules cannot be toggled
    if (module.isCore) {
      throw new Error('Core modules are always enabled');
    }

    // Check if module is allowed in plan
    if (!isModuleInPlan(moduleKey, planAllowedModules)) {
      throw new Error(
        `Module '${moduleKey}' is not available in your current plan. Please upgrade.`
      );
    }

    // Check if already enabled
    const existing = await prisma.tenantModule.findFirst({
      where: { tenantId, moduleKey },
    });
    if (existing) {
      throw new Error(`Module '${moduleKey}' is already enabled`);
    }

    // Enable the module
    await prisma.tenantModule.create({
      data: {
        tenantId,
        moduleKey,
        enabled: true,
      },
    });

    // Emit audit event
    await auditModule.enabled(auditContext, moduleKey);
  },

  /**
   * Disable a module for a tenant
   */
  async disableModule(tenantId: string, moduleKey: string, auditContext: AuditContext): Promise<void> {
    // Validate module exists
    const module = getModuleByKey(moduleKey);
    if (!module) {
      throw new Error(`Module '${moduleKey}' not found`);
    }

    // Core modules cannot be disabled
    if (module.isCore) {
      throw new Error('Core modules cannot be disabled');
    }

    // Check if enabled
    const existing = await prisma.tenantModule.findFirst({
      where: { tenantId, moduleKey },
    });
    if (!existing) {
      throw new Error(`Module '${moduleKey}' is not enabled`);
    }

    // Disable the module
    await prisma.tenantModule.delete({
      where: { id: existing.id },
    });

    // Emit audit event
    await auditModule.disabled(auditContext, moduleKey);
  },

  /**
   * Check if a module is enabled for a tenant
   */
  async isModuleEnabled(tenantId: string, moduleKey: string): Promise<boolean> {
    // Core modules are always enabled
    const module = getModuleByKey(moduleKey);
    if (module?.isCore) {
      return true;
    }

    const enabled = await prisma.tenantModule.findFirst({
      where: { tenantId, moduleKey },
    });

    return !!enabled;
  },

  /**
   * Get modules for navigation menu
   *
   * Returns only enabled modules that have routes AND are allowed by the tenant's subscription plan.
   * This ensures tenants only see modules their plan permits.
   */
  async getNavigationModules(tenantId: string): Promise<EnabledModule[]> {
    // Get tenant's subscription to determine allowed modules
    const subscription = await prisma.subscription.findFirst({
      where: { tenantId },
      include: {
        plan: {
          select: { allowedModules: true },
        },
      },
    });

    const planAllowedModules: string[] = subscription?.plan?.allowedModules || [];

    // Get enabled modules from TenantModule table
    const enabledModules = await this.listEnabledModules(tenantId);

    // Filter by:
    // 1. Has a route (navigable)
    // 2. Module is allowed in subscription plan OR is a core module
    return enabledModules.filter((m) => {
      if (!m.route) return false;
      
      // Core modules are always shown
      const manifest = getModuleByKey(m.key);
      if (manifest?.isCore) return true;
      
      // Only show if module is in the plan's allowedModules
      return planAllowedModules.includes(m.key);
    });
  },
};

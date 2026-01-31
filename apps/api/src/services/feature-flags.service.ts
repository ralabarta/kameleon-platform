/**
 * Feature Flags Service
 *
 * Simple feature flag system using Redis/database.
 * Supports tenant-level and global flags.
 */

import { prisma } from '@kameleon/db';
import Redis from 'ioredis';

/**
 * Feature flag configuration
 */
export interface FeatureFlag {
  key: string;
  name: string;
  description: string;
  defaultValue: boolean;
  /** If true, can be overridden per tenant */
  tenantOverridable: boolean;
}

/**
 * Built-in feature flags
 */
export const FEATURE_FLAGS: Record<string, FeatureFlag> = {
  // Module flags
  PROJECTS_MODULE: {
    key: 'projects_module',
    name: 'Projects Module',
    description: 'Enable projects and tasks functionality',
    defaultValue: true,
    tenantOverridable: true,
  },
  REPORTS_MODULE: {
    key: 'reports_module',
    name: 'Reports Module',
    description: 'Enable reporting and analytics',
    defaultValue: true,
    tenantOverridable: true,
  },
  API_ACCESS: {
    key: 'api_access',
    name: 'API Access',
    description: 'Enable REST/GraphQL API access',
    defaultValue: false,
    tenantOverridable: true,
  },

  // Feature flags
  MFA_ENABLED: {
    key: 'mfa_enabled',
    name: 'MFA/2FA',
    description: 'Enable multi-factor authentication',
    defaultValue: false,
    tenantOverridable: true,
  },
  BULK_IMPORT: {
    key: 'bulk_import',
    name: 'Bulk Import',
    description: 'Enable bulk user/data import',
    defaultValue: true,
    tenantOverridable: true,
  },
  AUDIT_EXPORT: {
    key: 'audit_export',
    name: 'Audit Export',
    description: 'Enable audit log CSV export',
    defaultValue: true,
    tenantOverridable: false,
  },

  // Beta features
  BETA_UI: {
    key: 'beta_ui',
    name: 'Beta UI',
    description: 'Enable new beta user interface',
    defaultValue: false,
    tenantOverridable: true,
  },
  REAL_TIME_SYNC: {
    key: 'real_time_sync',
    name: 'Real-time Sync',
    description: 'Enable WebSocket real-time updates',
    defaultValue: false,
    tenantOverridable: true,
  },
};

/**
 * Feature flags service
 */
export class FeatureFlagsService {
  private redis: Redis | null = null;
  private cache = new Map<string, { value: boolean; expiresAt: number }>();
  private cacheTTL = 60000; // 1 minute

  constructor() {
    if (process.env.REDIS_URL) {
      this.redis = new Redis(process.env.REDIS_URL);
    }
  }

  /**
   * Check if feature is enabled globally
   */
  async isEnabled(flagKey: string): Promise<boolean> {
    const flag = FEATURE_FLAGS[flagKey];
    if (!flag) {
      console.warn(`[FeatureFlags] Unknown flag: ${flagKey}`);
      return false;
    }

    // Check cache
    const cacheKey = `global:${flagKey}`;
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    // Check Redis
    if (this.redis) {
      const value = await this.redis.get(`ff:global:${flagKey}`);
      if (value !== null) {
        const enabled = value === 'true';
        this.cache.set(cacheKey, { value: enabled, expiresAt: Date.now() + this.cacheTTL });
        return enabled;
      }
    }

    // Return default
    return flag.defaultValue;
  }

  /**
   * Check if feature is enabled for tenant
   */
  async isEnabledForTenant(flagKey: string, tenantId: string): Promise<boolean> {
    const flag = FEATURE_FLAGS[flagKey];
    if (!flag) {
      console.warn(`[FeatureFlags] Unknown flag: ${flagKey}`);
      return false;
    }

    // Check cache
    const cacheKey = `tenant:${tenantId}:${flagKey}`;
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    // Check tenant override first
    if (flag.tenantOverridable) {
      // Check Redis
      if (this.redis) {
        const value = await this.redis.get(`ff:tenant:${tenantId}:${flagKey}`);
        if (value !== null) {
          const enabled = value === 'true';
          this.cache.set(cacheKey, { value: enabled, expiresAt: Date.now() + this.cacheTTL });
          return enabled;
        }
      }

      // Check database
      const override = await prisma.featureFlag.findFirst({
        where: { tenantId, key: flagKey },
        select: { enabled: true },
      });

      if (override !== null) {
        this.cache.set(cacheKey, { value: override.enabled, expiresAt: Date.now() + this.cacheTTL });
        return override.enabled;
      }
    }

    // Fall back to global
    return this.isEnabled(flagKey);
  }

  /**
   * Set global flag value
   */
  async setGlobalFlag(flagKey: string, enabled: boolean): Promise<void> {
    if (this.redis) {
      await this.redis.set(`ff:global:${flagKey}`, enabled.toString());
    }
    this.cache.delete(`global:${flagKey}`);
  }

  /**
   * Set tenant flag override
   */
  async setTenantFlag(flagKey: string, tenantId: string, enabled: boolean): Promise<void> {
    const flag = FEATURE_FLAGS[flagKey];
    if (!flag?.tenantOverridable) {
      throw new Error(`Flag ${flagKey} is not tenant-overridable`);
    }

    // Update Redis
    if (this.redis) {
      await this.redis.set(`ff:tenant:${tenantId}:${flagKey}`, enabled.toString());
    }

    // Update database
    await prisma.featureFlag.upsert({
      where: {
        tenantId_key: { tenantId, key: flagKey },
      },
      create: { tenantId, key: flagKey, enabled },
      update: { enabled },
    });

    this.cache.delete(`tenant:${tenantId}:${flagKey}`);
  }

  /**
   * Remove tenant override (use global)
   */
  async clearTenantFlag(flagKey: string, tenantId: string): Promise<void> {
    if (this.redis) {
      await this.redis.del(`ff:tenant:${tenantId}:${flagKey}`);
    }

    await prisma.featureFlag.deleteMany({
      where: { tenantId, key: flagKey },
    });

    this.cache.delete(`tenant:${tenantId}:${flagKey}`);
  }

  /**
   * Get all flags for tenant
   */
  async getAllForTenant(tenantId: string): Promise<Array<{
    key: string;
    name: string;
    enabled: boolean;
    isOverridden: boolean;
  }>> {
    const results = [];

    for (const [key, flag] of Object.entries(FEATURE_FLAGS)) {
      const enabled = await this.isEnabledForTenant(key, tenantId);
      const override = await prisma.featureFlag.findFirst({
        where: { tenantId, key },
      });

      results.push({
        key,
        name: flag.name,
        enabled,
        isOverridden: !!override,
      });
    }

    return results;
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }
}

// Singleton
export const featureFlags = new FeatureFlagsService();

export default featureFlags;

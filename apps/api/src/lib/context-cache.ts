/**
 * Context Cache Service
 * 
 * Production-ready in-memory cache for API context data with:
 * - Session validation caching (avoids DB hit per request)
 * - Tenant context caching (tenant + subscription rarely change)
 * - User permissions caching (invalidated on role changes)
 * 
 * Uses a simple TTL-based eviction strategy.
 * For distributed deployments, replace with Redis-based implementation.
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

interface CacheConfig {
  /** Default TTL in milliseconds */
  defaultTTL: number;
  /** Maximum number of entries before cleanup */
  maxEntries: number;
  /** Cleanup interval in milliseconds */
  cleanupInterval: number;
}

const DEFAULT_CONFIG: CacheConfig = {
  defaultTTL: 5 * 60 * 1000, // 5 minutes
  maxEntries: 10000,
  cleanupInterval: 60 * 1000, // 1 minute
};

/**
 * Generic TTL Cache
 */
class TTLCache<T> {
  private cache: Map<string, CacheEntry<T>> = new Map();
  private config: CacheConfig;
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.startCleanup();
  }

  /**
   * Get value from cache
   */
  get(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }

    // Check expiry
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  /**
   * Set value in cache
   */
  set(key: string, data: T, ttl?: number): void {
    const expiresAt = Date.now() + (ttl ?? this.config.defaultTTL);
    this.cache.set(key, { data, expiresAt });

    // Evict oldest if over limit
    if (this.cache.size > this.config.maxEntries) {
      this.evictOldest();
    }
  }

  /**
   * Delete value from cache
   */
  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  /**
   * Delete all entries matching pattern
   */
  deletePattern(pattern: string): number {
    let count = 0;
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
        count++;
      }
    }
    return count;
  }

  /**
   * Clear all entries
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get cache stats
   */
  stats(): { size: number; maxEntries: number } {
    return {
      size: this.cache.size,
      maxEntries: this.config.maxEntries,
    };
  }

  private evictOldest(): void {
    // Simple FIFO eviction - remove first 10% of entries
    const toEvict = Math.floor(this.config.maxEntries * 0.1);
    let evicted = 0;
    
    for (const key of this.cache.keys()) {
      if (evicted >= toEvict) break;
      this.cache.delete(key);
      evicted++;
    }
  }

  private startCleanup(): void {
    this.cleanupTimer = setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of this.cache.entries()) {
        if (now > entry.expiresAt) {
          this.cache.delete(key);
        }
      }
    }, this.config.cleanupInterval);

    // Don't prevent process from exiting
    this.cleanupTimer.unref();
  }

  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
    }
    this.cache.clear();
  }
}

// ============================================
// Cached Types
// ============================================

interface CachedSession {
  userId: string;
  email: string;
  name: string;
}

interface CachedTenant {
  tenantId: string;
  tenantSlug: string;
  plan?: {
    planKey: string;
    maxUsers: number;
    maxProjects: number;
    allowedModules: string[];
  };
}

interface CachedPermissions {
  permissions: Array<{ key: string; scope: 'all' | 'own' | 'team' }>;
}

// ============================================
// Cache Instances
// ============================================

/**
 * Session cache - validates session tokens without DB query
 * TTL: 5 minutes (balances security with performance)
 */
export const sessionCache = new TTLCache<CachedSession>({
  defaultTTL: 5 * 60 * 1000, // 5 minutes
  maxEntries: 10000,
});

/**
 * Tenant cache - stores tenant context by slug
 * TTL: 10 minutes (tenant data rarely changes)
 */
export const tenantCache = new TTLCache<CachedTenant>({
  defaultTTL: 10 * 60 * 1000, // 10 minutes
  maxEntries: 1000,
});

/**
 * Permissions cache - stores user permissions per tenant
 * Key format: `${userId}:${tenantId}`
 * TTL: 5 minutes (must be invalidated on role changes)
 */
export const permissionsCache = new TTLCache<CachedPermissions>({
  defaultTTL: 5 * 60 * 1000, // 5 minutes
  maxEntries: 10000,
});

// ============================================
// Cache Invalidation Helpers
// ============================================

/**
 * Invalidate all caches for a user
 * Call after: logout, password change, role change
 */
export function invalidateUserCaches(userId: string): void {
  // Delete all permission cache entries for this user
  permissionsCache.deletePattern(userId);
}

/**
 * Invalidate session cache for a token
 * Call after: logout, session revocation
 */
export function invalidateSessionCache(token: string): void {
  sessionCache.delete(token);
}

/**
 * Invalidate tenant cache
 * Call after: tenant settings change, subscription change
 */
export function invalidateTenantCache(tenantSlug: string): void {
  tenantCache.delete(tenantSlug);
}

/**
 * Invalidate permissions for a user in a tenant
 * Call after: role assignment change, group membership change
 */
export function invalidatePermissionsCache(userId: string, tenantId: string): void {
  permissionsCache.delete(`${userId}:${tenantId}`);
}

// ============================================
// Export for testing
// ============================================
export { TTLCache };

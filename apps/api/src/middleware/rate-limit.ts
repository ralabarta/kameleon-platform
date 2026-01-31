/**
 * Rate Limiting Middleware
 *
 * Redis-based rate limiting with sliding window algorithm.
 * Provides configurable limits per endpoint and user.
 */

import { Request, Response, NextFunction } from 'express';
import { TRPCError } from '@trpc/server';
import Redis from 'ioredis';
import { logger } from '../lib/logger';

/**
 * Rate limit configuration
 */
export interface RateLimitConfig {
  /** Window size in seconds */
  windowSizeSeconds: number;
  /** Max requests per window */
  maxRequests: number;
  /** Optional prefix for Redis keys */
  keyPrefix?: string;
  /** Whether to include user ID in key */
  perUser?: boolean;
  /** Whether to include tenant ID in key */
  perTenant?: boolean;
}

/**
 * Default rate limit configurations
 */
export const RATE_LIMITS = {
  /** General API limit */
  API: {
    windowSizeSeconds: 60,
    maxRequests: 100,
    keyPrefix: 'rl:api',
    perUser: true,
    perTenant: true,
  } as RateLimitConfig,

  /** Auth endpoints (stricter) */
  AUTH: {
    windowSizeSeconds: 60,
    maxRequests: 10,
    keyPrefix: 'rl:auth',
    perUser: false,
    perTenant: false,
  } as RateLimitConfig,

  /** Login attempts (very strict) */
  LOGIN: {
    windowSizeSeconds: 300, // 5 minutes
    maxRequests: 5,
    keyPrefix: 'rl:login',
    perUser: false,
    perTenant: false,
  } as RateLimitConfig,

  /** Mutations (moderate) */
  MUTATION: {
    windowSizeSeconds: 60,
    maxRequests: 30,
    keyPrefix: 'rl:mutation',
    perUser: true,
    perTenant: true,
  } as RateLimitConfig,

  /** Export operations (strict) */
  EXPORT: {
    windowSizeSeconds: 300,
    maxRequests: 5,
    keyPrefix: 'rl:export',
    perUser: true,
    perTenant: true,
  } as RateLimitConfig,
} as const;

/**
 * Rate limit result
 */
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  retryAfterSeconds?: number;
}

/**
 * Rate limiter class
 */
export class RateLimiter {
  private redis: Redis | null = null;
  private config: RateLimitConfig;

  constructor(config: RateLimitConfig) {
    this.config = config;
  }

  /**
   * Initialize Redis connection
   */
  async init(): Promise<void> {
    if (!process.env.REDIS_URL) {
      logger.warn('REDIS_URL not set, rate limiting disabled');
      return;
    }

    try {
      this.redis = new Redis(process.env.REDIS_URL, {
        maxRetriesPerRequest: 3,
        retryStrategy: (times) => Math.min(times * 100, 3000),
      });

      this.redis.on('error', (err) => {
        logger.error({ err }, 'RateLimiter Redis connection error');
      });
    } catch (error) {
      logger.error({ err: error }, 'Failed to connect to Redis for rate limiting');
    }
  }

  /**
   * Generate rate limit key
   */
  private getKey(identifier: string): string {
    return `${this.config.keyPrefix}:${identifier}`;
  }

  /**
   * Check rate limit using sliding window
   */
  async check(identifier: string): Promise<RateLimitResult> {
    // If Redis not available, allow all requests
    if (!this.redis) {
      return {
        allowed: true,
        remaining: this.config.maxRequests,
        resetAt: new Date(Date.now() + this.config.windowSizeSeconds * 1000),
      };
    }

    const key = this.getKey(identifier);
    const now = Date.now();
    const windowStart = now - this.config.windowSizeSeconds * 1000;

    try {
      // Use Redis transaction for atomic operations
      const pipeline = this.redis.pipeline();

      // Remove old entries outside the window
      pipeline.zremrangebyscore(key, 0, windowStart);

      // Count current entries
      pipeline.zcard(key);

      // Add current request
      pipeline.zadd(key, now.toString(), `${now}-${Math.random()}`);

      // Set expiry on the key
      pipeline.expire(key, this.config.windowSizeSeconds);

      const results = await pipeline.exec();

      if (!results) {
        return { allowed: true, remaining: this.config.maxRequests, resetAt: new Date(now + this.config.windowSizeSeconds * 1000) };
      }

      const currentCount = (results[1]?.[1] as number) || 0;
      const remaining = Math.max(0, this.config.maxRequests - currentCount - 1);
      const resetAt = new Date(now + this.config.windowSizeSeconds * 1000);

      if (currentCount >= this.config.maxRequests) {
        // Rate limited
        const retryAfterSeconds = Math.ceil(this.config.windowSizeSeconds - (now - windowStart) / 1000);
        
        return {
          allowed: false,
          remaining: 0,
          resetAt,
          retryAfterSeconds: Math.max(1, retryAfterSeconds),
        };
      }

      return {
        allowed: true,
        remaining,
        resetAt,
      };
    } catch (error) {
      logger.error({ err: error }, 'Redis error during rate limit check');
      // Fail open on Redis errors
      return {
        allowed: true,
        remaining: this.config.maxRequests,
        resetAt: new Date(now + this.config.windowSizeSeconds * 1000),
      };
    }
  }

  /**
   * Reset rate limit for identifier
   */
  async reset(identifier: string): Promise<void> {
    if (!this.redis) return;

    const key = this.getKey(identifier);
    await this.redis.del(key);
  }

  /**
   * Close Redis connection
   */
  async close(): Promise<void> {
    if (this.redis) {
      await this.redis.quit();
    }
  }
}

/**
 * Express middleware for rate limiting
 */
export function rateLimitMiddleware(config: RateLimitConfig) {
  const limiter = new RateLimiter(config);
  let initialized = false;

  return async (req: Request, res: Response, next: NextFunction) => {
    // Lazy initialization
    if (!initialized) {
      await limiter.init();
      initialized = true;
    }

    // Build identifier
    let identifier = req.ip || 'unknown';
    if (config.perUser && (req as any).user?.id) {
      identifier += `:${(req as any).user.id}`;
    }
    if (config.perTenant && (req as any).tenant?.tenantId) {
      identifier += `:${(req as any).tenant.tenantId}`;
    }

    const result = await limiter.check(identifier);

    // Set rate limit headers
    res.setHeader('X-RateLimit-Limit', config.maxRequests.toString());
    res.setHeader('X-RateLimit-Remaining', result.remaining.toString());
    res.setHeader('X-RateLimit-Reset', Math.floor(result.resetAt.getTime() / 1000).toString());

    if (!result.allowed) {
      res.setHeader('Retry-After', result.retryAfterSeconds?.toString() || '60');
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: `Too many requests. Please try again in ${result.retryAfterSeconds} seconds.`,
          retryAfter: result.retryAfterSeconds,
        },
      });
      return;
    }

    next();
  };
}

/**
 * tRPC rate limit helper
 */
export async function checkRateLimit(
  config: RateLimitConfig,
  ctx: { user?: { id: string }; tenant?: { tenantId: string }; ip?: string }
): Promise<void> {
  const limiter = new RateLimiter(config);
  await limiter.init();

  let identifier = ctx.ip || 'unknown';
  if (config.perUser && ctx.user?.id) {
    identifier += `:${ctx.user.id}`;
  }
  if (config.perTenant && ctx.tenant?.tenantId) {
    identifier += `:${ctx.tenant.tenantId}`;
  }

  const result = await limiter.check(identifier);

  if (!result.allowed) {
    throw new TRPCError({
      code: 'TOO_MANY_REQUESTS',
      message: `Rate limit exceeded. Please try again in ${result.retryAfterSeconds} seconds.`,
    });
  }
}

// Export default instance for general API
export const apiRateLimiter = new RateLimiter(RATE_LIMITS.API);

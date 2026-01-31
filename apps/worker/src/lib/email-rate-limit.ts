/**
 * Email Rate Limiting Service
 *
 * Prevents email spam by limiting emails per recipient.
 */

import Redis from 'ioredis';

/**
 * Email rate limit configuration
 */
interface EmailRateLimitConfig {
  /** Max emails per time window */
  maxEmails: number;
  /** Window size in seconds */
  windowSeconds: number;
  /** Key prefix */
  keyPrefix: string;
}

/**
 * Rate limit presets
 */
export const EMAIL_RATE_LIMITS = {
  /** Per recipient limits */
  PER_RECIPIENT: {
    maxEmails: 5,
    windowSeconds: 3600, // 1 hour
    keyPrefix: 'email:recipient',
  } as EmailRateLimitConfig,

  /** Per tenant limits */
  PER_TENANT: {
    maxEmails: 100,
    windowSeconds: 3600, // 1 hour
    keyPrefix: 'email:tenant',
  } as EmailRateLimitConfig,

  /** Global limits */
  GLOBAL: {
    maxEmails: 1000,
    windowSeconds: 3600, // 1 hour
    keyPrefix: 'email:global',
  } as EmailRateLimitConfig,

  /** Password reset limits (stricter) */
  PASSWORD_RESET: {
    maxEmails: 3,
    windowSeconds: 3600, // 1 hour
    keyPrefix: 'email:pwreset',
  } as EmailRateLimitConfig,
};

/**
 * Email rate limiter
 */
export class EmailRateLimiter {
  private redis: Redis | null = null;

  async init(): Promise<void> {
    if (!process.env.REDIS_URL) {
      console.warn('[EmailRateLimiter] REDIS_URL not set, rate limiting disabled');
      return;
    }

    this.redis = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 3,
    });
  }

  /**
   * Check if email can be sent
   */
  async canSendEmail(
    identifier: string,
    config: EmailRateLimitConfig = EMAIL_RATE_LIMITS.PER_RECIPIENT
  ): Promise<{
    allowed: boolean;
    remaining: number;
    resetAt: Date;
  }> {
    // If Redis not available, allow all
    if (!this.redis) {
      return {
        allowed: true,
        remaining: config.maxEmails,
        resetAt: new Date(Date.now() + config.windowSeconds * 1000),
      };
    }

    const key = `${config.keyPrefix}:${identifier}`;
    const now = Date.now();
    const windowStart = now - config.windowSeconds * 1000;

    try {
      const pipeline = this.redis.pipeline();

      // Remove old entries
      pipeline.zremrangebyscore(key, 0, windowStart);
      // Count current entries
      pipeline.zcard(key);
      // Set TTL
      pipeline.expire(key, config.windowSeconds);

      const results = await pipeline.exec();
      const currentCount = (results?.[1]?.[1] as number) || 0;

      const resetAt = new Date(now + config.windowSeconds * 1000);

      if (currentCount >= config.maxEmails) {
        return {
          allowed: false,
          remaining: 0,
          resetAt,
        };
      }

      return {
        allowed: true,
        remaining: config.maxEmails - currentCount - 1,
        resetAt,
      };
    } catch (error) {
      console.error('[EmailRateLimiter] Error checking rate limit:', error);
      // Fail open
      return {
        allowed: true,
        remaining: config.maxEmails,
        resetAt: new Date(now + config.windowSeconds * 1000),
      };
    }
  }

  /**
   * Record email sent
   */
  async recordEmailSent(
    identifier: string,
    config: EmailRateLimitConfig = EMAIL_RATE_LIMITS.PER_RECIPIENT
  ): Promise<void> {
    if (!this.redis) return;

    const key = `${config.keyPrefix}:${identifier}`;
    const now = Date.now();

    try {
      await this.redis.zadd(key, now.toString(), `${now}-${Math.random()}`);
      await this.redis.expire(key, config.windowSeconds);
    } catch (error) {
      console.error('[EmailRateLimiter] Error recording email:', error);
    }
  }

  /**
   * Check and record in one operation
   */
  async checkAndRecord(
    identifier: string,
    config: EmailRateLimitConfig = EMAIL_RATE_LIMITS.PER_RECIPIENT
  ): Promise<{
    allowed: boolean;
    remaining: number;
    resetAt: Date;
  }> {
    const result = await this.canSendEmail(identifier, config);

    if (result.allowed) {
      await this.recordEmailSent(identifier, config);
    }

    return result;
  }

  /**
   * Get current usage
   */
  async getUsage(
    identifier: string,
    config: EmailRateLimitConfig = EMAIL_RATE_LIMITS.PER_RECIPIENT
  ): Promise<{
    used: number;
    limit: number;
    remaining: number;
  }> {
    if (!this.redis) {
      return { used: 0, limit: config.maxEmails, remaining: config.maxEmails };
    }

    const key = `${config.keyPrefix}:${identifier}`;
    const now = Date.now();
    const windowStart = now - config.windowSeconds * 1000;

    try {
      await this.redis.zremrangebyscore(key, 0, windowStart);
      const used = await this.redis.zcard(key);

      return {
        used,
        limit: config.maxEmails,
        remaining: Math.max(0, config.maxEmails - used),
      };
    } catch (error) {
      console.error('[EmailRateLimiter] Error getting usage:', error);
      return { used: 0, limit: config.maxEmails, remaining: config.maxEmails };
    }
  }

  async close(): Promise<void> {
    if (this.redis) {
      await this.redis.quit();
    }
  }
}

// Singleton instance
let emailRateLimiter: EmailRateLimiter | null = null;

export async function getEmailRateLimiter(): Promise<EmailRateLimiter> {
  if (!emailRateLimiter) {
    emailRateLimiter = new EmailRateLimiter();
    await emailRateLimiter.init();
  }
  return emailRateLimiter;
}

export default EmailRateLimiter;

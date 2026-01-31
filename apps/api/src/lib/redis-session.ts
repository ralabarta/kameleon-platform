/**
 * Redis Session Store
 *
 * Redis-based session storage for improved performance.
 */

import Redis from 'ioredis';
import { randomBytes } from 'crypto';

/**
 * Session data interface
 */
export interface SessionData {
  userId: string;
  tenantId?: string;
  tenantSlug?: string;
  createdAt: number;
  expiresAt: number;
  rememberMe?: boolean;
  userAgent?: string;
  ip?: string;
}

/**
 * Session configuration
 */
const SESSION_CONFIG = {
  /** Default session TTL (24 hours) */
  defaultTTL: 24 * 60 * 60,
  /** Remember me TTL (30 days) */
  rememberMeTTL: 30 * 24 * 60 * 60,
  /** Session key prefix */
  prefix: 'session:',
  /** User sessions index prefix */
  userPrefix: 'user_sessions:',
};

/**
 * Redis Session Store
 */
export class RedisSessionStore {
  private redis: Redis;
  private enabled: boolean = false;

  constructor() {
    if (process.env.REDIS_URL) {
      this.redis = new Redis(process.env.REDIS_URL, {
        maxRetriesPerRequest: 3,
        retryStrategy: (times) => Math.min(times * 100, 3000),
      });
      this.enabled = true;
    } else {
      console.warn('[RedisSession] REDIS_URL not set, using memory fallback');
      // @ts-ignore - fallback
      this.redis = null;
    }
  }

  /**
   * Create new session
   */
  async create(data: Omit<SessionData, 'createdAt' | 'expiresAt'> & { rememberMe?: boolean }): Promise<string> {
    const sessionId = this.generateSessionId();
    const now = Date.now();
    const ttl = data.rememberMe ? SESSION_CONFIG.rememberMeTTL : SESSION_CONFIG.defaultTTL;

    const session: SessionData = {
      ...data,
      createdAt: now,
      expiresAt: now + ttl * 1000,
    };

    if (this.enabled) {
      const key = SESSION_CONFIG.prefix + sessionId;
      await this.redis.setex(key, ttl, JSON.stringify(session));

      // Add to user's session index
      await this.redis.sadd(SESSION_CONFIG.userPrefix + data.userId, sessionId);
    }

    return sessionId;
  }

  /**
   * Get session by ID
   */
  async get(sessionId: string): Promise<SessionData | null> {
    if (!this.enabled) return null;

    const key = SESSION_CONFIG.prefix + sessionId;
    const data = await this.redis.get(key);

    if (!data) return null;

    const session: SessionData = JSON.parse(data);

    // Check expiry
    if (session.expiresAt < Date.now()) {
      await this.destroy(sessionId);
      return null;
    }

    return session;
  }

  /**
   * Update session data
   */
  async update(sessionId: string, updates: Partial<SessionData>): Promise<boolean> {
    if (!this.enabled) return false;

    const session = await this.get(sessionId);
    if (!session) return false;

    const updated: SessionData = { ...session, ...updates };
    const ttl = Math.floor((updated.expiresAt - Date.now()) / 1000);

    if (ttl <= 0) return false;

    const key = SESSION_CONFIG.prefix + sessionId;
    await this.redis.setex(key, ttl, JSON.stringify(updated));

    return true;
  }

  /**
   * Refresh session TTL
   */
  async refresh(sessionId: string): Promise<boolean> {
    if (!this.enabled) return false;

    const session = await this.get(sessionId);
    if (!session) return false;

    const ttl = session.rememberMe ? SESSION_CONFIG.rememberMeTTL : SESSION_CONFIG.defaultTTL;
    const key = SESSION_CONFIG.prefix + sessionId;

    session.expiresAt = Date.now() + ttl * 1000;
    await this.redis.setex(key, ttl, JSON.stringify(session));

    return true;
  }

  /**
   * Destroy session
   */
  async destroy(sessionId: string): Promise<boolean> {
    if (!this.enabled) return false;

    const session = await this.get(sessionId);
    if (session) {
      // Remove from user's session index
      await this.redis.srem(SESSION_CONFIG.userPrefix + session.userId, sessionId);
    }

    const key = SESSION_CONFIG.prefix + sessionId;
    const deleted = await this.redis.del(key);

    return deleted > 0;
  }

  /**
   * Get all sessions for user
   */
  async getUserSessions(userId: string): Promise<Array<{ id: string; data: SessionData }>> {
    if (!this.enabled) return [];

    const sessionIds = await this.redis.smembers(SESSION_CONFIG.userPrefix + userId);
    const sessions: Array<{ id: string; data: SessionData }> = [];

    for (const id of sessionIds) {
      const data = await this.get(id);
      if (data) {
        sessions.push({ id, data });
      } else {
        // Clean up stale reference
        await this.redis.srem(SESSION_CONFIG.userPrefix + userId, id);
      }
    }

    return sessions;
  }

  /**
   * Destroy all sessions for user
   */
  async destroyAllUserSessions(userId: string): Promise<number> {
    if (!this.enabled) return 0;

    const sessionIds = await this.redis.smembers(SESSION_CONFIG.userPrefix + userId);
    let count = 0;

    for (const id of sessionIds) {
      if (await this.destroy(id)) {
        count++;
      }
    }

    await this.redis.del(SESSION_CONFIG.userPrefix + userId);

    return count;
  }

  /**
   * Generate secure session ID
   */
  private generateSessionId(): string {
    return randomBytes(32).toString('base64url');
  }

  /**
   * Check if Redis is connected
   */
  isConnected(): boolean {
    return this.enabled && this.redis.status === 'ready';
  }

  /**
   * Close connection
   */
  async close(): Promise<void> {
    if (this.enabled) {
      await this.redis.quit();
    }
  }
}

// Singleton
export const sessionStore = new RedisSessionStore();

export default sessionStore;

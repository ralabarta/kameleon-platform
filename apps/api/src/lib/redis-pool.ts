/**
 * Redis Connection Pool
 *
 * Configurable Redis connection pooling with health checks.
 */

import Redis from 'ioredis';
import { logger } from './logger';

/**
 * Pool configuration
 */
export interface RedisPoolConfig {
  /** Redis URL */
  url?: string;
  /** Pool size */
  poolSize?: number;
  /** Connection timeout (ms) */
  connectTimeout?: number;
  /** Max retries */
  maxRetries?: number;
  /** Keep alive interval (ms) */
  keepAlive?: number;
  /** Enable TLS */
  tls?: boolean;
}

/**
 * Default configuration
 */
const DEFAULT_CONFIG: Required<RedisPoolConfig> = {
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  poolSize: 10,
  connectTimeout: 5000,
  maxRetries: 3,
  keepAlive: 30000,
  tls: process.env.NODE_ENV === 'production',
};

/**
 * Redis connection pool
 */
export class RedisPool {
  private connections: Redis[] = [];
  private currentIndex = 0;
  private config: Required<RedisPoolConfig>;
  private initialized = false;

  constructor(config: RedisPoolConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Initialize connection pool
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    logger.info({ poolSize: this.config.poolSize }, 'Initializing Redis connection pool');

    for (let i = 0; i < this.config.poolSize; i++) {
      const connection = this.createConnection(i);
      this.connections.push(connection);
    }

    // Wait for all connections to be ready
    await Promise.all(
      this.connections.map(
        (conn) =>
          new Promise<void>((resolve, reject) => {
            if (conn.status === 'ready') {
              resolve();
              return;
            }

            const timeout = setTimeout(() => {
              reject(new Error('Connection timeout'));
            }, this.config.connectTimeout);

            conn.once('ready', () => {
              clearTimeout(timeout);
              resolve();
            });

            conn.once('error', (err) => {
              clearTimeout(timeout);
              reject(err);
            });
          })
      )
    );

    this.initialized = true;
    logger.info('Redis pool initialized successfully');
  }

  /**
   * Create a Redis connection
   */
  private createConnection(index: number): Redis {
    const options: {
      maxRetriesPerRequest: number;
      connectTimeout: number;
      keepAlive: number;
      enableReadyCheck: boolean;
      retryStrategy: (times: number) => number | null;
      tls?: object;
    } = {
      maxRetriesPerRequest: this.config.maxRetries,
      connectTimeout: this.config.connectTimeout,
      keepAlive: this.config.keepAlive,
      enableReadyCheck: true,
      retryStrategy: (times: number) => {
        if (times > this.config.maxRetries) {
          logger.error({ connectionIndex: index }, 'Redis connection max retries exceeded');
          return null;
        }
        return Math.min(times * 100, 3000);
      },
    };

    if (this.config.tls) {
      options.tls = {};
    }

    const connection = new Redis(this.config.url, options);

    connection.on('error', (err) => {
      logger.error({ connectionIndex: index, err: err.message }, 'Redis connection error');
    });

    connection.on('reconnecting', () => {
      logger.info({ connectionIndex: index }, 'Redis connection reconnecting');
    });

    return connection;
  }

  /**
   * Get a connection from the pool (round-robin)
   */
  getConnection(): Redis {
    if (!this.initialized || this.connections.length === 0) {
      throw new Error('Redis pool not initialized');
    }

    const conn = this.connections[this.currentIndex];
    this.currentIndex = (this.currentIndex + 1) % this.connections.length;
    return conn;
  }

  /**
   * Execute command on pool
   */
  async execute<T>(
    command: (redis: Redis) => Promise<T>
  ): Promise<T> {
    const conn = this.getConnection();
    return command(conn);
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<{
    healthy: boolean;
    activeConnections: number;
    totalConnections: number;
  }> {
    let activeCount = 0;

    for (const conn of this.connections) {
      try {
        await conn.ping();
        activeCount++;
      } catch {
        // Connection not healthy
      }
    }

    return {
      healthy: activeCount > 0,
      activeConnections: activeCount,
      totalConnections: this.connections.length,
    };
  }

  /**
   * Get pool stats
   */
  getStats(): {
    poolSize: number;
    connectedCount: number;
    disconnectedCount: number;
  } {
    let connectedCount = 0;
    let disconnectedCount = 0;

    for (const conn of this.connections) {
      if (conn.status === 'ready') {
        connectedCount++;
      } else {
        disconnectedCount++;
      }
    }

    return {
      poolSize: this.connections.length,
      connectedCount,
      disconnectedCount,
    };
  }

  /**
   * Close all connections
   */
  async close(): Promise<void> {
    logger.info('Closing Redis pool...');

    await Promise.all(
      this.connections.map((conn) => conn.quit())
    );

    this.connections = [];
    this.initialized = false;
    logger.info('Redis pool closed');
  }
}

// Singleton instance
let pool: RedisPool | null = null;

export function getRedisPool(): RedisPool {
  if (!pool) {
    pool = new RedisPool();
  }
  return pool;
}

export async function initializeRedisPool(): Promise<RedisPool> {
  const p = getRedisPool();
  await p.initialize();
  return p;
}

export default RedisPool;

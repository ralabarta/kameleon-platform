/**
 * Redis Connection
 *
 * Shared Redis connection for BullMQ.
 */

import Redis from 'ioredis';
import { config } from '../config';

// Create Redis connection - ioredis handles URL parsing automatically
export const redisConnection = typeof config.redis === 'string'
  ? new Redis(config.redis, {
      maxRetriesPerRequest: null, // Required for BullMQ
    })
  : new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      db: config.redis.db,
      maxRetriesPerRequest: null, // Required for BullMQ
    });

redisConnection.on('connect', () => {
  console.log('[Redis] Connected');
});

redisConnection.on('error', (err) => {
  console.error('[Redis] Error:', err);
});

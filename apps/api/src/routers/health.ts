/**
 * Health Check Router
 *
 * Provides comprehensive health check endpoints for load balancers,
 * Kubernetes probes, and monitoring systems.
 *
 * @module health
 *
 * @example
 * ```typescript
 * // Liveness probe (k8s)
 * GET /trpc/health.live
 *
 * // Readiness probe (k8s)
 * GET /trpc/health.ready
 *
 * // Detailed health status
 * GET /trpc/health.check
 *
 * // Component-specific checks
 * GET /trpc/health.detailed
 * ```
 */

import { router, publicProcedure } from '../trpc';
import { prisma } from '@kameleon/db';
import { logger } from '../lib/logger';

/**
 * Health status response for basic checks
 */
export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  version: string;
  uptime: number;
  checks: {
    database: ComponentHealth;
    redis?: ComponentHealth;
  };
}

/**
 * Component health status
 */
interface ComponentHealth {
  status: 'up' | 'down' | 'degraded';
  latencyMs?: number;
  message?: string;
}

/**
 * Detailed health response with all components
 */
export interface DetailedHealthStatus extends HealthStatus {
  system: {
    nodeVersion: string;
    platform: string;
    arch: string;
    cpuUsage: number;
    memoryUsage: {
      heapUsed: number;
      heapTotal: number;
      external: number;
      rss: number;
    };
  };
  services: {
    database: ComponentHealth & { connectionPool?: { active: number; idle: number } };
    redis: ComponentHealth;
    queue: ComponentHealth;
  };
  environment: {
    nodeEnv: string;
    logLevel: string;
    rateLimiting: boolean;
  };
}

const startTime = Date.now();

/**
 * Check database connectivity and measure latency
 *
 * @returns Component health status with latency measurement
 *
 * @example
 * ```typescript
 * const dbHealth = await checkDatabase();
 * // { status: 'up', latencyMs: 5, message: 'PostgreSQL connected' }
 * ```
 */
async function checkDatabase(): Promise<ComponentHealth> {
  const start = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      status: 'up',
      latencyMs: Date.now() - start,
      message: 'PostgreSQL connected',
    };
  } catch (error) {
    logger.error({ error }, 'Database health check failed');
    return {
      status: 'down',
      latencyMs: Date.now() - start,
      message: error instanceof Error ? error.message : 'Connection failed',
    };
  }
}

/**
 * Check Redis connectivity
 *
 * @returns Component health status or undefined if Redis is not configured
 */
async function checkRedis(): Promise<ComponentHealth> {
  if (!process.env.REDIS_URL) {
    return {
      status: 'down',
      message: 'Redis not configured',
    };
  }

  const start = Date.now();
  try {
    const { Redis } = await import('ioredis');
    const redis = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      lazyConnect: true,
    });

    await redis.connect();
    await redis.ping();
    await redis.quit();

    return {
      status: 'up',
      latencyMs: Date.now() - start,
      message: 'Redis connected',
    };
  } catch (error) {
    logger.warn({ error }, 'Redis health check failed');
    return {
      status: 'down',
      latencyMs: Date.now() - start,
      message: error instanceof Error ? error.message : 'Connection failed',
    };
  }
}

/**
 * Check BullMQ connection status
 */
async function checkQueue(): Promise<ComponentHealth> {
  if (!process.env.REDIS_URL) {
    return {
      status: 'down',
      message: 'Queue not configured (requires Redis)',
    };
  }

  // Queue health is tied to Redis health
  const redisHealth = await checkRedis();
  if (redisHealth.status === 'up') {
    return {
      status: 'up',
      message: 'BullMQ ready',
    };
  }

  return {
    status: 'down',
    message: 'Queue unavailable (Redis down)',
  };
}

/**
 * Get system metrics
 */
function getSystemMetrics() {
  const memUsage = process.memoryUsage();
  const cpuUsage = process.cpuUsage();
  const cpuPercent = ((cpuUsage.user + cpuUsage.system) / 1000000) / process.uptime() * 100;

  return {
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
    cpuUsage: Math.round(cpuPercent * 100) / 100,
    memoryUsage: {
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
      external: Math.round(memUsage.external / 1024 / 1024),
      rss: Math.round(memUsage.rss / 1024 / 1024),
    },
  };
}

/**
 * Health Check Router
 *
 * Provides multiple endpoints for different health check scenarios:
 * - `live`: Basic liveness check for load balancers
 * - `ready`: Readiness check for traffic acceptance
 * - `check`: Standard health status with key dependencies
 * - `detailed`: Comprehensive status with all components and system metrics
 */
export const healthRouter = router({
  /**
   * Liveness probe
   *
   * Returns 200 if the server process is running.
   * Used by Kubernetes liveness probes.
   *
   * @returns Simple 'ok' status
   *
   * @example
   * ```json
   * { "status": "ok" }
   * ```
   */
  live: publicProcedure.query(() => {
    return { status: 'ok' };
  }),

  /**
   * Readiness probe
   *
   * Returns 200 only if the service is ready to accept traffic.
   * Checks database connectivity before accepting requests.
   *
   * @throws Error if database is not accessible
   *
   * @example
   * ```json
   * { "status": "ready" }
   * ```
   */
  ready: publicProcedure.query(async () => {
    const dbCheck = await checkDatabase();

    if (dbCheck.status === 'down') {
      throw new Error('Database not ready');
    }

    return { status: 'ready' };
  }),

  /**
   * Standard health check
   *
   * Returns comprehensive health status including database and Redis.
   * Used by monitoring systems for basic health information.
   *
   * @returns Health status with component checks
   */
  check: publicProcedure.query(async (): Promise<HealthStatus> => {
    const [dbCheck, redisCheck] = await Promise.all([
      checkDatabase(),
      checkRedis(),
    ]);

    const allHealthy = dbCheck.status === 'up' && redisCheck.status === 'up';
    const anyDown = dbCheck.status === 'down';

    return {
      status: anyDown ? 'unhealthy' : allHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '0.1.0',
      uptime: Math.floor((Date.now() - startTime) / 1000),
      checks: {
        database: dbCheck,
        redis: redisCheck,
      },
    };
  }),

  /**
   * Detailed health check
   *
   * Returns comprehensive health status with:
   * - All service component statuses
   * - System metrics (CPU, memory)
   * - Environment configuration
   *
   * Used by monitoring dashboards for deep observability.
   *
   * @returns Detailed health status with system metrics
   */
  detailed: publicProcedure.query(async (): Promise<DetailedHealthStatus> => {
    const [dbCheck, redisCheck, queueCheck] = await Promise.all([
      checkDatabase(),
      checkRedis(),
      checkQueue(),
    ]);

    const allHealthy =
      dbCheck.status === 'up' &&
      (redisCheck.status === 'up' || !process.env.REDIS_URL);
    const anyDown = dbCheck.status === 'down';

    return {
      status: anyDown ? 'unhealthy' : allHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '0.1.0',
      uptime: Math.floor((Date.now() - startTime) / 1000),
      checks: {
        database: dbCheck,
        redis: redisCheck,
      },
      system: getSystemMetrics(),
      services: {
        database: dbCheck,
        redis: redisCheck,
        queue: queueCheck,
      },
      environment: {
        nodeEnv: process.env.NODE_ENV || 'development',
        logLevel: process.env.LOG_LEVEL || 'info',
        rateLimiting: process.env.ENABLE_RATE_LIMITING === 'true',
      },
    };
  }),

  /**
   * Simple ping endpoint
   *
   * Ultra-lightweight endpoint for basic connectivity testing.
   *
   * @returns Pong with timestamp
   */
  ping: publicProcedure.query(() => {
    return { pong: true, timestamp: Date.now() };
  }),

  /**
   * Maintenance status endpoint
   *
   * Returns platform maintenance mode status and disabled modules.
   * This is a public endpoint that doesn't require authentication.
   * Used by the frontend to show maintenance banners and disable menu items.
   *
   * @returns Maintenance status with disabled modules list
   */
  maintenanceStatus: publicProcedure.query(async () => {
    try {
      // Get platform maintenance mode
      const maintenanceSettings = await prisma.platformSettings.findMany({
        where: {
          key: { in: ['maintenance_mode', 'maintenance_message'] },
        },
      });

      const maintenanceMode = maintenanceSettings.find((s) => s.key === 'maintenance_mode')?.value === 'true';
      const maintenanceMessage = maintenanceSettings.find((s) => s.key === 'maintenance_message')?.value || null;

      // Get disabled modules
      const disabledModules = await prisma.platformModule.findMany({
        where: { enabled: false },
        select: { moduleKey: true },
      });

      return {
        platformMaintenance: maintenanceMode,
        maintenanceMessage,
        disabledModules: disabledModules.map((m) => m.moduleKey),
      };
    } catch (error) {
      // If tables don't exist yet (migration pending), return safe defaults
      logger.warn({ error }, 'Maintenance status check failed, returning defaults');
      return {
        platformMaintenance: false,
        maintenanceMessage: null,
        disabledModules: [],
      };
    }
  }),
});

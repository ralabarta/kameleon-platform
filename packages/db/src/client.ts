/**
 * Prisma Client Configuration
 *
 * Configured with:
 * - Connection pooling
 * - Retry logic for transient failures
 * - Slow query logging
 * - Health checks
 * - Graceful shutdown
 */

import { PrismaClient, Prisma } from '@prisma/client';
import { tenantMiddleware } from './tenant-middleware';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const isDev = process.env.NODE_ENV === 'development';
const isTest = process.env.NODE_ENV === 'test';

/**
 * Retry configuration for database operations
 */
const RETRY_CONFIG = {
  maxRetries: 3,
  baseDelayMs: 100,
  maxDelayMs: 2000,
  retryableErrors: [
    'P1001', // Connection error
    'P1002', // Connection timed out
    'P1008', // Operations timed out
    'P1017', // Server closed connection
    'P2024', // Timed out fetching connection from pool
  ],
};

/**
 * Calculate exponential backoff delay
 */
function getRetryDelay(attempt: number): number {
  const delay = Math.min(
    RETRY_CONFIG.baseDelayMs * Math.pow(2, attempt),
    RETRY_CONFIG.maxDelayMs
  );
  // Add jitter
  return delay + Math.random() * 100;
}

/**
 * Check if error is retryable
 */
function isRetryableError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return RETRY_CONFIG.retryableErrors.includes(error.code);
  }
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return true;
  }
  if (error instanceof Error) {
    // Network-related errors
    return (
      error.message.includes('connect ECONNREFUSED') ||
      error.message.includes('connect ETIMEDOUT') ||
      error.message.includes('connection') ||
      error.message.includes('ENOTFOUND')
    );
  }
  return false;
}

/**
 * Sleep helper
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Execute database operation with retry
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  context?: string
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= RETRY_CONFIG.maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      if (!isRetryableError(error)) {
        throw error;
      }

      if (attempt < RETRY_CONFIG.maxRetries) {
        const delay = getRetryDelay(attempt);
        // eslint-disable-next-line no-console
        console.warn(
          `[Database] Retrying ${context || 'operation'} (attempt ${attempt + 1}/${RETRY_CONFIG.maxRetries}) after ${delay}ms`,
          { error: error instanceof Error ? error.message : error }
        );
        await sleep(delay);
      }
    }
  }

  throw lastError;
}

/**
 * Create Prisma client with configuration
 */
function createPrismaClient(): PrismaClient {
  const client = new PrismaClient({
    log: isDev
      ? ['query', 'error', 'warn']
      : isTest
      ? ['error']
      : ['error', 'warn'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  });

  // Add slow query logging middleware in development
  if (isDev) {
    client.$use(async (params, next) => {
      const before = Date.now();
      const result = await next(params);
      const after = Date.now();
      const duration = after - before;

      if (duration > 1000) {
        // eslint-disable-next-line no-console
        console.warn(
          `[Prisma] Slow query detected: ${params.model}.${params.action} took ${duration}ms`
        );
      }

      return result;
    });
  }

  // Add tenant middleware for automatic tenant_id filtering and injection
  // This is CRITICAL for multi-tenant data isolation
  client.$use(tenantMiddleware);

  return client;
}

/**
 * Prisma client instance
 */
export const prisma = globalForPrisma.prisma ?? createPrismaClient();

// Use global instance in development to prevent hot reload issues
if (isDev || isTest) {
  globalForPrisma.prisma = prisma;
}

/**
 * Health check with retry
 */
export async function checkDatabaseHealth(): Promise<{
  healthy: boolean;
  latencyMs?: number;
  error?: string;
}> {
  const start = Date.now();

  try {
    await withRetry(
      () => prisma.$queryRaw`SELECT 1`,
      'health check'
    );
    return {
      healthy: true,
      latencyMs: Date.now() - start,
    };
  } catch (error) {
    return {
      healthy: false,
      latencyMs: Date.now() - start,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Execute a transaction with retry
 */
export async function withTransaction<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
  options?: {
    maxWait?: number;
    timeout?: number;
  }
): Promise<T> {
  return withRetry(
    () =>
      prisma.$transaction(fn, {
        maxWait: options?.maxWait ?? 5000,
        timeout: options?.timeout ?? 10000,
      }),
    'transaction'
  );
}

/**
 * Graceful shutdown
 */
async function handleShutdown(): Promise<void> {
  // eslint-disable-next-line no-console
  console.log('[Database] Shutting down connection pool...');
  await prisma.$disconnect();
  // eslint-disable-next-line no-console
  console.log('[Database] Disconnected.');
}

// Handle various termination signals
process.on('beforeExit', handleShutdown);

if (!isTest) {
  process.on('SIGINT', async () => {
    await handleShutdown();
    process.exit(0);
  });
  process.on('SIGTERM', async () => {
    await handleShutdown();
    process.exit(0);
  });
}

export default prisma;

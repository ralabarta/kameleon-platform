/**
 * Background Worker
 *
 * Processes background jobs using BullMQ with:
 * - Graceful shutdown (waits for in-flight jobs)
 * - Multiple worker support
 * - Health monitoring
 */

import dotenv from 'dotenv';
import { notificationsWorker } from './processors/notifications';
import { config } from './config';
import { QUEUE_NAMES } from './queues/queue-config';
import { getDeadLetterStats } from './queues/dead-letter';
import { getNotificationQueueStats } from './queues/notifications';

// Load environment variables
dotenv.config();

/**
 * Worker registry for graceful shutdown
 */
const workers = [
  { name: 'notifications', worker: notificationsWorker },
];

/**
 * Shutdown state
 */
let isShuttingDown = false;
let shutdownTimeout: NodeJS.Timeout | null = null;

/**
 * Print startup banner
 */
function printBanner(): void {
  console.log('');
  console.log('='.repeat(60));
  console.log('🔧 Kameleon Platform Worker');
  console.log('='.repeat(60));
  console.log('');
  console.log(`📊 Environment: ${config.environment}`);
  console.log(`📮 Email Provider: ${config.email.provider}`);
  console.log(`🔴 Redis: ${config.redis.host}:${config.redis.port}`);
  console.log(`⚙️  Concurrency: ${config.workerConcurrency}`);
  console.log('');
  console.log('📋 Registered Queues:');
  Object.entries(QUEUE_NAMES).forEach(([key, name]) => {
    console.log(`   • ${key}: ${name}`);
  });
  console.log('');
  console.log('👷 Active Workers:');
  workers.forEach(({ name }) => {
    console.log(`   • ${name}`);
  });
  console.log('');
  console.log('='.repeat(60));
  console.log('');
  console.log('✅ Worker started and listening for jobs...');
  console.log('');
}

/**
 * Graceful shutdown handler
 *
 * Waits for in-flight jobs to complete before exiting.
 * Forces exit after timeout.
 */
async function gracefulShutdown(signal: string): Promise<void> {
  if (isShuttingDown) {
    console.log('[Worker] Shutdown already in progress...');
    return;
  }

  isShuttingDown = true;
  const shutdownStart = Date.now();
  const maxWaitTime = 30000; // 30 seconds max wait

  console.log('');
  console.log(`[Worker] Received ${signal}, initiating graceful shutdown...`);

  // Set forced exit timeout
  shutdownTimeout = setTimeout(() => {
    console.error('[Worker] Shutdown timeout exceeded, forcing exit!');
    process.exit(1);
  }, maxWaitTime);

  try {
    // Wait for all workers to finish in-flight jobs
    console.log('[Worker] Waiting for in-flight jobs to complete...');

    const closePromises = workers.map(async ({ name, worker }) => {
      console.log(`[Worker] Closing ${name} worker...`);
      await worker.close();
      console.log(`[Worker] ${name} worker closed`);
    });

    await Promise.all(closePromises);

    const shutdownTime = Date.now() - shutdownStart;
    console.log(`[Worker] Graceful shutdown complete in ${shutdownTime}ms`);

    // Clear the forced exit timeout
    if (shutdownTimeout) {
      clearTimeout(shutdownTimeout);
    }

    process.exit(0);
  } catch (error) {
    console.error('[Worker] Error during shutdown:', error);
    process.exit(1);
  }
}

/**
 * Health check function
 */
export async function getWorkerHealth(): Promise<{
  status: 'healthy' | 'degraded' | 'unhealthy';
  workers: Array<{ name: string; running: boolean }>;
  queues: {
    notifications: Awaited<ReturnType<typeof getNotificationQueueStats>>;
    deadLetter: Awaited<ReturnType<typeof getDeadLetterStats>>;
  };
}> {
  const [notificationStats, deadLetterStats] = await Promise.all([
    getNotificationQueueStats(),
    getDeadLetterStats(),
  ]);

  const workerStatuses = workers.map(({ name, worker }) => ({
    name,
    running: worker.isRunning(),
  }));

  const allWorkersRunning = workerStatuses.every((w) => w.running);
  const hasHighFailureRate =
    notificationStats.failed > 0 &&
    notificationStats.failed / (notificationStats.completed + notificationStats.failed) > 0.1;
  const hasTooManyDeadLetters = deadLetterStats.total > 100;

  let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
  if (!allWorkersRunning) {
    status = 'unhealthy';
  } else if (hasHighFailureRate || hasTooManyDeadLetters) {
    status = 'degraded';
  }

  return {
    status,
    workers: workerStatuses,
    queues: {
      notifications: notificationStats,
      deadLetter: deadLetterStats,
    },
  };
}

// Initialize
printBanner();

// Register shutdown handlers
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('[Worker] Uncaught exception:', error);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Worker] Unhandled rejection at:', promise, 'reason:', reason);
});

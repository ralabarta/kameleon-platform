/**
 * Queue Configuration
 *
 * Centralized configuration for all BullMQ queues with:
 * - Environment-namespaced queue names
 * - Dead letter queue support
 * - Concurrency limits
 * - Job retention policies
 */

import { QueueOptions, WorkerOptions, JobsOptions } from 'bullmq';
import { config } from '../config';

/**
 * Get environment prefix for queue names
 * 
 * Prevents queue name collisions across environments.
 */
const getQueuePrefix = (): string => {
  const env = config.environment;
  return env === 'production' ? 'prod' : env === 'staging' ? 'stg' : 'dev';
};

/**
 * Create namespaced queue name
 *
 * Format: {env}-{queueName}
 * Examples: prod-notifications, dev-audit, stg-reports
 */
export const getQueueName = (baseName: string): string => {
  return `${getQueuePrefix()}-${baseName}`;
};

/**
 * Queue names used in the application
 */
export const QUEUE_NAMES = {
  NOTIFICATIONS: getQueueName('notifications'),
  AUDIT: getQueueName('audit'),
  REPORTS: getQueueName('reports'),
  DEAD_LETTER: getQueueName('dead-letter'),
} as const;

/**
 * Default job options for all queues
 */
export const DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 2000, // 2 seconds initial delay
  },
  removeOnComplete: {
    age: 24 * 3600, // 24 hours
    count: 1000,    // Keep last 1000 completed jobs
  },
  removeOnFail: {
    age: 7 * 24 * 3600, // 7 days
    count: 500,         // Keep last 500 failed jobs
  },
};

/**
 * Default queue options
 */
export const DEFAULT_QUEUE_OPTIONS: Partial<QueueOptions> = {
  defaultJobOptions: DEFAULT_JOB_OPTIONS,
};

/**
 * Default worker options with concurrency limits
 */
export const DEFAULT_WORKER_OPTIONS: Partial<WorkerOptions> = {
  concurrency: config.workerConcurrency,
  limiter: {
    max: 100,      // Max 100 jobs
    duration: 1000, // Per second
  },
  lockDuration: 30000, // 30 seconds lock
  stalledInterval: 30000, // Check for stalled jobs every 30 seconds
  maxStalledCount: 3, // Retry stalled jobs 3 times before failing
};

/**
 * High priority worker options (for critical jobs)
 */
export const HIGH_PRIORITY_WORKER_OPTIONS: Partial<WorkerOptions> = {
  ...DEFAULT_WORKER_OPTIONS,
  concurrency: Math.min(10, config.workerConcurrency * 2),
  limiter: {
    max: 200,
    duration: 1000,
  },
};

/**
 * Low priority worker options (for background tasks)
 */
export const LOW_PRIORITY_WORKER_OPTIONS: Partial<WorkerOptions> = {
  ...DEFAULT_WORKER_OPTIONS,
  concurrency: Math.max(2, Math.floor(config.workerConcurrency / 2)),
  limiter: {
    max: 50,
    duration: 1000,
  },
};

/**
 * Job priority levels
 */
export const JOB_PRIORITY = {
  CRITICAL: 1,
  HIGH: 2,
  NORMAL: 5,
  LOW: 10,
} as const;

/**
 * Queue health check thresholds
 */
export const QUEUE_HEALTH_THRESHOLDS = {
  MAX_WAITING: 1000,     // Alert if > 1000 waiting jobs
  MAX_ACTIVE: 100,       // Alert if > 100 active jobs
  MAX_FAILED_RATE: 0.1,  // Alert if > 10% failure rate
} as const;

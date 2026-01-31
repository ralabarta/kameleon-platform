/**
 * Dead Letter Queue
 *
 * Handles permanently failed jobs for analysis and manual retry.
 */

import { Queue, Job } from 'bullmq';
import { z } from 'zod';
import { redisConnection } from '../lib/redis';
import { QUEUE_NAMES, DEFAULT_QUEUE_OPTIONS } from './queue-config';

/**
 * Dead letter job payload schema
 */
export const DeadLetterJobSchema = z.object({
  originalQueue: z.string(),
  originalJobId: z.string(),
  originalJobName: z.string(),
  originalData: z.any(),
  failReason: z.string(),
  failedAt: z.date(),
  attemptsMade: z.number(),
  stackTrace: z.string().optional(),
  tenantId: z.string().uuid().optional(),
});

export type DeadLetterJob = z.infer<typeof DeadLetterJobSchema>;

/**
 * Dead Letter Queue
 *
 * Jobs that have exhausted all retry attempts are moved here
 * for manual inspection and potential retry.
 */
export const deadLetterQueue = new Queue<DeadLetterJob>(QUEUE_NAMES.DEAD_LETTER, {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: {
      age: 30 * 24 * 3600, // Keep for 30 days
      count: 10000,        // Keep up to 10,000 dead letters
    },
    removeOnFail: false, // Never auto-remove from DLQ
  },
});

/**
 * Move a failed job to the dead letter queue
 *
 * @param job - The failed job
 * @param error - The error that caused the failure
 */
export async function moveToDeadLetter(
  job: Job<any>,
  error: Error
): Promise<void> {
  const deadLetterData: DeadLetterJob = {
    originalQueue: job.queueName,
    originalJobId: job.id || 'unknown',
    originalJobName: job.name,
    originalData: job.data,
    failReason: error.message,
    failedAt: new Date(),
    attemptsMade: job.attemptsMade,
    stackTrace: error.stack,
    tenantId: job.data?.tenantId,
  };

  await deadLetterQueue.add(
    'dead-letter',
    deadLetterData,
    {
      jobId: `dlq-${job.queueName}-${job.id}-${Date.now()}`,
    }
  );

  console.error('[DeadLetter] Job moved to dead letter queue', {
    queue: job.queueName,
    jobId: job.id,
    jobName: job.name,
    reason: error.message,
  });
}

/**
 * Get dead letter queue statistics
 */
export async function getDeadLetterStats(): Promise<{
  total: number;
  byQueue: Record<string, number>;
  oldest: Date | null;
  newest: Date | null;
}> {
  const jobs = await deadLetterQueue.getJobs(['waiting', 'completed'], 0, 10000);

  const byQueue: Record<string, number> = {};
  let oldest: Date | null = null;
  let newest: Date | null = null;

  for (const job of jobs) {
    const queue = job.data.originalQueue;
    byQueue[queue] = (byQueue[queue] || 0) + 1;

    const failedAt = new Date(job.data.failedAt);
    if (!oldest || failedAt < oldest) oldest = failedAt;
    if (!newest || failedAt > newest) newest = failedAt;
  }

  return {
    total: jobs.length,
    byQueue,
    oldest,
    newest,
  };
}

/**
 * Retry a dead letter job
 *
 * Moves job back to its original queue for reprocessing.
 */
export async function retryDeadLetter(deadLetterJobId: string): Promise<boolean> {
  const job = await deadLetterQueue.getJob(deadLetterJobId);

  if (!job) {
    console.warn('[DeadLetter] Job not found:', deadLetterJobId);
    return false;
  }

  // Get reference to original queue
  const originalQueue = new Queue(job.data.originalQueue, {
    connection: redisConnection,
  });

  // Re-add to original queue
  await originalQueue.add(
    job.data.originalJobName,
    job.data.originalData,
    {
      jobId: `retry-${job.data.originalJobId}-${Date.now()}`,
    }
  );

  // Remove from dead letter queue
  await job.remove();

  console.log('[DeadLetter] Job retried', {
    originalQueue: job.data.originalQueue,
    originalJobId: job.data.originalJobId,
  });

  return true;
}

/**
 * Purge old dead letter jobs
 *
 * Removes jobs older than the specified days.
 */
export async function purgeOldDeadLetters(olderThanDays: number = 30): Promise<number> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

  const jobs = await deadLetterQueue.getJobs(['waiting', 'completed'], 0, 10000);
  let purgedCount = 0;

  for (const job of jobs) {
    const failedAt = new Date(job.data.failedAt);
    if (failedAt < cutoffDate) {
      await job.remove();
      purgedCount++;
    }
  }

  console.log(`[DeadLetter] Purged ${purgedCount} jobs older than ${olderThanDays} days`);
  return purgedCount;
}

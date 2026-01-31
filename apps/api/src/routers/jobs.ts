/**
 * Jobs Router
 *
 * tRPC procedures for job status and queue management.
 */

import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure, permissionProcedure } from '../trpc';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import { Queue } from 'bullmq';
import Redis from 'ioredis';

// Redis connection for job queries
let redis: Redis | null = null;

function getRedis(): Redis {
  if (!redis && process.env.REDIS_URL) {
    redis = new Redis(process.env.REDIS_URL);
  }
  if (!redis) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Redis not configured',
    });
  }
  return redis;
}

/**
 * Job status response
 */
export interface JobStatus {
  id: string;
  name: string;
  queue: string;
  state: string;
  progress: number;
  attemptsMade: number;
  maxAttempts: number;
  createdAt: Date | null;
  processedAt: Date | null;
  completedAt: Date | null;
  failedReason?: string;
  data?: unknown;
}

/**
 * Queue stats response
 */
export interface QueueStats {
  name: string;
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
  paused: boolean;
}

/**
 * Get job status from any queue
 */
async function getJobStatus(queueName: string, jobId: string): Promise<JobStatus | null> {
  const connection = getRedis();
  const queue = new Queue(queueName, { connection });

  try {
    const job = await queue.getJob(jobId);
    if (!job) return null;

    const state = await job.getState();

    return {
      id: job.id || '',
      name: job.name,
      queue: queueName,
      state,
      progress: typeof job.progress === 'number' ? job.progress : 0,
      attemptsMade: job.attemptsMade,
      maxAttempts: job.opts.attempts || 1,
      createdAt: job.timestamp ? new Date(job.timestamp) : null,
      processedAt: job.processedOn ? new Date(job.processedOn) : null,
      completedAt: job.finishedOn ? new Date(job.finishedOn) : null,
      failedReason: job.failedReason,
      data: job.data,
    };
  } finally {
    await queue.close();
  }
}

/**
 * Get queue statistics
 */
async function getQueueStats(queueName: string): Promise<QueueStats> {
  const connection = getRedis();
  const queue = new Queue(queueName, { connection });

  try {
    const [waiting, active, completed, failed, delayed, isPaused] = await Promise.all([
      queue.getWaitingCount(),
      queue.getActiveCount(),
      queue.getCompletedCount(),
      queue.getFailedCount(),
      queue.getDelayedCount(),
      queue.isPaused(),
    ]);

    return {
      name: queueName,
      waiting,
      active,
      completed,
      failed,
      delayed,
      paused: isPaused,
    };
  } finally {
    await queue.close();
  }
}

/**
 * Jobs Router
 */
export const jobsRouter = router({
  /**
   * Get job status by ID
   */
  getStatus: authedProcedure
    .input(
      z.object({
        queueName: z.string(),
        jobId: z.string(),
      })
    )
    .query(async ({ input }) => {
      const status = await getJobStatus(input.queueName, input.jobId);

      if (!status) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Job not found',
        });
      }

      return status;
    }),

  /**
   * Get queue statistics
   *
   * Requires admin permission
   */
  getQueueStats: permissionProcedure(PLATFORM_PERMISSIONS.AUDIT_VIEW)
    .input(
      z.object({
        queueName: z.string(),
      })
    )
    .query(async ({ input }) => {
      return getQueueStats(input.queueName);
    }),

  /**
   * List all queues with stats
   *
   * Requires admin permission
   */
  listQueues: permissionProcedure(PLATFORM_PERMISSIONS.AUDIT_VIEW).query(async () => {
    // Get prefix based on environment
    const env = (process.env.NODE_ENV || 'development') as string;
    const prefix = env === 'production' ? 'prod' : env === 'staging' ? 'stg' : 'dev';

    const queueNames = [
      `${prefix}:notifications`,
      `${prefix}:audit`,
      `${prefix}:reports`,
      `${prefix}:dead-letter`,
    ];

    const stats = await Promise.all(
      queueNames.map(async (name) => {
        try {
          return await getQueueStats(name);
        } catch {
          return {
            name,
            waiting: 0,
            active: 0,
            completed: 0,
            failed: 0,
            delayed: 0,
            paused: false,
          };
        }
      })
    );

    return stats;
  }),

  /**
   * Retry a failed job
   *
   * Requires admin permission
   */
  retryJob: permissionProcedure(PLATFORM_PERMISSIONS.AUDIT_VIEW)
    .input(
      z.object({
        queueName: z.string(),
        jobId: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const connection = getRedis();
      const queue = new Queue(input.queueName, { connection });

      try {
        const job = await queue.getJob(input.jobId);

        if (!job) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Job not found',
          });
        }

        const state = await job.getState();
        if (state !== 'failed') {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Only failed jobs can be retried',
          });
        }

        await job.retry();

        return { success: true, jobId: input.jobId };
      } finally {
        await queue.close();
      }
    }),

  /**
   * Pause/resume a queue
   *
   * Requires admin permission
   */
  toggleQueue: permissionProcedure(PLATFORM_PERMISSIONS.AUDIT_VIEW)
    .input(
      z.object({
        queueName: z.string(),
        paused: z.boolean(),
      })
    )
    .mutation(async ({ input }) => {
      const connection = getRedis();
      const queue = new Queue(input.queueName, { connection });

      try {
        if (input.paused) {
          await queue.pause();
        } else {
          await queue.resume();
        }

        return { success: true, paused: input.paused };
      } finally {
        await queue.close();
      }
    }),
});

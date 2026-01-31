/**
 * Queue Client
 *
 * BullMQ client for adding jobs to queues.
 */

import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { z } from 'zod';
import { logger } from './logger';

// Redis connection for queues
let redisConnection: Redis | null = null;

function getRedisConnection(): Redis {
  if (!redisConnection) {
    if (!process.env.REDIS_URL) {
      throw new Error('REDIS_URL environment variable is required for queue operations');
    }

    redisConnection = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: null, // Required for BullMQ
    });

    redisConnection.on('error', (err) => {
      logger.error({ err }, 'Queue Redis connection error');
    });

    redisConnection.on('ready', () => {
      logger.info('Queue Redis connection established');
    });
  }
  return redisConnection;
}

/**
 * Get notifications queue (lazy initialization)
 */
function getNotificationsQueue(): Queue {
  const connection = getRedisConnection();
  return new Queue('notifications', {
    connection,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
    },
  });
}

/**
 * Invitation email job payload
 */
export const InvitationEmailJobSchema = z.object({
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
  inviterName: z.string(),
  inviterEmail: z.string().email(),
  tenantName: z.string(),
  tenantSlug: z.string(),
  invitationToken: z.string().uuid(),
});

export type InvitationEmailJob = z.infer<typeof InvitationEmailJobSchema>;

/**
 * Queue invitation email job
 */
export async function queueInvitationEmail(data: InvitationEmailJob): Promise<void> {
  const validated = InvitationEmailJobSchema.parse(data);
  const queue = getNotificationsQueue();

  try {
    await queue.add(
      'invitation-email',
      validated,
      {
        jobId: `invitation-${validated.userId}-${validated.tenantId}`,
        priority: 1,
      }
    );

    logger.info(
      { userId: validated.userId, tenantId: validated.tenantId },
      'Invitation email queued'
    );
  } finally {
    await queue.close();
  }
}

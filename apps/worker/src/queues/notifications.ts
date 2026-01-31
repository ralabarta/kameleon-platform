/**
 * Notifications Queue
 *
 * Queue for sending email notifications (invitations, password resets, etc.)
 * Uses namespaced queue names and dead letter queue support.
 */

import { Queue } from 'bullmq';
import { z } from 'zod';
import { redisConnection } from '../lib/redis';
import { QUEUE_NAMES, DEFAULT_JOB_OPTIONS, JOB_PRIORITY } from './queue-config';

/**
 * Job payload schemas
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

export const PasswordResetJobSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email(),
  resetToken: z.string(),
  expiresAt: z.date(),
});

export type PasswordResetJob = z.infer<typeof PasswordResetJobSchema>;

export const WelcomeEmailJobSchema = z.object({
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
  userName: z.string(),
  email: z.string().email(),
  tenantName: z.string(),
});

export type WelcomeEmailJob = z.infer<typeof WelcomeEmailJobSchema>;

/**
 * Job names for type safety
 */
export const NOTIFICATION_JOBS = {
  INVITATION_EMAIL: 'invitation-email',
  PASSWORD_RESET: 'password-reset',
  WELCOME_EMAIL: 'welcome-email',
  GENERIC_EMAIL: 'generic-email',
} as const;

/**
 * Notifications Queue
 *
 * Handles all email notification jobs with:
 * - Environment-namespaced name
 * - Exponential backoff
 * - Dead letter queue on final failure
 */
export const notificationsQueue = new Queue(QUEUE_NAMES.NOTIFICATIONS, {
  connection: redisConnection,
  defaultJobOptions: {
    ...DEFAULT_JOB_OPTIONS,
    attempts: 5, // More attempts for email (network issues)
    backoff: {
      type: 'exponential',
      delay: 5000, // 5 second initial delay
    },
  },
});

/**
 * Add invitation email job to queue
 */
export async function queueInvitationEmail(data: InvitationEmailJob): Promise<string> {
  const validated = InvitationEmailJobSchema.parse(data);

  const job = await notificationsQueue.add(
    NOTIFICATION_JOBS.INVITATION_EMAIL,
    validated,
    {
      jobId: `invitation-${validated.userId}-${validated.tenantId}-${Date.now()}`,
      priority: JOB_PRIORITY.HIGH,
    }
  );

  console.log('[Queue] Invitation email queued', {
    jobId: job.id,
    userId: validated.userId,
    tenantId: validated.tenantId,
  });

  return job.id || 'unknown';
}

/**
 * Add password reset email job to queue
 */
export async function queuePasswordResetEmail(data: PasswordResetJob): Promise<string> {
  const validated = PasswordResetJobSchema.parse(data);

  const job = await notificationsQueue.add(
    NOTIFICATION_JOBS.PASSWORD_RESET,
    validated,
    {
      jobId: `password-reset-${validated.userId}-${Date.now()}`,
      priority: JOB_PRIORITY.CRITICAL, // Password resets are critical
    }
  );

  console.log('[Queue] Password reset email queued', {
    jobId: job.id,
    userId: validated.userId,
  });

  return job.id || 'unknown';
}

/**
 * Add welcome email job to queue
 */
export async function queueWelcomeEmail(data: WelcomeEmailJob): Promise<string> {
  const validated = WelcomeEmailJobSchema.parse(data);

  const job = await notificationsQueue.add(
    NOTIFICATION_JOBS.WELCOME_EMAIL,
    validated,
    {
      jobId: `welcome-${validated.userId}-${Date.now()}`,
      priority: JOB_PRIORITY.NORMAL,
    }
  );

  console.log('[Queue] Welcome email queued', {
    jobId: job.id,
    userId: validated.userId,
  });

  return job.id || 'unknown';
}

/**
 * Get queue statistics
 */
export async function getNotificationQueueStats() {
  const [waiting, active, completed, failed, delayed] = await Promise.all([
    notificationsQueue.getWaitingCount(),
    notificationsQueue.getActiveCount(),
    notificationsQueue.getCompletedCount(),
    notificationsQueue.getFailedCount(),
    notificationsQueue.getDelayedCount(),
  ]);

  return {
    queueName: QUEUE_NAMES.NOTIFICATIONS,
    waiting,
    active,
    completed,
    failed,
    delayed,
    total: waiting + active + delayed,
  };
}

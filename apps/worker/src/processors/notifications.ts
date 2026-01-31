/**
 * Notifications Processor
 *
 * Worker that processes notification jobs (emails) with:
 * - Dead letter queue on final failure
 * - Concurrency limits from config
 * - Multiple job type handlers
 */

import { Worker, Job } from 'bullmq';
import { render } from '@react-email/components';
import { prisma } from '@kameleon/db';
import { redisConnection } from '../lib/redis';
import { sendEmail } from '../lib/email';
import { config } from '../config';
import {
  InvitationEmailJob,
  InvitationEmailJobSchema,
  PasswordResetJob,
  PasswordResetJobSchema,
  WelcomeEmailJob,
  WelcomeEmailJobSchema,
  NOTIFICATION_JOBS,
} from '../queues/notifications';
import { QUEUE_NAMES, DEFAULT_WORKER_OPTIONS } from '../queues/queue-config';
import { moveToDeadLetter } from '../queues/dead-letter';
import InvitationEmail from '../emails/invitation';

/**
 * Process invitation email job
 */
async function processInvitationEmail(job: Job<InvitationEmailJob>): Promise<void> {
  const data = InvitationEmailJobSchema.parse(job.data);

  console.log('[Processor] Processing invitation email', {
    jobId: job.id,
    userId: data.userId,
    tenantId: data.tenantId,
    attempt: job.attemptsMade + 1,
  });

  // Fetch user details
  const user = await prisma.user.findUnique({
    where: { id: data.userId },
    select: {
      email: true,
      name: true,
    },
  });

  if (!user) {
    throw new Error(`User not found: ${data.userId}`);
  }

  // Generate invitation URL with token
  const invitationUrl = `${config.appUrl.replace('localhost', data.tenantSlug + '.localhost')}/accept-invitation?token=${data.invitationToken}`;

  // Render email template
  const emailHtml = render(
    InvitationEmail({
      inviterName: data.inviterName,
      inviterEmail: data.inviterEmail,
      tenantName: data.tenantName,
      tenantSlug: data.tenantSlug,
      invitationUrl,
      recipientName: user.name,
    })
  );

  // Send email
  await sendEmail({
    to: user.email,
    subject: `You've been invited to join ${data.tenantName}`,
    html: emailHtml,
  });

  console.log('[Processor] Invitation email sent', {
    jobId: job.id,
    to: user.email,
  });
}

/**
 * Process password reset email job
 */
async function processPasswordResetEmail(job: Job<PasswordResetJob>): Promise<void> {
  const data = PasswordResetJobSchema.parse(job.data);

  console.log('[Processor] Processing password reset email', {
    jobId: job.id,
    userId: data.userId,
    attempt: job.attemptsMade + 1,
  });

  // Generate reset URL
  const resetUrl = `${config.appUrl}/reset-password?token=${data.resetToken}`;

  // Simple text email for password reset
  const emailHtml = `
    <h1>Password Reset Request</h1>
    <p>You requested to reset your password.</p>
    <p>Click the link below to reset your password:</p>
    <a href="${resetUrl}">${resetUrl}</a>
    <p>This link expires at ${data.expiresAt.toISOString()}</p>
    <p>If you didn't request this, please ignore this email.</p>
  `;

  await sendEmail({
    to: data.email,
    subject: 'Reset Your Password',
    html: emailHtml,
  });

  console.log('[Processor] Password reset email sent', {
    jobId: job.id,
    to: data.email,
  });
}

/**
 * Process welcome email job
 */
async function processWelcomeEmail(job: Job<WelcomeEmailJob>): Promise<void> {
  const data = WelcomeEmailJobSchema.parse(job.data);

  console.log('[Processor] Processing welcome email', {
    jobId: job.id,
    userId: data.userId,
    attempt: job.attemptsMade + 1,
  });

  const emailHtml = `
    <h1>Welcome to ${data.tenantName}!</h1>
    <p>Hi ${data.userName},</p>
    <p>You've successfully joined ${data.tenantName}.</p>
    <p>Get started by visiting your dashboard:</p>
    <a href="${config.appUrl}">Go to Dashboard</a>
  `;

  await sendEmail({
    to: data.email,
    subject: `Welcome to ${data.tenantName}!`,
    html: emailHtml,
  });

  console.log('[Processor] Welcome email sent', {
    jobId: job.id,
    to: data.email,
  });
}

/**
 * Notifications Worker
 *
 * Processes notification jobs from the queue with:
 * - Concurrency limits
 * - Rate limiting
 * - Dead letter queue support
 */
export const notificationsWorker = new Worker(
  QUEUE_NAMES.NOTIFICATIONS,
  async (job) => {
    console.log('[Worker] Processing job', {
      id: job.id,
      name: job.name,
      attempt: job.attemptsMade + 1,
    });

    switch (job.name) {
      case NOTIFICATION_JOBS.INVITATION_EMAIL:
        await processInvitationEmail(job as Job<InvitationEmailJob>);
        break;

      case NOTIFICATION_JOBS.PASSWORD_RESET:
        await processPasswordResetEmail(job as Job<PasswordResetJob>);
        break;

      case NOTIFICATION_JOBS.WELCOME_EMAIL:
        await processWelcomeEmail(job as Job<WelcomeEmailJob>);
        break;

      default:
        console.warn('[Worker] Unknown job type:', job.name);
        throw new Error(`Unknown job type: ${job.name}`);
    }
  },
  {
    connection: redisConnection,
    ...DEFAULT_WORKER_OPTIONS,
  }
);

// Event: Job completed successfully
notificationsWorker.on('completed', (job) => {
  console.log('[Worker] Job completed', {
    id: job.id,
    name: job.name,
    duration: job.finishedOn && job.processedOn
      ? job.finishedOn - job.processedOn
      : undefined,
  });
});

// Event: Job failed (may retry)
notificationsWorker.on('failed', async (job, err) => {
  const isLastAttempt = job && job.attemptsMade >= (job.opts.attempts || 3);

  console.error('[Worker] Job failed', {
    id: job?.id,
    name: job?.name,
    attempt: job?.attemptsMade,
    isLastAttempt,
    error: err.message,
  });

  // Move to dead letter queue on final failure
  if (job && isLastAttempt) {
    console.log('[Worker] Moving job to dead letter queue', {
      id: job.id,
      name: job.name,
    });
    await moveToDeadLetter(job, err);
  }
});

// Event: Worker error
notificationsWorker.on('error', (err) => {
  console.error('[Worker] Worker error:', err);
});

// Event: Job stalled (took too long)
notificationsWorker.on('stalled', (jobId) => {
  console.warn('[Worker] Job stalled:', jobId);
});

// Event: Job active
notificationsWorker.on('active', (job) => {
  console.log('[Worker] Job active', {
    id: job.id,
    name: job.name,
  });
});

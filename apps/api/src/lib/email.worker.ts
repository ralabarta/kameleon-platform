/**
 * Email Worker
 *
 * BullMQ worker for processing email jobs from the notifications queue.
 */

import { Worker, Job } from 'bullmq';
import Redis from 'ioredis';
import { prisma, enableTenantBypass, disableTenantBypass } from '@kameleon/db';
import { logger } from './logger';
import { sendEmail, isEmailConfigured } from './email.service';
import { emailTemplates } from './email.templates';
import { InvitationEmailJobSchema, type InvitationEmailJob } from './queue';

let emailWorker: Worker | null = null;
let redisConnection: Redis | null = null;

/**
 * Process invitation email job
 */
async function processInvitationEmail(job: Job<InvitationEmailJob>): Promise<void> {
  const data = InvitationEmailJobSchema.parse(job.data);
  
  logger.info(
    { jobId: job.id, userId: data.userId, tenantId: data.tenantId },
    'Processing invitation email job'
  );

  // Get user and tenant info
  enableTenantBypass();
  try {
    const user = await prisma.user.findUnique({
      where: { id: data.userId },
      select: { email: true, name: true },
    });

    const tenant = await prisma.tenant.findUnique({
      where: { id: data.tenantId },
      select: { name: true, slug: true },
    });

    if (!user || !tenant) {
      throw new Error('User or tenant not found');
    }

    // Generate email
    const template = emailTemplates.invitation({
      userName: user.name,
      tenantName: tenant.name,
      tenantSlug: tenant.slug,
      inviterName: data.inviterName,
      invitationToken: data.invitationToken,
    });

    // Send email
    const sent = await sendEmail({
      to: user.email,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });

    if (!sent) {
      throw new Error('Failed to send email');
    }

    logger.info(
      { jobId: job.id, email: user.email },
      'Invitation email sent successfully'
    );
  } finally {
    disableTenantBypass();
  }
}

/**
 * Start the email worker
 */
export function startEmailWorker(): void {
  if (!process.env.REDIS_URL) {
    logger.warn('REDIS_URL not configured - email worker disabled');
    return;
  }

  if (!isEmailConfigured()) {
    logger.warn('SMTP not configured - email worker disabled');
    return;
  }

  redisConnection = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: null,
  });

  emailWorker = new Worker(
    'notifications',
    async (job) => {
      switch (job.name) {
        case 'invitation-email':
          await processInvitationEmail(job as Job<InvitationEmailJob>);
          break;
        default:
          logger.warn({ jobName: job.name }, 'Unknown job type');
      }
    },
    {
      connection: redisConnection,
      concurrency: 5,
    }
  );

  emailWorker.on('completed', (job) => {
    logger.info({ jobId: job.id, jobName: job.name }, 'Email job completed');
  });

  emailWorker.on('failed', (job, error) => {
    logger.error(
      { jobId: job?.id, jobName: job?.name, error: error.message },
      'Email job failed'
    );
  });

  emailWorker.on('error', (error) => {
    logger.error({ error }, 'Email worker error');
  });

  logger.info('Email worker started');
}

/**
 * Stop the email worker gracefully
 */
export async function stopEmailWorker(): Promise<void> {
  if (emailWorker) {
    await emailWorker.close();
    emailWorker = null;
    logger.info('Email worker stopped');
  }
  if (redisConnection) {
    redisConnection.disconnect();
    redisConnection = null;
  }
}

export const emailWorkerService = {
  start: startEmailWorker,
  stop: stopEmailWorker,
};

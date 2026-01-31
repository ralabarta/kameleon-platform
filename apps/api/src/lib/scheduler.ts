/**
 * Backup Scheduler Service
 *
 * Handles scheduled backup execution using node-cron.
 * Checks every minute for pending scheduled backups and executes them.
 */

import cron from 'node-cron';
import { prisma, enableTenantBypass, disableTenantBypass } from '@kameleon/db';
import { runScheduledBackup } from '../services/backup.service';
import { logger } from './logger';

let schedulerTask: ReturnType<typeof cron.schedule> | null = null;
let isRunning = false;

/**
 * Check if a scheduled backup should run now
 */
async function shouldRunBackup(): Promise<boolean> {
  enableTenantBypass();
  try {
    const schedule = await prisma.backupSchedule.findFirst({
      where: { enabled: true },
    });

    if (!schedule || !schedule.nextRunAt) {
      return false;
    }

    return new Date() >= schedule.nextRunAt;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Execute scheduled backup if due
 */
async function checkAndRunScheduledBackup(): Promise<void> {
  if (isRunning) {
    logger.debug('Backup scheduler: Already running, skipping this check');
    return;
  }

  try {
    isRunning = true;

    const shouldRun = await shouldRunBackup();
    if (!shouldRun) {
      return;
    }

    logger.info('Backup scheduler: Starting scheduled backup');
    const result = await runScheduledBackup();

    if (result) {
      if (result.status === 'completed') {
        logger.info(
          { backupId: result.id, filename: result.filename, size: result.size?.toString() },
          'Backup scheduler: Scheduled backup completed successfully'
        );
      } else if (result.status === 'failed') {
        logger.error(
          { backupId: result.id, error: result.error },
          'Backup scheduler: Scheduled backup failed'
        );
      }
    }
  } catch (error) {
    logger.error(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      'Backup scheduler: Error during scheduled backup check'
    );
  } finally {
    isRunning = false;
  }
}

/**
 * Start the backup scheduler
 * Checks every minute for pending scheduled backups
 */
export function startBackupScheduler(): void {
  if (schedulerTask) {
    logger.warn('Backup scheduler: Already running');
    return;
  }

  // Run every minute to check for scheduled backups
  schedulerTask = cron.schedule('* * * * *', () => {
    checkAndRunScheduledBackup().catch((error) => {
      logger.error(
        { error: error instanceof Error ? error.message : 'Unknown error' },
        'Backup scheduler: Unhandled error in scheduled task'
      );
    });
  });

  logger.info('Backup scheduler: Started (checking every minute)');
}

/**
 * Stop the backup scheduler
 */
export function stopBackupScheduler(): void {
  if (schedulerTask) {
    schedulerTask.stop();
    schedulerTask = null;
    logger.info('Backup scheduler: Stopped');
  }
}

/**
 * Check if scheduler is running
 */
export function isSchedulerRunning(): boolean {
  return schedulerTask !== null;
}

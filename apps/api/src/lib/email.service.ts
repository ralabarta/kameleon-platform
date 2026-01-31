/**
 * Email Service
 *
 * Nodemailer-based email sending service.
 * Supports SMTP configuration for any email provider.
 */

import nodemailer, { Transporter } from 'nodemailer';
import { logger } from './logger';

// Singleton transporter instance
let transporter: Transporter | null = null;

interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  from: string;
}

/**
 * Get email configuration from environment variables
 */
function getEmailConfig(): EmailConfig | null {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const secure = process.env.SMTP_SECURE === 'true';
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || 'Kameleon Platform <noreply@kameleon.dev>';

  if (!host || !user || !pass) {
    return null;
  }

  return { host, port, secure, auth: { user, pass }, from };
}

/**
 * Get or create the email transporter
 */
function getTransporter(): Transporter | null {
  if (transporter) {
    return transporter;
  }

  const config = getEmailConfig();
  if (!config) {
    logger.warn('Email not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS environment variables.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.auth,
  });

  return transporter;
}

/**
 * Check if email service is configured
 */
export function isEmailConfigured(): boolean {
  return getEmailConfig() !== null;
}

/**
 * Send an email
 */
export async function sendEmail(options: {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}): Promise<boolean> {
  const transport = getTransporter();
  const config = getEmailConfig();

  if (!transport || !config) {
    logger.warn({ to: options.to }, 'Email not sent - SMTP not configured');
    return false;
  }

  try {
    const result = await transport.sendMail({
      from: config.from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });

    logger.info(
      { messageId: result.messageId, to: options.to },
      'Email sent successfully'
    );
    return true;
  } catch (error) {
    logger.error({ error, to: options.to }, 'Failed to send email');
    return false;
  }
}

/**
 * Verify SMTP connection
 */
export async function verifyEmailConnection(): Promise<boolean> {
  const transport = getTransporter();
  if (!transport) {
    return false;
  }

  try {
    await transport.verify();
    logger.info('SMTP connection verified');
    return true;
  } catch (error) {
    logger.error({ error }, 'SMTP connection verification failed');
    return false;
  }
}

export const emailService = {
  isEmailConfigured,
  sendEmail,
  verifyEmailConnection,
};

/**
 * Email Client
 *
 * Handles sending emails via Resend, SMTP (nodemailer), or console logging for development.
 */

import nodemailer, { Transporter } from 'nodemailer';
import { Resend } from 'resend';
import { config } from '../config';

// Clients
let resendClient: Resend | null = null;
let smtpTransporter: Transporter | null = null;

// Initialize Resend client
if (config.email.provider === 'resend' && config.email.resendApiKey) {
  resendClient = new Resend(config.email.resendApiKey);
}

// Initialize SMTP transporter
if (config.email.provider === 'smtp' && config.email.smtp.host) {
  smtpTransporter = nodemailer.createTransport({
    host: config.email.smtp.host,
    port: config.email.smtp.port,
    secure: config.email.smtp.secure,
    auth: {
      user: config.email.smtp.user,
      pass: config.email.smtp.pass,
    },
  });

  // Verify SMTP connection on startup
  smtpTransporter.verify()
    .then(() => console.log('[Email] SMTP connection verified'))
    .catch((err) => console.error('[Email] SMTP connection failed:', err));
}

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Send email via SMTP, Resend, or log to console
 */
export async function sendEmail(options: SendEmailOptions): Promise<void> {
  const from = `${config.email.fromName} <${config.email.fromEmail}>`;

  // SMTP provider
  if (config.email.provider === 'smtp' && smtpTransporter) {
    try {
      const result = await smtpTransporter.sendMail({
        from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });

      console.log('[Email] Sent via SMTP', {
        to: options.to,
        subject: options.subject,
        messageId: result.messageId,
      });
      return;
    } catch (error) {
      console.error('[Email] SMTP send failed:', error);
      throw error;
    }
  }

  // Resend provider
  if (config.email.provider === 'resend' && resendClient) {
    try {
      const response = await resendClient.emails.send({
        from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });

      console.log('[Email] Sent via Resend', {
        to: options.to,
        subject: options.subject,
        messageId: response.data?.id,
      });
      return;
    } catch (error) {
      console.error('[Email] Resend send failed:', error);
      throw error;
    }
  }

  // Console fallback (development or no provider configured)
  console.log('[Email] Would send email (console mode):', {
    from,
    to: options.to,
    subject: options.subject,
    html: options.html.substring(0, 200) + '...',
  });
}

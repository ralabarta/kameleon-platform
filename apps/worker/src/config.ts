/**
 * Worker Configuration
 *
 * Centralized configuration for the background worker.
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// ES module equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from worker directory, overriding any parent env vars
dotenv.config({ path: path.join(__dirname, '../.env'), override: true });

// Parse Redis URL if provided, otherwise use individual env vars
function getRedisConfig() {
  const redisUrl = process.env.REDIS_URL;

  console.log('[Config] DEBUG - REDIS_URL:', redisUrl?.substring(0, 50) + '...');
  console.log('[Config] DEBUG - REDIS_PASSWORD:', process.env.REDIS_PASSWORD?.substring(0, 20) + '...');

  if (redisUrl) {
    // Use REDIS_URL directly (ioredis can parse it)
    return redisUrl;
  }

  // Fall back to individual env vars
  return {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0', 10),
  };
}

export const config = {
  redis: getRedisConfig(),
  email: {
    provider: process.env.EMAIL_PROVIDER || 'resend', // 'resend' | 'smtp' | 'console'
    resendApiKey: process.env.RESEND_API_KEY || '',
    fromEmail: process.env.FROM_EMAIL || process.env.SMTP_FROM || 'noreply@kameleon.dev',
    fromName: process.env.FROM_NAME || 'Kameleon Platform',
    smtp: {
      host: process.env.SMTP_HOST || '',
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  },
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  workerConcurrency: parseInt(process.env.WORKER_CONCURRENCY || '5', 10),
  environment: process.env.NODE_ENV || 'development',
};

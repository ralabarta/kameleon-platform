/**
 * Environment Validation
 *
 * Validates required environment variables on startup.
 * Ensures the application doesn't start with missing configuration.
 */

import { z } from 'zod';

/**
 * Environment schema for API
 */
const apiEnvSchema = z.object({
  // Node environment
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

  // Server
  PORT: z.string().default('3001'),

  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // Redis (optional in development)
  REDIS_URL: z.string().optional(),

  // JWT
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),

  // Cookies
  COOKIE_DOMAIN: z.string().optional(),
  COOKIE_SECURE: z.string().default('true'),

  // CORS
  CORS_ORIGINS: z.string().optional(),

  // Logging
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
});

/**
 * Environment schema for Worker
 */
const workerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  REDIS_URL: z.string().min(1, 'REDIS_URL is required for worker'),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
});

/**
 * Environment schema for Web frontend
 */
export const webEnvSchema = z.object({
  NEXT_PUBLIC_API_URL: z.string().url('NEXT_PUBLIC_API_URL must be a valid URL'),
  NEXT_PUBLIC_APP_DOMAIN: z.string().optional(),
});

/**
 * Validation result
 */
export interface EnvValidationResult {
  success: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validate API environment variables
 */
export function validateApiEnv(): EnvValidationResult {
  const result = apiEnvSchema.safeParse(process.env);

  if (!result.success) {
    return {
      success: false,
      errors: result.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`),
      warnings: [],
    };
  }

  const warnings: string[] = [];

  // Check for development-only settings in production
  if (result.data.NODE_ENV === 'production') {
    if (result.data.COOKIE_SECURE === 'false') {
      warnings.push('COOKIE_SECURE should be true in production');
    }
    if (!result.data.CORS_ORIGINS) {
      warnings.push('CORS_ORIGINS should be set in production');
    }
  }

  return { success: true, errors: [], warnings };
}

/**
 * Validate Worker environment variables
 */
export function validateWorkerEnv(): EnvValidationResult {
  const result = workerEnvSchema.safeParse(process.env);

  if (!result.success) {
    return {
      success: false,
      errors: result.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`),
      warnings: [],
    };
  }

  return { success: true, errors: [], warnings: [] };
}

/**
 * Exit if environment validation fails
 */
export function requireValidEnv(validator: () => EnvValidationResult): void {
  const result = validator();

  if (!result.success) {
    console.error('❌ Environment validation failed:');
    result.errors.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }

  if (result.warnings.length > 0) {
    console.warn('⚠️ Environment warnings:');
    result.warnings.forEach((w) => console.warn(`  - ${w}`));
  }
}

/**
 * Get typed environment variables for API
 */
export function getApiEnv() {
  return apiEnvSchema.parse(process.env);
}

/**
 * Get typed environment variables for Worker
 */
export function getWorkerEnv() {
  return workerEnvSchema.parse(process.env);
}

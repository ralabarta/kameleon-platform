/**
 * Structured Logger
 *
 * Provides consistent, structured logging across the API.
 * Uses Pino for high-performance JSON logging.
 */

import pino from 'pino';

/**
 * Log levels
 */
export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';

/**
 * Logger context
 */
export interface LogContext {
  requestId?: string;
  tenantId?: string;
  userId?: string;
  [key: string]: any;
}

/**
 * Create the base logger instance
 */
const baseLogger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport:
    process.env.NODE_ENV === 'development'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        }
      : undefined,
  base: {
    env: process.env.NODE_ENV,
    service: 'kameleon-api',
  },
  formatters: {
    level: (label) => ({ level: label }),
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

/**
 * Create a child logger with context
 *
 * @param context - Log context (requestId, tenantId, userId)
 */
export function createLogger(context: LogContext = {}) {
  return baseLogger.child(context);
}

/**
 * Logger instance for general use
 */
export const logger = baseLogger;

/**
 * Log a request start
 */
export function logRequest(
  logger: pino.Logger,
  method: string,
  path: string,
  meta?: Record<string, any>
): void {
  logger.info({ method, path, ...meta }, 'Request started');
}

/**
 * Log a request completion
 */
export function logResponse(
  logger: pino.Logger,
  method: string,
  path: string,
  statusCode: number,
  durationMs: number,
  meta?: Record<string, any>
): void {
  const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';
  logger[level](
    { method, path, statusCode, durationMs, ...meta },
    'Request completed'
  );
}

/**
 * Log an error
 */
export function logError(
  logger: pino.Logger,
  error: Error,
  message?: string,
  meta?: Record<string, any>
): void {
  logger.error(
    {
      err: {
        message: error.message,
        name: error.name,
        stack: error.stack,
      },
      ...meta,
    },
    message || error.message
  );
}

/**
 * Redact sensitive fields from objects before logging
 */
export function redactSensitive<T extends Record<string, any>>(obj: T): T {
  const sensitiveFields = [
    'password',
    'hashedPassword',
    'token',
    'secret',
    'apiKey',
    'accessToken',
    'refreshToken',
    'authorization',
  ];

  const result = { ...obj };
  for (const field of sensitiveFields) {
    if (field in result) {
      result[field as keyof T] = '[REDACTED]' as any;
    }
  }
  return result;
}

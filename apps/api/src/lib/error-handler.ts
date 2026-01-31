/**
 * Error Handler
 *
 * Centralizes error handling with proper logging and sanitization.
 * Ensures sensitive data is never leaked to clients.
 */

import { TRPCError } from '@trpc/server';
import { logger, logError, redactSensitive } from '../lib/logger';

/**
 * Error codes that should include stack traces in development
 */
export const DEV_STACK_CODES = ['INTERNAL_SERVER_ERROR', 'BAD_REQUEST'];

/**
 * Fields to strip from error responses
 */
export const SENSITIVE_ERROR_FIELDS = [
  'password',
  'hashedPassword',
  'token',
  'secret',
  'connectionString',
  'databaseUrl',
];

/**
 * Sanitized error for client response
 */
export interface SanitizedError {
  code: string;
  message: string;
  data?: Record<string, any>;
}

/**
 * Serialize an error for client response
 *
 * Strips sensitive information and formats consistently.
 */
export function serializeError(
  error: unknown,
  isDev: boolean = process.env.NODE_ENV === 'development'
): SanitizedError {
  // Handle TRPCError
  if (error instanceof TRPCError) {
    const result: SanitizedError = {
      code: error.code,
      message: error.message,
    };

    // Include cause in development
    if (isDev && error.cause) {
      result.data = {
        cause: error.cause instanceof Error ? error.cause.message : String(error.cause),
      };
    }

    return result;
  }

  // Handle standard Error
  if (error instanceof Error) {
    return {
      code: 'INTERNAL_SERVER_ERROR',
      message: isDev ? error.message : 'An unexpected error occurred',
      data: isDev
        ? {
            name: error.name,
            stack: error.stack?.split('\n').slice(0, 5),
          }
        : undefined,
    };
  }

  // Handle unknown error types
  return {
    code: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected error occurred',
  };
}

/**
 * Log an error with context
 */
export function handleError(
  error: unknown,
  context: {
    requestId?: string;
    tenantId?: string;
    userId?: string;
    operation?: string;
  }
): void {
  const { requestId, tenantId, userId, operation } = context;

  const childLogger = logger.child({
    requestId,
    tenantId,
    userId,
    operation,
  });

  if (error instanceof Error) {
    logError(childLogger, error, `Error in ${operation || 'unknown operation'}`, {
      errorType: error.name,
    });
  } else {
    childLogger.error({ error, operation }, 'Unknown error type');
  }
}

/**
 * Sanitize an object by removing sensitive fields
 */
export function sanitizeForLogging<T extends Record<string, any>>(obj: T): T {
  return redactSensitive(obj);
}

/**
 * Create a safe error message for database errors
 */
export function sanitizeDatabaseError(error: Error): string {
  // Prisma error codes
  if (error.message.includes('P2002')) {
    return 'A record with this value already exists';
  }
  if (error.message.includes('P2025')) {
    return 'Record not found';
  }
  if (error.message.includes('P2003')) {
    return 'Referenced record not found';
  }
  if (error.message.includes('P2014')) {
    return 'The change you requested would violate a constraint';
  }

  // Generic fallback
  return 'Database operation failed';
}

/**
 * Wrap an async function with error handling
 */
export function withErrorHandling<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  operation: string
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args);
    } catch (error) {
      handleError(error, { operation });
      throw error;
    }
  }) as T;
}

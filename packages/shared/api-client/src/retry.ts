import { ApiError } from './api-error';

export interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  retryableStatuses?: number[];
  onRetry?: (attempt: number, error: Error) => void;
}

const DEFAULT_RETRYABLE_STATUSES = [408, 429, 500, 502, 503, 504];

/**
 * Calcula el delay con exponential backoff + jitter.
 */
function calculateDelay(attempt: number, baseDelay: number, maxDelay: number): number {
  const exponentialDelay = baseDelay * Math.pow(2, attempt);
  const jitter = Math.random() * 0.1 * exponentialDelay;
  return Math.min(exponentialDelay + jitter, maxDelay);
}

/**
 * Ejecuta una función con reintentos automáticos.
 */
export async function withRetry<T>(fn: () => Promise<T>, config: RetryConfig): Promise<T> {
  const {
    maxRetries,
    baseDelay,
    maxDelay,
    retryableStatuses = DEFAULT_RETRYABLE_STATUSES,
    onRetry,
  } = config;

  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      const isLastAttempt = attempt === maxRetries;
      const shouldRetry =
        !isLastAttempt &&
        error instanceof ApiError &&
        retryableStatuses.includes(error.statusCode);

      if (!shouldRetry) {
        throw error;
      }

      const delay = calculateDelay(attempt, baseDelay, maxDelay);

      onRetry?.(attempt + 1, error);

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

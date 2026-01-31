'use client';

/**
 * Rate Limit Error Component
 *
 * Displays user-friendly rate limit errors with countdown timer.
 */

import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle, RefreshCw } from 'lucide-react';

interface RateLimitErrorProps {
  /** Seconds until retry is allowed */
  retryAfterSeconds: number;
  /** Optional callback when countdown completes */
  onRetryAvailable?: () => void;
  /** Optional callback to retry immediately */
  onRetry?: () => void;
  /** Custom message */
  message?: string;
}

export function RateLimitError({
  retryAfterSeconds,
  onRetryAvailable,
  onRetry,
  message,
}: RateLimitErrorProps) {
  const [secondsLeft, setSecondsLeft] = useState(retryAfterSeconds);
  const [canRetry, setCanRetry] = useState(false);

  useEffect(() => {
    if (secondsLeft <= 0) {
      setCanRetry(true);
      onRetryAvailable?.();
      return;
    }

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanRetry(true);
          onRetryAvailable?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft, onRetryAvailable]);

  const formatTime = (seconds: number) => {
    if (seconds < 60) {
      return `${seconds} second${seconds !== 1 ? 's' : ''}`;
    }
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div
      role="alert"
      aria-live="polite"
      className="bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4"
    >
      <div className="flex items-start gap-3">
        <div className="bg-yellow-100 dark:bg-yellow-900/50 rounded-full p-2">
          <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
        </div>

        <div className="flex-1">
          <h3 className="font-semibold text-yellow-800 dark:text-yellow-200">
            Too Many Requests
          </h3>
          <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
            {message || "You've made too many requests. Please wait before trying again."}
          </p>

          {!canRetry && (
            <div className="flex items-center gap-2 mt-3 text-sm">
              <Clock className="h-4 w-4 text-yellow-600" />
              <span className="text-yellow-700 dark:text-yellow-300">
                Try again in <strong>{formatTime(secondsLeft)}</strong>
              </span>
            </div>
          )}

          {canRetry && onRetry && (
            <button
              onClick={onRetry}
              className="mt-3 flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 text-sm font-medium"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </button>
          )}

          {/* Progress bar */}
          {!canRetry && (
            <div className="mt-3 h-1 bg-yellow-200 dark:bg-yellow-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-yellow-500 transition-all duration-1000 ease-linear"
                style={{
                  width: `${((retryAfterSeconds - secondsLeft) / retryAfterSeconds) * 100}%`,
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Inline rate limit badge for toasts/notifications
 */
export function RateLimitBadge({ retryAfterSeconds }: { retryAfterSeconds: number }) {
  const [secondsLeft, setSecondsLeft] = useState(retryAfterSeconds);

  useEffect(() => {
    if (secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft]);

  if (secondsLeft <= 0) return null;

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded text-xs font-medium">
      <Clock className="h-3 w-3" />
      Retry in {secondsLeft}s
    </span>
  );
}

/**
 * Hook for handling rate limit errors from API
 */
export function useRateLimitHandler() {
  const [rateLimitInfo, setRateLimitInfo] = useState<{
    isLimited: boolean;
    retryAfter: number;
    message?: string;
  }>({
    isLimited: false,
    retryAfter: 0,
  });

  const handleError = (error: unknown) => {
    if (error && typeof error === 'object' && 'code' in error) {
      const err = error as { code: string; message?: string };
      if (err.code === 'TOO_MANY_REQUESTS') {
        // Extract retry after from message or default to 60
        const match = err.message?.match(/(\d+)\s*seconds?/);
        const retryAfter = match ? parseInt(match[1], 10) : 60;

        setRateLimitInfo({
          isLimited: true,
          retryAfter,
          message: err.message,
        });
        return true;
      }
    }
    return false;
  };

  const clearRateLimit = () => {
    setRateLimitInfo({
      isLimited: false,
      retryAfter: 0,
    });
  };

  return {
    ...rateLimitInfo,
    handleError,
    clearRateLimit,
  };
}

export default RateLimitError;

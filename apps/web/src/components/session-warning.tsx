'use client';

/**
 * Session Expiry Warning Component
 *
 * Displays a warning when the user's session is about to expire
 * and allows them to extend the session.
 */

import React, { useState, useEffect, useCallback } from 'react';

interface SessionWarningProps {
  /** Session expiry time in milliseconds */
  expiresAt: number;
  /** Warning threshold in minutes before expiry */
  warningMinutes?: number;
  /** Callback to refresh the session */
  onRefresh: () => Promise<void>;
  /** Callback when session expires */
  onExpire?: () => void;
}

export function SessionExpiryWarning({
  expiresAt,
  warningMinutes = 5,
  onRefresh,
  onExpire,
}: SessionWarningProps) {
  const [showWarning, setShowWarning] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const calculateTimeRemaining = useCallback(() => {
    return Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
  }, [expiresAt]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefresh();
      setShowWarning(false);
    } catch (error) {
      console.error('Failed to refresh session:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    const checkExpiry = () => {
      const remaining = calculateTimeRemaining();
      setTimeRemaining(remaining);

      // Show warning when approaching expiry
      const warningThreshold = warningMinutes * 60;
      if (remaining <= warningThreshold && remaining > 0) {
        setShowWarning(true);
      }

      // Handle expiry
      if (remaining <= 0) {
        setShowWarning(false);
        onExpire?.();
      }
    };

    // Initial check
    checkExpiry();

    // Check every second when warning is shown
    const interval = setInterval(checkExpiry, showWarning ? 1000 : 30000);

    return () => clearInterval(interval);
  }, [expiresAt, warningMinutes, onExpire, calculateTimeRemaining, showWarning]);

  if (!showWarning) {
    return null;
  }

  return (
    <div
      role="alert"
      aria-live="polite"
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        backgroundColor: '#fff',
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
        padding: '16px 20px',
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.15)',
        zIndex: 9999,
        maxWidth: '360px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: '#fef3c7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#d97706"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </div>

        <div style={{ flex: 1 }}>
          <h4
            style={{
              margin: '0 0 4px 0',
              fontSize: '14px',
              fontWeight: 600,
              color: '#111827',
            }}
          >
            Session Expiring Soon
          </h4>
          <p
            style={{
              margin: '0 0 12px 0',
              fontSize: '13px',
              color: '#6b7280',
            }}
          >
            Your session will expire in{' '}
            <strong style={{ color: '#d97706' }}>{formatTime(timeRemaining)}</strong>
          </p>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              style={{
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 500,
                backgroundColor: '#3b82f6',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: isRefreshing ? 'wait' : 'pointer',
                opacity: isRefreshing ? 0.7 : 1,
              }}
            >
              {isRefreshing ? 'Extending...' : 'Stay Signed In'}
            </button>
            <button
              onClick={() => setShowWarning(false)}
              style={{
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 500,
                backgroundColor: 'transparent',
                color: '#6b7280',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Hook to manage session expiry
 */
export function useSessionExpiry(options: {
  checkInterval?: number;
  warningMinutes?: number;
}) {
  const { checkInterval: _checkInterval = 60000, warningMinutes = 5 } = options;
  const [expiresAt, setExpiresAt] = useState<number | null>(null);

  const updateExpiry = useCallback((newExpiresAt: number) => {
    setExpiresAt(newExpiresAt);
  }, []);

  const refreshSession = useCallback(async () => {
    // Call your session refresh endpoint
    // const response = await fetch('/api/auth/refresh', { method: 'POST' });
    // const data = await response.json();
    // setExpiresAt(new Date(data.expiresAt).getTime());
    
    // For now, extend by 15 minutes
    setExpiresAt(Date.now() + 15 * 60 * 1000);
  }, []);

  return {
    expiresAt,
    updateExpiry,
    refreshSession,
    warningMinutes,
  };
}

export default SessionExpiryWarning;

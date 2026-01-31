/**
 * Google OAuth Callback Page
 *
 * Handles the OAuth callback from Google, exchanges the code for a session,
 * and redirects to the dashboard.
 */

'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';
// Note: useAuth not needed since we use window.location.href for full reload

export default function GoogleCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // useAuth not needed since we use window.location.href for redirect
  const [error, setError] = useState<string | null>(null);

  const handleGoogleCallback = trpc.oauth.handleGoogleCallback.useMutation({
    onSuccess: async (data) => {
      // Store session token with correct key and cookie
      if (typeof window !== 'undefined') {
        localStorage.setItem('kameleon-session', data.sessionToken);
        document.cookie = `kameleon-session=${data.sessionToken}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
      }

      // Show success messages
      if (data.isNewUser) {
        toast.success('Welcome! Your account has been created.');
      } else {
        toast.success('Login successful!');
      }

      if (data.activatedMemberships > 0) {
        toast.info(`${data.activatedMemberships} invitation(s) automatically accepted.`);
      }

      // Refresh user context and redirect
      // Use window.location.href for a full reload to ensure AuthProvider picks up the new session
      const redirectPath = data.redirectTo || '/dashboard';
      window.location.href = redirectPath;
    },
    onError: (err) => {
      setError(err.message);
      toast.error(err.message);
    },
  });

  // Use a ref to prevent double execution in React strict mode
  const hasAttemptedExchange = useRef(false);

  useEffect(() => {
    // Prevent double execution
    if (hasAttemptedExchange.current) {
      return;
    }

    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const errorParam = searchParams.get('error');

    if (errorParam) {
      setError(`Authentication failed: ${errorParam.replace(/_/g, ' ')}`);
      return;
    }

    if (!code) {
      setError('Missing authorization code');
      return;
    }

    // Mark as attempted BEFORE mutating
    hasAttemptedExchange.current = true;

    // Exchange code for session
    handleGoogleCallback.mutate({
      code,
      state: state || undefined,
    });
  }, [searchParams]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="w-full max-w-md text-center">
          <div className="bg-card border rounded-lg p-6 shadow-sm">
            <div className="text-red-500 mb-4">
              <svg
                className="h-12 w-12 mx-auto"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <h1 className="text-xl font-semibold mb-2">Authentication Failed</h1>
            <p className="text-muted-foreground mb-4">{error}</p>
            <button
              onClick={() => router.push('/login')}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md text-center">
        <div className="bg-card border rounded-lg p-6 shadow-sm">
          <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <h1 className="text-xl font-semibold mb-2">Completing Sign In</h1>
          <p className="text-muted-foreground">
            Please wait while we complete your authentication...
          </p>
        </div>
      </div>
    </div>
  );
}

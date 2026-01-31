/**
 * tRPC Provider
 *
 * Wraps the app with tRPC and React Query providers.
 * Includes global error handling for authentication failures.
 */

'use client';

import { QueryClient, QueryClientProvider, QueryCache, MutationCache } from '@tanstack/react-query';
import { httpBatchLink, TRPCClientError } from '@trpc/client';
import { useState } from 'react';
import { trpc } from './trpc';

function getApiUrl() {
  // Use API_URL from environment or default
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  // Ensure it ends with /trpc
  if (apiUrl.endsWith('/trpc')) {
    return apiUrl;
  }

  return `${apiUrl}/trpc`;
}

/**
 * Clear session and redirect to login
 */
function handleAuthError() {
  // Clear all session data
  localStorage.removeItem('kameleon-session');
  document.cookie = 'kameleon-session=; path=/; max-age=0';

  // Get current path for redirect after login
  const currentPath = window.location.pathname;
  const isAuthPage = ['/login', '/signup', '/forgot-password', '/reset-password'].some(
    (route) => currentPath === route || currentPath.startsWith(`${route}/`)
  );

  // Only redirect if not already on an auth page
  if (!isAuthPage) {
    const loginUrl = new URL('/login', window.location.origin);
    if (currentPath !== '/') {
      loginUrl.searchParams.set('redirect', currentPath);
    }
    window.location.href = loginUrl.toString();
  }
}

/**
 * Check if error is specifically an UNAUTHORIZED error (session invalid/expired)
 * IMPORTANT: Only trigger logout for UNAUTHORIZED, NOT for FORBIDDEN or other errors
 */
function isSessionExpiredError(error: unknown): boolean {
  if (error instanceof TRPCClientError) {
    const code = error.data?.code;
    const message = error.message?.toLowerCase() || '';

    // Only UNAUTHORIZED with specific auth-related messages should trigger logout
    if (code === 'UNAUTHORIZED') {
      // Check for auth-specific messages
      const authMessages = [
        'authentication required',
        'invalid session',
        'session expired',
        'no session',
        'not authenticated',
      ];
      return authMessages.some((msg) => message.includes(msg));
    }
  }
  return false;
}

export function TRPCProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Keep data fresh for 60 seconds
            staleTime: 60 * 1000,
            // Keep unused data in cache for 5 minutes
            cacheTime: 5 * 60 * 1000,
            // Don't refetch on window focus (reduces unnecessary calls)
            refetchOnWindowFocus: false,
            // Don't refetch on reconnect during normal use
            refetchOnReconnect: false,
            // Retry once on failure
            retry: 1,
          },
        },
        queryCache: new QueryCache({
          onError: (error, query) => {
            // Skip handling for getCurrentUser query (handled by AuthProvider)
            const queryKey = query.queryKey as string[];
            if (queryKey?.some((k) => typeof k === 'string' && k.includes('getCurrentUser'))) {
              return;
            }

            // Only handle clear session expiry errors, not general FORBIDDEN or other errors
            if (isSessionExpiredError(error)) {
              console.log('[Auth] Session expired - redirecting to login');
              handleAuthError();
            }
          },
        }),
        mutationCache: new MutationCache({
          onError: (error) => {
            // Only handle session expiry for mutations too
            if (isSessionExpiredError(error)) {
              console.log('[Auth] Mutation session expired - redirecting to login');
              handleAuthError();
            }
          },
        }),
      })
  );

  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: getApiUrl(),
          headers() {
            // Extract tenant from subdomain
            const host = typeof window !== 'undefined' ? window.location.host : '';
            let tenantSlug = '';

            if (host.includes('localhost')) {
              // For localhost, check if there's a subdomain (e.g., demo.localhost:3000)
              const parts = host.split('.');
              if (parts.length > 1 && parts[0] !== 'localhost') {
                tenantSlug = parts[0];
              } else {
                // Use default tenant for localhost without subdomain
                tenantSlug = process.env.NEXT_PUBLIC_DEFAULT_TENANT || 'demo';
              }
            } else {
              // For production, extract from subdomain (e.g., demo.kameleon.app)
              tenantSlug = host.split('.')[0];
            }

            // Get session token from localStorage
            const sessionToken =
              typeof window !== 'undefined' ? localStorage.getItem('kameleon-session') : null;

            const headers: Record<string, string> = {
              'X-Tenant-Slug': tenantSlug,
            };

            if (sessionToken) {
              headers.Authorization = `Bearer ${sessionToken}`;
            }

            return headers;
          },
        }),
      ],
    })
  );

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </trpc.Provider>
  );
}

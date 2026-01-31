/**
 * Auth Provider
 *
 * Provides authentication context throughout the app.
 * Handles session validation, auto-redirect on expiry, and auth state.
 */

'use client';

import { createContext, useContext, ReactNode, useEffect, useState, useCallback } from 'react';
import { trpc } from '../trpc';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { PermissionProvider } from '../permission-context';

interface User {
  id: string;
  email: string;
  name: string;
  memberships: Array<{
    id: string;
    status: string;
    tenant: {
      id: string;
      slug: string;
      name: string;
    };
    role: {
      id: string;
      name: string;
    } | null;
    createdAt: string; // Changed from Date to string - API returns string
  }>;
  isSuperAdmin?: boolean;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refetch: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Public routes that don't require authentication
const publicRoutes = [
  '/',
  '/login',
  '/signup',
  '/accept-invitation',
  '/forgot-password',
  '/reset-password',
  '/auth/callback',
];

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const utils = trpc.useUtils();
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [hasCheckedSession, setHasCheckedSession] = useState(false);

  // Check if current route is public
  const isPublicRoute = publicRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  // Check session on mount
  useEffect(() => {
    const token = localStorage.getItem('kameleon-session');
    setSessionToken(token);
    setHasCheckedSession(true);
  }, []);

  // Clear session and redirect to login
  const clearSessionAndRedirect = useCallback(() => {
    setSessionToken(null);
    localStorage.removeItem('kameleon-session');
    document.cookie = 'kameleon-session=; path=/; max-age=0';

    // Only redirect if not on a public route
    if (!isPublicRoute) {
      const loginUrl = `/login${pathname !== '/' ? `?redirect=${encodeURIComponent(pathname)}` : ''}`;
      router.replace(loginUrl);
    }
  }, [isPublicRoute, pathname, router]);

  // Get current user - with error handling for session expiry
  const {
    data: user,
    isLoading,
    refetch,
    error,
  } = trpc.auth.getCurrentUser.useQuery(undefined, {
    enabled: !!sessionToken,
    retry: false,
    staleTime: 2 * 60 * 1000, // 2 minutes
    cacheTime: 5 * 60 * 1000, // 5 minutes
  });

  // Handle auth errors (session expired, invalid token, etc.)
  useEffect(() => {
    if (error) {
      const errorCode = (error as any)?.data?.code;
      const errorMessage = (error as any)?.message?.toLowerCase() || '';

      // Only clear session for UNAUTHORIZED with auth-related messages
      // Don't clear for FORBIDDEN (permission denied) or other errors
      if (errorCode === 'UNAUTHORIZED') {
        const isAuthError = [
          'authentication required',
          'invalid session',
          'session expired',
          'not authenticated',
        ].some((msg) => errorMessage.includes(msg));

        if (isAuthError) {
          console.log('[Auth] Session invalid or expired - clearing session');
          clearSessionAndRedirect();
        }
      }
    }
  }, [error, clearSessionAndRedirect]);

  // Redirect to login if on protected route without session
  useEffect(() => {
    if (!hasCheckedSession) return;

    if (!sessionToken && !isPublicRoute) {
      console.log('[Auth] No session token on protected route - redirecting to login');
      const loginUrl = `/login${pathname !== '/' ? `?redirect=${encodeURIComponent(pathname)}` : ''}`;
      router.replace(loginUrl);
    }
  }, [sessionToken, isPublicRoute, hasCheckedSession, pathname, router]);

  // Login mutation
  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: async (data) => {
      // If MFA is required, don't set session - redirect to MFA page
      if (data.requiresMFA) {
        console.log('MFA required for user:', data.userId);
        return;
      }

      // Only proceed if we have a session token and user data
      if (!data.sessionToken || !data.user) {
        console.error('❌ Login returned incomplete data:', data);
        return;
      }

      console.log('✅ Login successful:', {
        userId: data.user.id,
        email: data.user.email,
        isSuperAdmin: data.user.isSuperAdmin,
        memberships: data.user.memberships?.length || 0,
      });

      // Set session token
      setSessionToken(data.sessionToken);
      localStorage.setItem('kameleon-session', data.sessionToken);
      document.cookie = `kameleon-session=${data.sessionToken}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;

      // Set user data in cache BEFORE redirecting
      utils.auth.getCurrentUser.setData(undefined, data.user);

      // IMPORTANT: Invalidate ALL caches to force fresh data for this new user
      await utils.rbac.invalidate();
      await utils.userPreferences.invalidate();

      // Sync user's preferences from database to browser (cookie/localStorage)
      // This is CRITICAL for multi-user scenarios in the same browser
      try {
        // Use direct fetch to bypass any potential caching issues
        const prefs = await utils.client.userPreferences.getMyPreferences.query();

        // Always sync locale to cookie (even if it's the default)
        const newLocale = prefs?.locale || 'en';
        document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;

        // Always sync theme to localStorage
        const newTheme = prefs?.theme || 'light';
        localStorage.setItem('theme', newTheme);

        console.log('[Auth] Synced preferences:', { locale: newLocale, theme: newTheme });
      } catch (error) {
        // If preferences fetch fails, set defaults
        console.log('[Auth] Could not fetch preferences, using defaults');
        document.cookie = `NEXT_LOCALE=en; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
        localStorage.setItem('theme', 'light');
      }

      // Determine redirect destination
      const redirectParam = searchParams.get('redirect');
      const defaultRedirect = data.user.isSuperAdmin ? '/superadmin' : '/dashboard';
      const redirectTo = redirectParam ? decodeURIComponent(redirectParam) : defaultRedirect;

      console.log('🔀 Redirecting to:', redirectTo, '(isSuperAdmin:', data.user.isSuperAdmin, ')');

      // ALWAYS use full page navigation to guarantee preferences are applied
      // This forces the server to re-read the NEXT_LOCALE cookie and apply the correct language
      setTimeout(() => {
        window.location.href = redirectTo;
      }, 50);
    },
  });

  // Logout mutation
  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      console.log('[Auth] Logout successful - clearing session');

      // Clear session token FIRST
      setSessionToken(null);
      localStorage.removeItem('kameleon-session');
      document.cookie = 'kameleon-session=; path=/; max-age=0';

      // Invalidate ALL tRPC cache to ensure next user gets fresh data
      await utils.invalidate();
      // Reset specific caches
      await utils.auth.getCurrentUser.invalidate();
      await utils.superadmin.invalidate();
      await utils.rbac.invalidate();
      await utils.userPreferences.invalidate();

      // Redirect to login
      router.replace('/login');
    },
    onError: () => {
      // Even if logout API fails, clear local session
      console.log('[Auth] Logout API failed - clearing local session anyway');
      setSessionToken(null);
      localStorage.removeItem('kameleon-session');
      document.cookie = 'kameleon-session=; path=/; max-age=0';
      router.replace('/login');
    },
  });

  const login = async (email: string, password: string) => {
    // Clear any existing cache before login
    await utils.invalidate();
    await utils.auth.getCurrentUser.invalidate();
    await utils.superadmin.invalidate();

    await loginMutation.mutateAsync({ email, password });
  };

  const logout = async () => {
    await logoutMutation.mutateAsync();
  };

  // Determine if we should skip loading permissions (public routes or not authenticated)
  const skipPermissions = isPublicRoute || !user;

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading: !hasCheckedSession || (!!sessionToken && isLoading),
        isAuthenticated: !!user,
        login,
        logout,
        refetch,
      }}
    >
      <PermissionProvider skip={skipPermissions}>{children}</PermissionProvider>
    </AuthContext.Provider>
  );
}

/**
 * @org/auth-client - Auth Context
 *
 * React context provider for authentication state management.
 * Handles token storage, user state, and automatic token refresh.
 */

import React, { createContext, useContext, useCallback, useEffect, useState } from 'react';
import type { UserWithProfile, AuthResult } from '@org/auth-types';
import { AuthApiClient, type AuthApiClientConfig } from './api';

/**
 * Authentication state
 */
export interface AuthState {
  /** Current authenticated user */
  user: UserWithProfile | null;
  /** Access token */
  accessToken: string | null;
  /** Refresh token */
  refreshToken: string | null;
  /** Whether auth state is being loaded */
  isLoading: boolean;
  /** Whether user is authenticated */
  isAuthenticated: boolean;
  /** Error during auth operations */
  error: Error | null;
}

/**
 * Authentication actions
 */
export interface AuthActions {
  /** Set authentication state from AuthResult */
  setAuth: (result: AuthResult) => void;
  /** Clear authentication state (logout) */
  clearAuth: () => void;
  /** Set user data */
  setUser: (user: UserWithProfile | null) => void;
  /** Set loading state */
  setLoading: (loading: boolean) => void;
  /** Set error state */
  setError: (error: Error | null) => void;
  /** Refresh access token */
  refreshAccessToken: () => Promise<void>;
}

/**
 * Combined auth context value
 */
export interface AuthContextValue extends AuthState, AuthActions {
  /** API client instance */
  apiClient: AuthApiClient;
}

/**
 * Auth context
 */
const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Storage keys for tokens
 */
const ACCESS_TOKEN_KEY = 'auth:accessToken';
const REFRESH_TOKEN_KEY = 'auth:refreshToken';

/**
 * Token storage interface
 */
export interface TokenStorage {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  setTokens: (accessToken: string, refreshToken?: string | null) => void;
  clearTokens: () => void;
}

/**
 * Default localStorage-based token storage
 */
const defaultTokenStorage: TokenStorage = {
  getAccessToken: () => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  },
  getRefreshToken: () => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  },
  setTokens: (accessToken: string, refreshToken?: string | null) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  },
  clearTokens: () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

/**
 * AuthProvider props
 */
export interface AuthProviderProps {
  /** Child components */
  children: React.ReactNode;
  /** API client configuration */
  apiConfig?: AuthApiClientConfig;
  /** Custom token storage (default: localStorage) */
  tokenStorage?: TokenStorage;
  /** Whether to automatically fetch user on mount */
  autoFetchUser?: boolean;
  /** Callback when authentication fails */
  onAuthError?: (error: Error) => void;
}

/**
 * AuthProvider component
 *
 * Provides authentication context to the application.
 *
 * @example
 * ```tsx
 * <AuthProvider apiConfig={{ baseUrl: '/api/auth' }}>
 *   <App />
 * </AuthProvider>
 * ```
 */
export function AuthProvider({
  children,
  apiConfig,
  tokenStorage = defaultTokenStorage,
  autoFetchUser = true,
  onAuthError,
}: AuthProviderProps) {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: tokenStorage.getAccessToken(),
    refreshToken: tokenStorage.getRefreshToken(),
    isLoading: false,
    isAuthenticated: false,
    error: null,
  });

  // Create API client with token management
  const [apiClient] = useState(() => {
    return new AuthApiClient({
      ...apiConfig,
      getAccessToken: () => state.accessToken,
      onTokenRefresh: ({ accessToken, refreshToken }) => {
        tokenStorage.setTokens(accessToken, refreshToken);
        setState((prev) => ({
          ...prev,
          accessToken,
          refreshToken: refreshToken || prev.refreshToken,
        }));
      },
      onUnauthorized: () => {
        clearAuth();
        onAuthError?.(new Error('Unauthorized'));
      },
    });
  });

  /**
   * Set authentication state from AuthResult
   */
  const setAuth = useCallback((result: AuthResult) => {
    tokenStorage.setTokens(result.accessToken, result.refreshToken || null);
    setState({
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken || null,
      isLoading: false,
      isAuthenticated: true,
      error: null,
    });
  }, [tokenStorage]);

  /**
   * Clear authentication state
   */
  const clearAuth = useCallback(() => {
    tokenStorage.clearTokens();
    setState({
      user: null,
      accessToken: null,
      refreshToken: null,
      isLoading: false,
      isAuthenticated: false,
      error: null,
    });
  }, [tokenStorage]);

  /**
   * Set user data
   */
  const setUser = useCallback((user: UserWithProfile | null) => {
    setState((prev) => ({
      ...prev,
      user,
      isAuthenticated: !!user,
    }));
  }, []);

  /**
   * Set loading state
   */
  const setLoading = useCallback((isLoading: boolean) => {
    setState((prev) => ({ ...prev, isLoading }));
  }, []);

  /**
   * Set error state
   */
  const setError = useCallback((error: Error | null) => {
    setState((prev) => ({ ...prev, error }));
    if (error && onAuthError) {
      onAuthError(error);
    }
  }, [onAuthError]);

  /**
   * Refresh access token
   */
  const refreshAccessToken = useCallback(async () => {
    const refreshToken = state.refreshToken;
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    try {
      const result = await apiClient.refreshToken(refreshToken);
      setAuth(result);
    } catch (error) {
      clearAuth();
      throw error;
    }
  }, [state.refreshToken, apiClient, setAuth, clearAuth]);

  /**
   * Fetch current user on mount if token exists
   */
  useEffect(() => {
    if (!autoFetchUser) return;
    if (!state.accessToken) return;
    if (state.user) return;

    let mounted = true;

    const fetchUser = async () => {
      setLoading(true);
      try {
        const user = await apiClient.getCurrentUser();
        if (mounted) {
          setUser(user);
        }
      } catch (error) {
        if (mounted) {
          // Token might be expired, try to refresh
          if (state.refreshToken) {
            try {
              await refreshAccessToken();
            } catch (refreshError) {
              clearAuth();
              setError(refreshError as Error);
            }
          } else {
            clearAuth();
            setError(error as Error);
          }
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchUser();

    return () => {
      mounted = false;
    };
  }, [autoFetchUser, state.accessToken, state.user, state.refreshToken]);

  const value: AuthContextValue = {
    ...state,
    setAuth,
    clearAuth,
    setUser,
    setLoading,
    setError,
    refreshAccessToken,
    apiClient,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook to access auth context
 *
 * @throws {Error} If used outside AuthProvider
 */
export function useAuthContext(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within AuthProvider');
  }
  return context;
}

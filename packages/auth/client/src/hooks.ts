/**
 * @org/auth-client - React Hooks
 *
 * React Query hooks for authentication operations.
 * Provides type-safe mutations and queries for auth API.
 */

import { useMutation, useQuery, useQueryClient, type UseMutationOptions, type UseQueryOptions } from '@tanstack/react-query';
import type {
  SignUpDto,
  SignInDto,
  UpdateProfileDto,
  ChangePasswordDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  AuthResult,
  UserWithProfile,
} from '@org/auth-types';
import { useAuthContext } from './context';

/**
 * Query keys for React Query
 */
export const authKeys = {
  all: ['auth'] as const,
  user: () => [...authKeys.all, 'user'] as const,
  profile: () => [...authKeys.all, 'profile'] as const,
} as const;

// ============================================
// useAuth Hook
// ============================================

/**
 * Main authentication hook
 *
 * Provides auth state and actions for login, logout, and registration.
 *
 * @example
 * ```tsx
 * const { user, isAuthenticated, signIn, signOut, signUp } = useAuth();
 *
 * const handleLogin = async () => {
 *   await signIn.mutateAsync({ email, password });
 * };
 * ```
 */
export function useAuth() {
  const {
    user,
    isAuthenticated,
    isLoading,
    error,
    setAuth,
    clearAuth,
    apiClient,
  } = useAuthContext();
  const queryClient = useQueryClient();

  /**
   * Sign in mutation
   */
  const signIn = useMutation({
    mutationFn: (data: SignInDto) => apiClient.signIn(data),
    onSuccess: (result: AuthResult) => {
      setAuth(result);
      queryClient.setQueryData(authKeys.user(), result.user);
    },
  });

  /**
   * Sign up mutation
   */
  const signUp = useMutation({
    mutationFn: (data: SignUpDto) => apiClient.signUp(data),
    onSuccess: (result: AuthResult) => {
      setAuth(result);
      queryClient.setQueryData(authKeys.user(), result.user);
    },
  });

  /**
   * Sign out mutation
   */
  const signOut = useMutation({
    mutationFn: () => apiClient.signOut(),
    onSuccess: () => {
      clearAuth();
      queryClient.clear();
    },
    onError: () => {
      // Even if API call fails, clear local auth state
      clearAuth();
      queryClient.clear();
    },
  });

  /**
   * Forgot password mutation
   */
  const forgotPassword = useMutation({
    mutationFn: (data: ForgotPasswordDto) => apiClient.forgotPassword(data),
  });

  /**
   * Reset password mutation
   */
  const resetPassword = useMutation({
    mutationFn: (data: ResetPasswordDto) => apiClient.resetPassword(data),
  });

  return {
    // State
    user,
    isAuthenticated,
    isLoading: isLoading || signIn.isPending || signUp.isPending || signOut.isPending,
    error: error || signIn.error || signUp.error || signOut.error,

    // Mutations
    signIn,
    signUp,
    signOut,
    forgotPassword,
    resetPassword,
  };
}

// ============================================
// useUser Hook
// ============================================

/**
 * Hook for current user data and profile operations
 *
 * @example
 * ```tsx
 * const { user, updateProfile, changePassword } = useUser();
 *
 * const handleUpdateProfile = async () => {
 *   await updateProfile.mutateAsync({ firstName: 'Jane' });
 * };
 * ```
 */
export function useUser() {
  const { user, setUser, apiClient, isAuthenticated } = useAuthContext();
  const queryClient = useQueryClient();

  /**
   * Query current user (alternative to context user)
   */
  const userQuery = useQuery({
    queryKey: authKeys.user(),
    queryFn: () => apiClient.getCurrentUser(),
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  /**
   * Update profile mutation
   */
  const updateProfile = useMutation({
    mutationFn: (data: UpdateProfileDto) => apiClient.updateProfile(data),
    onSuccess: (updatedUser: UserWithProfile) => {
      setUser(updatedUser);
      queryClient.setQueryData(authKeys.user(), updatedUser);
    },
  });

  /**
   * Change password mutation
   */
  const changePassword = useMutation({
    mutationFn: (data: ChangePasswordDto) => apiClient.changePassword(data),
  });

  /**
   * Update avatar mutation
   */
  const updateAvatar = useMutation({
    mutationFn: (avatarUrl: string) => apiClient.updateAvatar(avatarUrl),
    onSuccess: (updatedUser: UserWithProfile) => {
      setUser(updatedUser);
      queryClient.setQueryData(authKeys.user(), updatedUser);
    },
  });

  return {
    // Data
    user: user || userQuery.data,
    isLoading: userQuery.isLoading,
    error: userQuery.error,

    // Mutations
    updateProfile,
    changePassword,
    updateAvatar,

    // Query
    refetch: userQuery.refetch,
  };
}

// ============================================
// useSession Hook
// ============================================

/**
 * Hook for session management
 *
 * Provides session info and token management.
 *
 * @example
 * ```tsx
 * const { hasValidSession, refreshSession } = useSession();
 *
 * if (!hasValidSession) {
 *   await refreshSession();
 * }
 * ```
 */
export function useSession() {
  const {
    accessToken,
    refreshToken,
    isAuthenticated,
    refreshAccessToken,
    clearAuth,
  } = useAuthContext();

  /**
   * Refresh session (token)
   */
  const refreshSession = useMutation({
    mutationFn: () => refreshAccessToken(),
    onError: () => {
      clearAuth();
    },
  });

  /**
   * Check if session is valid (has access token)
   */
  const hasValidSession = isAuthenticated && !!accessToken;

  return {
    // State
    accessToken,
    refreshToken,
    hasValidSession,
    isAuthenticated,

    // Actions
    refreshSession,
    clearSession: clearAuth,
  };
}

// ============================================
// Custom Hook Factories
// ============================================

/**
 * Create custom sign in hook with options
 */
export function useSignIn(options?: Partial<UseMutationOptions<AuthResult, Error, SignInDto, unknown>>) {
  const { apiClient, setAuth } = useAuthContext();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: SignInDto) => apiClient.signIn(data),
    onSuccess: (result, variables, context) => {
      setAuth(result);
      queryClient.setQueryData(authKeys.user(), result.user);
      if (options?.onSuccess) {
        // @ts-expect-error - React Query types are complex
        options.onSuccess(result, variables, context);
      }
    },
    ...options,
  });
}

/**
 * Create custom sign up hook with options
 */
export function useSignUp(options?: Partial<UseMutationOptions<AuthResult, Error, SignUpDto, unknown>>) {
  const { apiClient, setAuth } = useAuthContext();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: SignUpDto) => apiClient.signUp(data),
    onSuccess: (result, variables, context) => {
      setAuth(result);
      queryClient.setQueryData(authKeys.user(), result.user);
      if (options?.onSuccess) {
        // @ts-expect-error - React Query types are complex
        options.onSuccess(result, variables, context);
      }
    },
    ...options,
  });
}

/**
 * Create custom update profile hook with options
 */
export function useUpdateProfile(
  options?: Partial<UseMutationOptions<UserWithProfile, Error, UpdateProfileDto, unknown>>
) {
  const { apiClient, setUser } = useAuthContext();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateProfileDto) => apiClient.updateProfile(data),
    onSuccess: (user, variables, context) => {
      setUser(user);
      queryClient.setQueryData(authKeys.user(), user);
      if (options?.onSuccess) {
        // @ts-expect-error - React Query types are complex
        options.onSuccess(user, variables, context);
      }
    },
    ...options,
  });
}

/**
 * Hook to check if user has specific role
 */
export function useHasRole(role: string): boolean {
  const { user } = useUser();
  // Note: Roles would need to be added to UserWithProfile type or fetched separately
  // For now, this is a placeholder
  return false; // TODO: Implement role checking when roles are added to user type
}

/**
 * Hook to check if user is authenticated and email is verified
 */
export function useIsVerified(): boolean {
  const { user } = useUser();
  return !!user?.emailVerified;
}

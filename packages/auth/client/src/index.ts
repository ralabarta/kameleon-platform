/**
 * @org/auth-client
 *
 * React client library for authentication.
 *
 * @example
 * ```tsx
 * import { AuthProvider, useAuth } from '@org/auth-client';
 *
 * function App() {
 *   return (
 *     <AuthProvider apiConfig={{ baseUrl: '/api/auth' }}>
 *       <MyApp />
 *     </AuthProvider>
 *   );
 * }
 *
 * function LoginPage() {
 *   const { signIn, isLoading } = useAuth();
 *
 *   const handleSubmit = async (data) => {
 *     await signIn.mutateAsync(data);
 *   };
 *
 *   return <form onSubmit={handleSubmit}>...</form>;
 * }
 * ```
 */

// API Client
export { AuthApiClient, getAuthApiClient, resetAuthApiClient } from './api';
export type { AuthApiClientConfig } from './api';

// Context Provider
export { AuthProvider, useAuthContext } from './context';
export type {
  AuthState,
  AuthActions,
  AuthContextValue,
  AuthProviderProps,
  TokenStorage,
} from './context';

// Hooks
export {
  useAuth,
  useUser,
  useSession,
  useSignIn,
  useSignUp,
  useUpdateProfile,
  useHasRole,
  useIsVerified,
  authKeys,
} from './hooks';

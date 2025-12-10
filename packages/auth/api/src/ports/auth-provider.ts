/**
 * @org/auth-api - Auth Provider Port
 * 
 * Abstract interface for authentication providers.
 * Supports local (bcrypt+jwt) and Supabase implementations.
 */

import type { AuthClaims } from '@org/auth-types';

/**
 * Result of sign up/sign in operations
 */
export interface AuthProviderResult {
  user: {
    id: string;
    email: string;
    emailVerified: boolean;
  };
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
}

/**
 * Options for token verification
 */
export interface VerifyTokenOptions {
  ignoreExpiration?: boolean;
}

/**
 * Abstract auth provider interface.
 * Implementations: LocalAuthProvider, SupabaseAuthProvider
 */
export interface AuthProvider {
  /**
   * Register a new user
   */
  signUp(email: string, password: string): Promise<AuthProviderResult>;

  /**
   * Authenticate user with email/password
   */
  signIn(email: string, password: string): Promise<AuthProviderResult>;

  /**
   * Invalidate the session/token
   */
  signOut(token: string): Promise<void>;

  /**
   * Verify and decode a JWT token
   */
  verifyToken(token: string, options?: VerifyTokenOptions): Promise<AuthClaims>;

  /**
   * Refresh an access token using a refresh token
   */
  refreshToken(refreshToken: string): Promise<AuthProviderResult>;

  /**
   * Send password reset email
   */
  sendPasswordReset(email: string): Promise<void>;

  /**
   * Reset password with token
   */
  resetPassword(token: string, newPassword: string): Promise<void>;

  /**
   * Verify email with token
   */
  verifyEmail(token: string): Promise<void>;

  /**
   * Change password (when already authenticated)
   */
  changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void>;

  /**
   * Hash a password (utility)
   */
  hashPassword(password: string): Promise<string>;

  /**
   * Compare password with hash
   */
  comparePassword(password: string, hash: string): Promise<boolean>;
}

/**
 * Factory function type for creating auth providers
 */
export type AuthProviderFactory = (config: AuthProviderConfig) => AuthProvider;

/**
 * Configuration for auth providers
 */
export interface AuthProviderConfig {
  provider: 'local' | 'supabase';
  
  // Local provider config
  jwtSecret?: string;
  jwtExpiresIn?: string;
  refreshTokenExpiresIn?: string;
  
  // Supabase provider config
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  supabaseServiceKey?: string;
}

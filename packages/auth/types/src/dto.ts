/**
 * @org/auth-types - DTOs
 * 
 * Data Transfer Objects for auth operations.
 */

import type { UserRole } from './entities';

// ============================================
// Authentication DTOs
// ============================================

/**
 * Sign up request
 */
export interface SignUpDto {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

/**
 * Sign in request
 */
export interface SignInDto {
  email: string;
  password: string;
  rememberMe?: boolean;
}

/**
 * Forgot password request
 */
export interface ForgotPasswordDto {
  email: string;
}

/**
 * Reset password request
 */
export interface ResetPasswordDto {
  token: string;
  password: string;
  confirmPassword: string;
}

/**
 * Change password request (when already logged in)
 */
export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

/**
 * Verify email request
 */
export interface VerifyEmailDto {
  token: string;
}

/**
 * Refresh token request
 */
export interface RefreshTokenDto {
  refreshToken: string;
}

// ============================================
// Profile DTOs
// ============================================

/**
 * Create profile (used internally after signup)
 */
export interface CreateProfileDto {
  userId: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  timezone?: string;
  language?: string;
}

/**
 * Update profile request
 */
export interface UpdateProfileDto {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  phone?: string;
  mobile?: string;
  title?: string;
  jobTitle?: string;
  department?: string;
  timezone?: string;
  language?: string;
  signature?: string;
}

/**
 * Update avatar request (usually multipart form)
 */
export interface UpdateAvatarDto {
  avatarUrl: string;
}

// ============================================
// Admin DTOs
// ============================================

/**
 * Admin: create user with role
 */
export interface AdminCreateUserDto extends SignUpDto {
  role?: UserRole;
  emailVerified?: boolean;
}

/**
 * Admin: update user status
 */
export interface AdminUpdateUserDto {
  email?: string;
  emailVerified?: boolean;
  roles?: UserRole[];
}

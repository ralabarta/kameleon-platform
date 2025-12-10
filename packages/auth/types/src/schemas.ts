/**
 * @org/auth-types - Zod Schemas
 *
 * Validation schemas for auth operations.
 * Used for request validation and type inference.
 */

import { z } from 'zod';

import { USER_ROLES, USER_TITLES, SUPPORTED_LANGUAGES } from './enums';

// ============================================
// Base Schemas
// ============================================

export const emailSchema = z
  .string()
  .email('Invalid email address')
  .min(1, 'Email is required')
  .max(255, 'Email is too long');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password is too long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const phoneSchema = z
  .string()
  .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format (use E.164 format: +1234567890)')
  .optional();

export const userRoleSchema = z.enum(USER_ROLES);
export const titleSchema = z.enum(USER_TITLES);
export const languageSchema = z.enum(SUPPORTED_LANGUAGES);

// ============================================
// Auth Schemas
// ============================================

export const signUpSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(false),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Token is required'),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm password is required'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm password is required'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Token is required'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

// ============================================
// Profile Schemas
// ============================================

export const updateProfileSchema = z.object({
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  displayName: z.string().max(200).optional(),
  phone: phoneSchema,
  mobile: phoneSchema,
  title: titleSchema.optional(),
  jobTitle: z.string().max(100).optional(),
  department: z.string().max(100).optional(),
  timezone: z.string().max(50).optional(),
  language: languageSchema.optional(),
  signature: z.string().max(1000).optional(),
});

export const updateAvatarSchema = z.object({
  avatarUrl: z.string().url('Invalid URL').max(500, 'Avatar URL is too long'),
});

export const timezoneSchema = z
  .string()
  .min(1, 'Timezone is required')
  .max(50, 'Timezone is too long');

export const displayNameSchema = z
  .string()
  .min(1, 'Display name cannot be empty')
  .max(200, 'Display name is too long')
  .regex(/^[a-zA-Z0-9\s\-_.áéíóúÁÉÍÓÚñÑ]+$/, 'Display name contains invalid characters');

// ============================================
// Admin Schemas
// ============================================

export const adminCreateUserSchema = signUpSchema.extend({
  role: userRoleSchema.optional().default('user'),
  emailVerified: z.boolean().optional().default(false),
});

export const adminUpdateUserSchema = z.object({
  email: emailSchema.optional(),
  emailVerified: z.boolean().optional(),
  roles: z.array(userRoleSchema).min(1, 'At least one role is required').optional(),
});

// ============================================
// Type exports from Zod
// ============================================

export type SignUpSchemaType = z.infer<typeof signUpSchema>;
export type SignInSchemaType = z.infer<typeof signInSchema>;
export type ForgotPasswordSchemaType = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordSchemaType = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordSchemaType = z.infer<typeof changePasswordSchema>;
export type VerifyEmailSchemaType = z.infer<typeof verifyEmailSchema>;
export type RefreshTokenSchemaType = z.infer<typeof refreshTokenSchema>;
export type UpdateProfileSchemaType = z.infer<typeof updateProfileSchema>;
export type UpdateAvatarSchemaType = z.infer<typeof updateAvatarSchema>;
export type AdminCreateUserSchemaType = z.infer<typeof adminCreateUserSchema>;
export type AdminUpdateUserSchemaType = z.infer<typeof adminUpdateUserSchema>;

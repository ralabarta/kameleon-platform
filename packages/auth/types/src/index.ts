/**
 * @org/auth-types
 * 
 * Type definitions for authentication module.
 * 
 * @example
 * ```typescript
 * import type { User, SignUpDto, AuthResult } from '@org/auth-types';
 * import { signUpSchema, AUTH_ERROR_CODES } from '@org/auth-types';
 * ```
 */

// Entities
export type {
  UserStatus,
  UserRole,
  User,
  UserWithProfile,
  UserProfile,
  UserPreferences,
  Company,
  CompanyAddress,
  UserSession,
  AuthClaims,
  AuthResult,
} from './entities';

// DTOs
export type {
  SignUpDto,
  SignInDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ChangePasswordDto,
  VerifyEmailDto,
  RefreshTokenDto,
  CreateProfileDto,
  UpdateProfileDto,
  UpdateAvatarDto,
  AdminCreateUserDto,
  AdminUpdateUserDto,
} from './dto';

// Enums and constants
export {
  USER_STATUSES,
  USER_STATUS_LABELS,
  USER_ROLES,
  USER_ROLE_LABELS,
  USER_TITLES,
  SUPPORTED_LANGUAGES,
  LANGUAGE_LABELS,
  COMMON_TIMEZONES,
  AUTH_ERROR_CODES,
} from './enums';
export type { AuthErrorCode } from './enums';

// Zod schemas
export {
  emailSchema,
  passwordSchema,
  userRoleSchema,
  titleSchema,
  languageSchema,
  signUpSchema,
  signInSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  verifyEmailSchema,
  refreshTokenSchema,
  updateProfileSchema,
  updateAvatarSchema,
  adminCreateUserSchema,
  adminUpdateUserSchema,
} from './schemas';

// Types inferred from Zod
export type {
  SignUpSchemaType,
  SignInSchemaType,
  ForgotPasswordSchemaType,
  ResetPasswordSchemaType,
  ChangePasswordSchemaType,
  VerifyEmailSchemaType,
  RefreshTokenSchemaType,
  UpdateProfileSchemaType,
  UpdateAvatarSchemaType,
  AdminCreateUserSchemaType,
  AdminUpdateUserSchemaType,
} from './schemas';

/**
 * @org/auth-types - Enums
 * 
 * Constants and enum values for auth module.
 */

// ============================================
// User Status
// ============================================

export const USER_STATUSES = ['active', 'inactive', 'pending_verification', 'suspended'] as const;

export const USER_STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  inactive: 'Inactive',
  pending_verification: 'Pending Verification',
  suspended: 'Suspended',
};

// ============================================
// User Roles
// ============================================

export const USER_ROLES = ['admin', 'user', 'guest'] as const;

export const USER_ROLE_LABELS: Record<string, string> = {
  admin: 'Administrator',
  user: 'User',
  guest: 'Guest',
};

// ============================================
// Title options (Odoo style)
// ============================================

export const USER_TITLES = ['Mr', 'Mrs', 'Ms', 'Miss', 'Dr', 'Prof'] as const;

// ============================================
// Languages
// ============================================

export const SUPPORTED_LANGUAGES = ['es', 'en', 'pt', 'fr', 'de'] as const;

export const LANGUAGE_LABELS: Record<string, string> = {
  es: 'Español',
  en: 'English',
  pt: 'Português',
  fr: 'Français',
  de: 'Deutsch',
};

// ============================================
// Timezones (most common)
// ============================================

export const COMMON_TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Mexico_City',
  'America/Bogota',
  'America/Lima',
  'America/Sao_Paulo',
  'America/Buenos_Aires',
  'Europe/London',
  'Europe/Paris',
  'Europe/Madrid',
  'Europe/Berlin',
  'UTC',
] as const;

// ============================================
// Auth Error Codes
// ============================================

export const AUTH_ERROR_CODES = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  USER_SUSPENDED: 'USER_SUSPENDED',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
  INVALID_TOKEN: 'INVALID_TOKEN',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  PASSWORD_TOO_WEAK: 'PASSWORD_TOO_WEAK',
  PASSWORDS_DONT_MATCH: 'PASSWORDS_DONT_MATCH',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
} as const;

export type AuthErrorCode = keyof typeof AUTH_ERROR_CODES;

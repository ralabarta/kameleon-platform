/**
 * @org/auth-types - Entities
 * 
 * Domain entities for authentication module.
 * Inspired by Odoo res.users + res.partner model.
 */

import type { UserId, Timestamps } from '@org/types';

// ============================================
// User Status and Roles
// ============================================

export type UserStatus = 'active' | 'inactive' | 'pending_verification' | 'suspended';

export type UserRole = 'admin' | 'user' | 'guest';

// ============================================
// User Entity
// ============================================

/**
 * Core user entity - authentication data
 * Maps to: Supabase auth.users in production / users table in dev
 */
export interface User extends Timestamps {
  id: UserId;
  email: string;
  emailVerified: boolean;
  lastSignIn: Date | null;
}

/**
 * User with profile data (most common use case)
 */
export interface UserWithProfile extends User {
  profile: UserProfile | null;
}

// ============================================
// User Profile (Extended - Odoo style)
// ============================================

/**
 * Extended user profile with Odoo-style fields.
 * Covers res.partner fields for comprehensive user data.
 */
export interface UserProfile extends Timestamps {
  id: string;
  userId: UserId;
  
  // Personal info (res.partner)
  firstName: string | null;
  lastName: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  
  // Contact info (res.partner)
  phone: string | null;
  mobile: string | null;
  
  // Professional (res.partner)
  title: string | null;  // Mr, Mrs, Dr, etc
  jobTitle: string | null;
  department: string | null;
  companyId: string | null;
  
  // Preferences (res.users)
  timezone: string;
  language: string;
  signature: string | null;  // Email signature
  
  // Custom preferences (JSON)
  preferences: UserPreferences | null;
}

/**
 * User preferences stored as JSON
 */
export interface UserPreferences {
  theme?: 'light' | 'dark' | 'system';
  notifications?: {
    email?: boolean;
    push?: boolean;
    sms?: boolean;
  };
  dateFormat?: string;
  numberFormat?: string;
  [key: string]: unknown;
}

// ============================================
// Company (Multi-tenant support)
// ============================================

/**
 * Company entity for multi-tenant support
 */
export interface Company extends Timestamps {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  website: string | null;
  vat: string | null;  // Tax ID
  address: CompanyAddress | null;
  logoUrl: string | null;
}

export interface CompanyAddress {
  street?: string;
  street2?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
}

// ============================================
// Session
// ============================================

/**
 * User session for session management
 */
export interface UserSession {
  id: string;
  userId: UserId;
  token: string;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: Date;
  createdAt: Date;
}

// ============================================
// Auth Claims (JWT payload)
// ============================================

/**
 * Claims stored in JWT token
 */
export interface AuthClaims {
  sub: UserId;  // subject = user id
  email: string;
  emailVerified: boolean;
  roles: UserRole[];
  iat?: number;  // issued at
  exp?: number;  // expiration
}

// ============================================
// Auth Result
// ============================================

/**
 * Result from authentication operations
 */
export interface AuthResult {
  user: UserWithProfile;
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;  // seconds
}

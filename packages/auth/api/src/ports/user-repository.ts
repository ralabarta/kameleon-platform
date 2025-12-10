/**
 * @org/auth-api - User Repository Port
 * 
 * Abstract interface for user data persistence.
 * Implemented by PrismaUserRepository in client apps.
 */

import type { User, UserWithProfile, UserProfile, CreateProfileDto, UpdateProfileDto } from '@org/auth-types';

/**
 * Create user data (internal use)
 */
export interface CreateUserData {
  id: string;
  email: string;
  passwordHash?: string;
  emailVerified?: boolean;
}

/**
 * User repository interface
 */
export interface UserRepository {
  // User operations
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByIdWithProfile(id: string): Promise<UserWithProfile | null>;
  findPasswordHash(id: string): Promise<string | null>;
  create(data: CreateUserData): Promise<User>;
  updateEmailVerified(id: string, verified: boolean): Promise<void>;
  updateLastSignIn(id: string): Promise<void>;
  updatePassword(id: string, passwordHash: string): Promise<void>;
  delete(id: string): Promise<void>;

  // Profile operations
  findProfileByUserId(userId: string): Promise<UserProfile | null>;
  createProfile(data: CreateProfileDto): Promise<UserProfile>;
  updateProfile(userId: string, data: UpdateProfileDto): Promise<UserProfile>;
  updateAvatar(userId: string, avatarUrl: string): Promise<void>;
}

/**
 * Session repository interface (optional, for session management)
 */
export interface SessionRepository {
  create(data: {
    userId: string;
    token: string;
    userAgent?: string;
    ipAddress?: string;
    expiresAt: Date;
  }): Promise<{ id: string }>;
  
  findByToken(token: string): Promise<{
    id: string;
    userId: string;
    expiresAt: Date;
  } | null>;
  
  findByUserId(userId: string): Promise<Array<{
    id: string;
    userAgent: string | null;
    ipAddress: string | null;
    createdAt: Date;
    expiresAt: Date;
  }>>;
  
  deleteById(id: string): Promise<void>;
  deleteByUserId(userId: string): Promise<void>;
  deleteExpired(): Promise<number>;
}

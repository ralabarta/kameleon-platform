/**
 * @org/auth-api - Auth Service Tests
 *
 * Comprehensive tests for AuthService including security tests.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuthService } from './auth.service';
import type { UserRepository } from '../ports/user-repository';
import type { AuthProvider } from '../ports/auth-provider';
import type { User, UserWithProfile, UserProfile } from '@org/auth-types';
import {
  EmailAlreadyExistsError,
  InvalidCredentialsError,
  UserNotFoundError,
  EmailNotVerifiedError,
} from '../errors';

// Mock implementations
const createMockUserRepository = (): UserRepository => ({
  findById: vi.fn(),
  findByEmail: vi.fn(),
  findByIdWithProfile: vi.fn(),
  findPasswordHash: vi.fn(),
  create: vi.fn(),
  updateEmailVerified: vi.fn(),
  updateLastSignIn: vi.fn(),
  updatePassword: vi.fn(),
  delete: vi.fn(),
  findProfileByUserId: vi.fn(),
  createProfile: vi.fn(),
  updateProfile: vi.fn(),
  updateAvatar: vi.fn(),
});

const createMockAuthProvider = (): AuthProvider => ({
  signUp: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  verifyToken: vi.fn(),
  refreshToken: vi.fn(),
  sendPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
  verifyEmail: vi.fn(),
  changePassword: vi.fn(),
  hashPassword: vi.fn(),
  comparePassword: vi.fn(),
});

describe('AuthService', () => {
  let service: AuthService;
  let mockRepository: UserRepository;
  let mockProvider: AuthProvider;

  beforeEach(() => {
    mockRepository = createMockUserRepository();
    mockProvider = createMockAuthProvider();
    service = new AuthService(mockRepository, {
      authProvider: mockProvider,
      requireEmailVerification: false,
    });
  });

  // ============================================
  // Sign Up Tests
  // ============================================

  describe('signUp', () => {
    it('should create user successfully', async () => {
      const dto = {
        email: 'test@example.com',
        password: 'TestPass123',
        firstName: 'John',
        lastName: 'Doe',
      };

      const mockUser: User = {
        id: 'user_123',
        email: dto.email,
        emailVerified: true,
        lastSignIn: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockProfile: UserProfile = {
        id: 'profile_123',
        userId: mockUser.id,
        firstName: dto.firstName,
        lastName: dto.lastName,
        displayName: 'John Doe',
        avatarUrl: null,
        phone: null,
        mobile: null,
        title: null,
        timezone: 'UTC',
        language: 'es',
        signature: null,
        preferences: null,
        companyId: null,
        jobTitle: null,
        department: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(mockRepository.findByEmail).mockResolvedValue(null);
      vi.mocked(mockRepository.create).mockResolvedValue(mockUser);
      vi.mocked(mockRepository.createProfile).mockResolvedValue(mockProfile);
      vi.mocked(mockProvider.hashPassword).mockResolvedValue('hashed-password');

      const result = await service.signUp(dto);

      expect(result.user.email).toBe(dto.email);
      expect(result.user.profile).toBeDefined();
      expect(result.accessToken).toBeDefined();
      expect(mockRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: dto.email,
          passwordHash: 'hashed-password',
        })
      );
    });

    it('should throw error if email already exists', async () => {
      const dto = {
        email: 'existing@example.com',
        password: 'TestPass123',
      };

      const existingUser: User = {
        id: 'user_existing',
        email: dto.email,
        emailVerified: true,
        lastSignIn: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(mockRepository.findByEmail).mockResolvedValue(existingUser);

      await expect(service.signUp(dto)).rejects.toThrow(EmailAlreadyExistsError);
      expect(mockRepository.create).not.toHaveBeenCalled();
    });

    it('should create profile with computed displayName', async () => {
      const dto = {
        email: 'test@example.com',
        password: 'TestPass123',
        firstName: 'Jane',
        lastName: 'Smith',
      };

      const mockUser: User = {
        id: 'user_123',
        email: dto.email,
        emailVerified: true,
        lastSignIn: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(mockRepository.findByEmail).mockResolvedValue(null);
      vi.mocked(mockRepository.create).mockResolvedValue(mockUser);
      vi.mocked(mockRepository.createProfile).mockImplementation(async (data) => ({
        id: 'profile_123',
        userId: data.userId,
        firstName: data.firstName || null,
        lastName: data.lastName || null,
        displayName: data.displayName || null,
        avatarUrl: null,
        phone: null,
        mobile: null,
        title: null,
        timezone: 'UTC',
        language: 'es',
        signature: null,
        preferences: null,
        companyId: null,
        jobTitle: null,
        department: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      vi.mocked(mockProvider.hashPassword).mockResolvedValue('hashed');

      await service.signUp(dto);

      expect(mockRepository.createProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          displayName: 'Jane Smith',
        })
      );
    });

    it('should handle signup with only firstName', async () => {
      const dto = {
        email: 'test@example.com',
        password: 'TestPass123',
        firstName: 'John',
      };

      const mockUser: User = {
        id: 'user_123',
        email: dto.email,
        emailVerified: true,
        lastSignIn: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(mockRepository.findByEmail).mockResolvedValue(null);
      vi.mocked(mockRepository.create).mockResolvedValue(mockUser);
      vi.mocked(mockRepository.createProfile).mockImplementation(async (data) => ({
        id: 'profile_123',
        userId: data.userId,
        firstName: data.firstName || null,
        lastName: data.lastName || null,
        displayName: data.displayName || null,
        avatarUrl: null,
        phone: null,
        mobile: null,
        title: null,
        timezone: 'UTC',
        language: 'es',
        signature: null,
        preferences: null,
        companyId: null,
        jobTitle: null,
        department: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      vi.mocked(mockProvider.hashPassword).mockResolvedValue('hashed');

      await service.signUp(dto);

      expect(mockRepository.createProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          displayName: 'John',
        })
      );
    });
  });

  // ============================================
  // Sign In Tests
  // ============================================

  describe('signIn', () => {
    it('should sign in user successfully', async () => {
      const dto = {
        email: 'test@example.com',
        password: 'TestPass123',
        rememberMe: false,
      };

      const mockUser: User = {
        id: 'user_123',
        email: dto.email,
        emailVerified: true,
        lastSignIn: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockUserWithProfile: UserWithProfile = {
        ...mockUser,
        profile: {
          id: 'profile_123',
          userId: mockUser.id,
          firstName: 'John',
          lastName: 'Doe',
          displayName: 'John Doe',
          avatarUrl: null,
          phone: null,
          mobile: null,
          title: null,
          timezone: 'UTC',
          language: 'es',
          signature: null,
          preferences: null,
          companyId: null,
          jobTitle: null,
          department: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      };

      vi.mocked(mockRepository.findByEmail).mockResolvedValue(mockUser);
      vi.mocked(mockRepository.findByIdWithProfile).mockResolvedValue(mockUserWithProfile);
      vi.mocked(mockRepository.updateLastSignIn).mockResolvedValue(undefined);

      const result = await service.signIn(dto);

      expect(result.user.email).toBe(dto.email);
      expect(mockRepository.updateLastSignIn).toHaveBeenCalledWith(mockUser.id);
    });

    it('should throw error for non-existent user', async () => {
      const dto = {
        email: 'nonexistent@example.com',
        password: 'TestPass123',
        rememberMe: false,
      };

      vi.mocked(mockRepository.findByEmail).mockResolvedValue(null);

      await expect(service.signIn(dto)).rejects.toThrow(InvalidCredentialsError);
    });

    it('should throw error if email not verified when required', async () => {
      const serviceWithVerification = new AuthService(mockRepository, {
        authProvider: mockProvider,
        requireEmailVerification: true,
      });

      const dto = {
        email: 'test@example.com',
        password: 'TestPass123',
        rememberMe: false,
      };

      const mockUser: User = {
        id: 'user_123',
        email: dto.email,
        emailVerified: false, // Not verified
        lastSignIn: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(mockRepository.findByEmail).mockResolvedValue(mockUser);

      await expect(serviceWithVerification.signIn(dto)).rejects.toThrow(
        EmailNotVerifiedError
      );
    });
  });

  // ============================================
  // Change Password Tests (Security Critical)
  // ============================================

  describe('changePassword', () => {
    it('should change password successfully with correct current password', async () => {
      const userId = 'user_123';
      const currentPassword = 'OldPass123';
      const newPassword = 'NewPass123';
      const currentHash = 'hashed-old-password';

      vi.mocked(mockRepository.findPasswordHash).mockResolvedValue(currentHash);
      vi.mocked(mockProvider.comparePassword).mockResolvedValue(true);
      vi.mocked(mockProvider.hashPassword).mockResolvedValue('hashed-new-password');
      vi.mocked(mockRepository.updatePassword).mockResolvedValue(undefined);

      await service.changePassword(userId, currentPassword, newPassword);

      expect(mockRepository.findPasswordHash).toHaveBeenCalledWith(userId);
      expect(mockProvider.comparePassword).toHaveBeenCalledWith(
        currentPassword,
        currentHash
      );
      expect(mockProvider.hashPassword).toHaveBeenCalledWith(newPassword);
      expect(mockRepository.updatePassword).toHaveBeenCalledWith(
        userId,
        'hashed-new-password'
      );
    });

    it('should throw error if user not found', async () => {
      const userId = 'nonexistent';
      const currentPassword = 'OldPass123';
      const newPassword = 'NewPass123';

      vi.mocked(mockRepository.findPasswordHash).mockResolvedValue(null);

      await expect(
        service.changePassword(userId, currentPassword, newPassword)
      ).rejects.toThrow(UserNotFoundError);

      expect(mockRepository.updatePassword).not.toHaveBeenCalled();
    });

    it('SECURITY: should throw error if current password is incorrect', async () => {
      const userId = 'user_123';
      const currentPassword = 'WrongPassword';
      const newPassword = 'NewPass123';
      const currentHash = 'hashed-old-password';

      vi.mocked(mockRepository.findPasswordHash).mockResolvedValue(currentHash);
      vi.mocked(mockProvider.comparePassword).mockResolvedValue(false); // Wrong password

      await expect(
        service.changePassword(userId, currentPassword, newPassword)
      ).rejects.toThrow(InvalidCredentialsError);

      expect(mockRepository.updatePassword).not.toHaveBeenCalled();
    });

    it('SECURITY: should not allow empty current password', async () => {
      const userId = 'user_123';
      const currentPassword = '';
      const newPassword = 'NewPass123';
      const currentHash = 'hashed-old-password';

      vi.mocked(mockRepository.findPasswordHash).mockResolvedValue(currentHash);
      vi.mocked(mockProvider.comparePassword).mockResolvedValue(false);

      await expect(
        service.changePassword(userId, currentPassword, newPassword)
      ).rejects.toThrow(InvalidCredentialsError);
    });

    it('SECURITY: should hash new password before storing', async () => {
      const userId = 'user_123';
      const currentPassword = 'OldPass123';
      const newPassword = 'NewPass123';
      const currentHash = 'hashed-old-password';
      const newHash = 'hashed-new-password';

      vi.mocked(mockRepository.findPasswordHash).mockResolvedValue(currentHash);
      vi.mocked(mockProvider.comparePassword).mockResolvedValue(true);
      vi.mocked(mockProvider.hashPassword).mockResolvedValue(newHash);
      vi.mocked(mockRepository.updatePassword).mockResolvedValue(undefined);

      await service.changePassword(userId, currentPassword, newPassword);

      expect(mockProvider.hashPassword).toHaveBeenCalledWith(newPassword);
      expect(mockRepository.updatePassword).toHaveBeenCalledWith(userId, newHash);
      // Ensure we're not storing the plain text password
      expect(mockRepository.updatePassword).not.toHaveBeenCalledWith(
        userId,
        newPassword
      );
    });

    it('SECURITY: should validate current password before any other operations', async () => {
      const userId = 'user_123';
      const currentPassword = 'WrongPassword';
      const newPassword = 'NewPass123';
      const currentHash = 'hashed-old-password';

      const comparePasswordMock = vi
        .mocked(mockProvider.comparePassword)
        .mockResolvedValue(false);
      const hashPasswordMock = vi.mocked(mockProvider.hashPassword);

      vi.mocked(mockRepository.findPasswordHash).mockResolvedValue(currentHash);

      await expect(
        service.changePassword(userId, currentPassword, newPassword)
      ).rejects.toThrow();

      // Verify hashPassword was never called (validation failed first)
      expect(hashPasswordMock).not.toHaveBeenCalled();
      expect(comparePasswordMock).toHaveBeenCalled();
    });
  });

  // ============================================
  // Get Current User Tests
  // ============================================

  describe('getCurrentUser', () => {
    it('should return current user from token', async () => {
      const token = 'valid-token';
      const userId = 'user_123';

      const mockUserWithProfile: UserWithProfile = {
        id: userId,
        email: 'test@example.com',
        emailVerified: true,
        lastSignIn: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        profile: {
          id: 'profile_123',
          userId,
          firstName: 'John',
          lastName: 'Doe',
          displayName: 'John Doe',
          avatarUrl: null,
          phone: null,
          mobile: null,
          title: null,
          timezone: 'UTC',
          language: 'es',
          signature: null,
          preferences: null,
          companyId: null,
          jobTitle: null,
          department: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      };

      vi.mocked(mockProvider.verifyToken).mockResolvedValue({
        sub: userId,
        email: 'test@example.com',
        emailVerified: true,
        roles: ['user'],
      });
      vi.mocked(mockRepository.findByIdWithProfile).mockResolvedValue(
        mockUserWithProfile
      );

      const result = await service.getCurrentUser(token);

      expect(result.id).toBe(userId);
      expect(mockProvider.verifyToken).toHaveBeenCalledWith(token);
    });

    it('should throw error if user not found after token verification', async () => {
      const token = 'valid-token';
      const userId = 'user_123';

      vi.mocked(mockProvider.verifyToken).mockResolvedValue({
        sub: userId,
        email: 'test@example.com',
        emailVerified: true,
        roles: ['user'],
      });
      vi.mocked(mockRepository.findByIdWithProfile).mockResolvedValue(null);

      await expect(service.getCurrentUser(token)).rejects.toThrow(UserNotFoundError);
    });
  });

  // ============================================
  // Refresh Token Tests
  // ============================================

  describe('refreshToken', () => {
    it('should refresh token successfully', async () => {
      const refreshToken = 'valid-refresh-token';
      const userId = 'user_123';

      const mockUserWithProfile: UserWithProfile = {
        id: userId,
        email: 'test@example.com',
        emailVerified: true,
        lastSignIn: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        profile: null,
      };

      vi.mocked(mockProvider.refreshToken).mockResolvedValue({
        user: {
          id: userId,
          email: 'test@example.com',
          emailVerified: true,
        },
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
        expiresIn: 3600,
      });
      vi.mocked(mockRepository.findByIdWithProfile).mockResolvedValue(
        mockUserWithProfile
      );

      const result = await service.refreshToken(refreshToken);

      expect(result.accessToken).toBe('new-access-token');
      expect(result.user.id).toBe(userId);
    });
  });

  // ============================================
  // Update Profile Tests
  // ============================================

  describe('updateProfile', () => {
    it('should update profile successfully', async () => {
      const userId = 'user_123';
      const dto = {
        firstName: 'Jane',
        lastName: 'Doe',
      };

      const mockUserWithProfile: UserWithProfile = {
        id: userId,
        email: 'test@example.com',
        emailVerified: true,
        lastSignIn: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        profile: {
          id: 'profile_123',
          userId,
          firstName: 'Jane',
          lastName: 'Doe',
          displayName: 'Jane Doe',
          avatarUrl: null,
          phone: null,
          mobile: null,
          title: null,
          timezone: 'UTC',
          language: 'es',
          signature: null,
          preferences: null,
          companyId: null,
          jobTitle: null,
          department: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      };

      vi.mocked(mockRepository.updateProfile).mockResolvedValue(mockUserWithProfile.profile!);
      vi.mocked(mockRepository.findByIdWithProfile).mockResolvedValue(
        mockUserWithProfile
      );

      const result = await service.updateProfile(userId, dto);

      expect(result.profile?.firstName).toBe('Jane');
      expect(mockRepository.updateProfile).toHaveBeenCalledWith(userId, dto);
    });

    it('should throw error if user not found', async () => {
      const userId = 'nonexistent';
      const dto = { firstName: 'Jane' };

      vi.mocked(mockRepository.updateProfile).mockResolvedValue({
        id: 'profile_123',
        userId,
        firstName: 'Jane',
        lastName: null,
        displayName: null,
        avatarUrl: null,
        phone: null,
        mobile: null,
        title: null,
        timezone: 'UTC',
        language: 'es',
        signature: null,
        preferences: null,
        companyId: null,
        jobTitle: null,
        department: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.mocked(mockRepository.findByIdWithProfile).mockResolvedValue(null);

      await expect(service.updateProfile(userId, dto)).rejects.toThrow(
        UserNotFoundError
      );
    });
  });

  // ============================================
  // Forgot Password Tests
  // ============================================

  describe('forgotPassword', () => {
    it('should send password reset for existing email', async () => {
      const email = 'test@example.com';

      const mockUser: User = {
        id: 'user_123',
        email,
        emailVerified: true,
        lastSignIn: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(mockRepository.findByEmail).mockResolvedValue(mockUser);
      vi.mocked(mockProvider.sendPasswordReset).mockResolvedValue(undefined);

      await service.forgotPassword(email);

      expect(mockProvider.sendPasswordReset).toHaveBeenCalledWith(email);
    });

    it('should not reveal if email does not exist (security)', async () => {
      const email = 'nonexistent@example.com';

      vi.mocked(mockRepository.findByEmail).mockResolvedValue(null);

      // Should not throw error (security best practice)
      await expect(service.forgotPassword(email)).resolves.not.toThrow();

      // Should not send email
      expect(mockProvider.sendPasswordReset).not.toHaveBeenCalled();
    });
  });

  // ============================================
  // Sign Out Tests
  // ============================================

  describe('signOut', () => {
    it('should sign out successfully', async () => {
      const token = 'valid-token';

      vi.mocked(mockProvider.signOut).mockResolvedValue(undefined);

      await service.signOut(token);

      expect(mockProvider.signOut).toHaveBeenCalledWith(token);
    });
  });
});

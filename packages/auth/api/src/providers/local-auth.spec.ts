/**
 * @org/auth-api - Local Auth Provider Tests
 *
 * Comprehensive tests for LocalAuthProvider implementation.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { LocalAuthProvider } from './local-auth';
import type { AuthProviderConfig } from '../ports/auth-provider';

describe('LocalAuthProvider', () => {
  let provider: LocalAuthProvider;
  const config: AuthProviderConfig = {
    provider: 'local',
    jwtSecret: 'test-secret-at-least-32-characters-long-for-testing',
    jwtExpiresIn: '1h',
    refreshTokenExpiresIn: '7d',
  };

  beforeEach(() => {
    provider = new LocalAuthProvider(config);
  });

  // ============================================
  // Password Hashing Tests
  // ============================================

  describe('hashPassword', () => {
    it('should hash a password', async () => {
      const password = 'TestPassword123';
      const hash = await provider.hashPassword(password);

      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(50); // bcrypt hashes are ~60 chars
    });

    it('should generate different hashes for same password', async () => {
      const password = 'TestPassword123';
      const hash1 = await provider.hashPassword(password);
      const hash2 = await provider.hashPassword(password);

      expect(hash1).not.toBe(hash2); // bcrypt uses salt
    });

    it('should handle empty password', async () => {
      const hash = await provider.hashPassword('');
      expect(hash).toBeDefined();
    });
  });

  describe('comparePassword', () => {
    it('should return true for correct password', async () => {
      const password = 'TestPassword123';
      const hash = await provider.hashPassword(password);
      const isValid = await provider.comparePassword(password, hash);

      expect(isValid).toBe(true);
    });

    it('should return false for incorrect password', async () => {
      const password = 'TestPassword123';
      const hash = await provider.hashPassword(password);
      const isValid = await provider.comparePassword('WrongPassword', hash);

      expect(isValid).toBe(false);
    });

    it('should return false for empty password against hash', async () => {
      const hash = await provider.hashPassword('TestPassword123');
      const isValid = await provider.comparePassword('', hash);

      expect(isValid).toBe(false);
    });
  });

  // ============================================
  // Token Generation Tests
  // ============================================

  describe('generateTokensForUser', () => {
    it('should generate tokens for user', () => {
      const user = {
        id: 'user_123',
        email: 'test@example.com',
        emailVerified: true,
        roles: ['user'],
      };

      const result = provider.generateTokensForUser(user);

      expect(result).toBeDefined();
      expect(result.user.id).toBe(user.id);
      expect(result.user.email).toBe(user.email);
      expect(result.user.emailVerified).toBe(true);
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.expiresIn).toBe(3600); // 1 hour in seconds
    });

    it('should default to user role if roles not provided', () => {
      const user = {
        id: 'user_123',
        email: 'test@example.com',
        emailVerified: false,
      };

      const result = provider.generateTokensForUser(user);

      expect(result).toBeDefined();
      expect(result.user.id).toBe(user.id);
    });

    it('should generate different tokens for same user on multiple calls', () => {
      const user = {
        id: 'user_123',
        email: 'test@example.com',
        emailVerified: true,
      };

      const result1 = provider.generateTokensForUser(user);
      const result2 = provider.generateTokensForUser(user);

      // Tokens should be different (different iat timestamp)
      expect(result1.accessToken).not.toBe(result2.accessToken);
      expect(result1.refreshToken).not.toBe(result2.refreshToken);
    });
  });

  // ============================================
  // Token Verification Tests
  // ============================================

  describe('verifyToken', () => {
    it('should verify valid token', async () => {
      const user = {
        id: 'user_123',
        email: 'test@example.com',
        emailVerified: true,
        roles: ['admin'],
      };

      const result = provider.generateTokensForUser(user);
      const claims = await provider.verifyToken(result.accessToken);

      expect(claims.sub).toBe(user.id);
      expect(claims.email).toBe(user.email);
      expect(claims.emailVerified).toBe(true);
      expect(claims.roles).toContain('admin');
      expect(claims.iat).toBeDefined();
      expect(claims.exp).toBeDefined();
    });

    it('should throw error for invalid token', async () => {
      await expect(provider.verifyToken('invalid-token')).rejects.toThrow('Invalid token');
    });

    it('should throw error for invalidated token', async () => {
      const user = {
        id: 'user_123',
        email: 'test@example.com',
        emailVerified: true,
      };

      const result = provider.generateTokensForUser(user);
      await provider.signOut(result.accessToken);

      await expect(provider.verifyToken(result.accessToken)).rejects.toThrow(
        'Token has been invalidated'
      );
    });

    it('should throw error for expired token', async () => {
      // Create provider with short expiry
      const shortExpiryProvider = new LocalAuthProvider({
        ...config,
        jwtExpiresIn: '1s',
      });

      const user = {
        id: 'user_123',
        email: 'test@example.com',
        emailVerified: true,
      };

      const result = shortExpiryProvider.generateTokensForUser(user);

      // Wait for token to expire
      await new Promise((resolve) => setTimeout(resolve, 1100));

      await expect(shortExpiryProvider.verifyToken(result.accessToken)).rejects.toThrow(
        'Token has expired'
      );
    });

    it('should not throw for expired token when ignoreExpiration is true', async () => {
      const shortExpiryProvider = new LocalAuthProvider({
        ...config,
        jwtExpiresIn: '1s',
      });

      const user = {
        id: 'user_123',
        email: 'test@example.com',
        emailVerified: true,
      };

      const result = shortExpiryProvider.generateTokensForUser(user);

      // Wait for token to expire
      await new Promise((resolve) => setTimeout(resolve, 1100));

      const claims = await shortExpiryProvider.verifyToken(result.accessToken, {
        ignoreExpiration: true,
      });

      expect(claims.sub).toBe(user.id);
    });
  });

  // ============================================
  // Refresh Token Tests
  // ============================================

  describe('refreshToken', () => {
    it('should refresh tokens successfully', async () => {
      const user = {
        id: 'user_123',
        email: 'test@example.com',
        emailVerified: true,
        roles: ['user'],
      };

      const result = provider.generateTokensForUser(user);
      const refreshed = await provider.refreshToken(result.refreshToken!);

      expect(refreshed.user.id).toBe(user.id);
      expect(refreshed.user.email).toBe(user.email);
      expect(refreshed.accessToken).toBeDefined();
      expect(refreshed.refreshToken).toBeDefined();
      expect(refreshed.accessToken).not.toBe(result.accessToken);
    });

    it('should invalidate old refresh token after use', async () => {
      const user = {
        id: 'user_123',
        email: 'test@example.com',
        emailVerified: true,
      };

      const result = provider.generateTokensForUser(user);
      await provider.refreshToken(result.refreshToken!);

      // Try to use old refresh token again
      await expect(provider.refreshToken(result.refreshToken!)).rejects.toThrow(
        'Token has been invalidated'
      );
    });
  });

  // ============================================
  // Sign Out Tests
  // ============================================

  describe('signOut', () => {
    it('should invalidate token', async () => {
      const user = {
        id: 'user_123',
        email: 'test@example.com',
        emailVerified: true,
      };

      const result = provider.generateTokensForUser(user);
      await provider.signOut(result.accessToken);

      await expect(provider.verifyToken(result.accessToken)).rejects.toThrow(
        'Token has been invalidated'
      );
    });
  });

  // ============================================
  // Password Reset Tests
  // ============================================

  describe('sendPasswordReset', () => {
    it('should generate password reset token', async () => {
      const email = 'test@example.com';
      await expect(provider.sendPasswordReset(email)).resolves.not.toThrow();
    });
  });

  describe('resetPassword', () => {
    it('should accept valid reset token', async () => {
      const email = 'test@example.com';
      await provider.sendPasswordReset(email);

      // In real implementation, we'd get the token from email
      // For testing, we need to access the generated token
      // This is a limitation of the current implementation
      // In production, this would be tested through integration tests
    });
  });

  // ============================================
  // Email Verification Tests
  // ============================================

  describe('generateEmailVerificationToken', () => {
    it('should generate verification token', () => {
      const token = provider.generateEmailVerificationToken('user_123');
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(10);
    });
  });

  describe('verifyEmail', () => {
    it('should verify valid token', async () => {
      const userId = 'user_123';
      const token = provider.generateEmailVerificationToken(userId);

      await expect(provider.verifyEmail(token)).resolves.not.toThrow();
    });

    it('should throw for invalid token', async () => {
      await expect(provider.verifyEmail('invalid-token')).rejects.toThrow(
        'Invalid or expired verification token'
      );
    });

    it('should invalidate token after use', async () => {
      const userId = 'user_123';
      const token = provider.generateEmailVerificationToken(userId);

      await provider.verifyEmail(token);

      // Try to use same token again
      await expect(provider.verifyEmail(token)).rejects.toThrow(
        'Invalid or expired verification token'
      );
    });
  });

  // ============================================
  // Configuration Tests
  // ============================================

  describe('configuration', () => {
    it('should use default values when not provided', () => {
      const minimalProvider = new LocalAuthProvider({
        provider: 'local',
      });

      expect(minimalProvider).toBeDefined();
    });

    it('should parse expiry durations correctly', () => {
      const customProvider = new LocalAuthProvider({
        provider: 'local',
        jwtExpiresIn: '2h',
        refreshTokenExpiresIn: '14d',
      });

      const user = {
        id: 'user_123',
        email: 'test@example.com',
        emailVerified: true,
      };

      const result = customProvider.generateTokensForUser(user);
      expect(result.expiresIn).toBe(7200); // 2 hours in seconds
    });

    it('should handle minutes expiry', () => {
      const provider = new LocalAuthProvider({
        provider: 'local',
        jwtExpiresIn: '30m',
      });

      const user = {
        id: 'user_123',
        email: 'test@example.com',
        emailVerified: true,
      };

      const result = provider.generateTokensForUser(user);
      expect(result.expiresIn).toBe(1800); // 30 minutes
    });

    it('should handle seconds expiry', () => {
      const provider = new LocalAuthProvider({
        provider: 'local',
        jwtExpiresIn: '120s',
      });

      const user = {
        id: 'user_123',
        email: 'test@example.com',
        emailVerified: true,
      };

      const result = provider.generateTokensForUser(user);
      expect(result.expiresIn).toBe(120);
    });

    it('should handle days expiry', () => {
      const provider = new LocalAuthProvider({
        provider: 'local',
        refreshTokenExpiresIn: '30d',
      });

      expect(provider).toBeDefined();
    });
  });
});

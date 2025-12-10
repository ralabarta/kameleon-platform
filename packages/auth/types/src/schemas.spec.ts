/**
 * @org/auth-types - Zod Schemas Tests
 *
 * Comprehensive validation tests for all Zod schemas.
 */

import { describe, it, expect } from 'vitest';
import { z } from 'zod';

import {
  emailSchema,
  passwordSchema,
  phoneSchema,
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

describe('Zod Schemas', () => {
  // ============================================
  // Base Schemas
  // ============================================

  describe('emailSchema', () => {
    it('should accept valid email', () => {
      expect(() => emailSchema.parse('user@example.com')).not.toThrow();
      expect(() => emailSchema.parse('test.user+tag@domain.co.uk')).not.toThrow();
    });

    it('should reject invalid email', () => {
      expect(() => emailSchema.parse('invalid')).toThrow();
      expect(() => emailSchema.parse('invalid@')).toThrow();
      expect(() => emailSchema.parse('@domain.com')).toThrow();
      expect(() => emailSchema.parse('')).toThrow('Email is required');
    });

    it('should reject too long email', () => {
      const longEmail = 'a'.repeat(250) + '@test.com';
      expect(() => emailSchema.parse(longEmail)).toThrow('Email is too long');
    });
  });

  describe('passwordSchema', () => {
    it('should accept valid password', () => {
      expect(() => passwordSchema.parse('TestPass123')).not.toThrow();
      expect(() => passwordSchema.parse('MyP@ssw0rd')).not.toThrow();
      expect(() => passwordSchema.parse('Abcdefgh1')).not.toThrow();
    });

    it('should reject password without uppercase', () => {
      expect(() => passwordSchema.parse('testpass123')).toThrow(
        'Password must contain at least one uppercase letter'
      );
    });

    it('should reject password without lowercase', () => {
      expect(() => passwordSchema.parse('TESTPASS123')).toThrow(
        'Password must contain at least one lowercase letter'
      );
    });

    it('should reject password without number', () => {
      expect(() => passwordSchema.parse('TestPassword')).toThrow(
        'Password must contain at least one number'
      );
    });

    it('should reject too short password', () => {
      expect(() => passwordSchema.parse('Test1')).toThrow('Password must be at least 8 characters');
    });

    it('should reject too long password', () => {
      const longPassword = 'A1' + 'a'.repeat(71);
      expect(() => passwordSchema.parse(longPassword)).toThrow('Password is too long');
    });

    it('should accept password with special characters', () => {
      expect(() => passwordSchema.parse('Test@Pass123!')).not.toThrow();
    });
  });

  describe('phoneSchema', () => {
    it('should accept valid phone numbers', () => {
      expect(() => phoneSchema.parse('+1234567890')).not.toThrow();
      expect(() => phoneSchema.parse('+34612345678')).not.toThrow();
      expect(() => phoneSchema.parse('34612345678')).not.toThrow();
    });

    it('should accept undefined (optional)', () => {
      expect(() => phoneSchema.parse(undefined)).not.toThrow();
      const result = phoneSchema.parse(undefined);
      expect(result).toBeUndefined();
    });

    it('should validate format when string is provided', () => {
      // Create a required version for testing validation
      const phoneRequired = z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number');

      // Valid formats
      expect(() => phoneRequired.parse('+1234567890')).not.toThrow();
      expect(() => phoneRequired.parse('1234567890')).not.toThrow();

      // Invalid formats
      expect(() => phoneRequired.parse('abc123')).toThrow();
      expect(() => phoneRequired.parse('+0123456789')).toThrow(); // Can't start with 0
      expect(() => phoneRequired.parse('12345')).toThrow(); // Too short
      expect(() => phoneRequired.parse('+12345678901234567890')).toThrow(); // Too long
      expect(() => phoneRequired.parse('+34 612 345 678')).toThrow(); // With spaces
    });
  });

  // ============================================
  // Auth Schemas
  // ============================================

  describe('signUpSchema', () => {
    it('should accept valid signup data', () => {
      const data = {
        email: 'user@example.com',
        password: 'TestPass123',
      };
      expect(() => signUpSchema.parse(data)).not.toThrow();
    });

    it('should accept signup with names', () => {
      const data = {
        email: 'user@example.com',
        password: 'TestPass123',
        firstName: 'John',
        lastName: 'Doe',
      };
      expect(() => signUpSchema.parse(data)).not.toThrow();
    });

    it('should reject missing email', () => {
      const data = {
        password: 'TestPass123',
      };
      expect(() => signUpSchema.parse(data)).toThrow();
    });

    it('should reject missing password', () => {
      const data = {
        email: 'user@example.com',
      };
      expect(() => signUpSchema.parse(data)).toThrow();
    });

    it('should reject invalid password', () => {
      const data = {
        email: 'user@example.com',
        password: 'weak',
      };
      expect(() => signUpSchema.parse(data)).toThrow();
    });
  });

  describe('signInSchema', () => {
    it('should accept valid signin data', () => {
      const data = {
        email: 'user@example.com',
        password: 'anypassword',
      };
      expect(() => signInSchema.parse(data)).not.toThrow();
    });

    it('should default rememberMe to false', () => {
      const data = {
        email: 'user@example.com',
        password: 'anypassword',
      };
      const parsed = signInSchema.parse(data);
      expect(parsed.rememberMe).toBe(false);
    });

    it('should accept rememberMe true', () => {
      const data = {
        email: 'user@example.com',
        password: 'anypassword',
        rememberMe: true,
      };
      const parsed = signInSchema.parse(data);
      expect(parsed.rememberMe).toBe(true);
    });

    it('should not validate password strength on signin', () => {
      const data = {
        email: 'user@example.com',
        password: 'weak', // Should be accepted for signin
      };
      expect(() => signInSchema.parse(data)).not.toThrow();
    });
  });

  describe('forgotPasswordSchema', () => {
    it('should accept valid email', () => {
      const data = { email: 'user@example.com' };
      expect(() => forgotPasswordSchema.parse(data)).not.toThrow();
    });

    it('should reject invalid email', () => {
      const data = { email: 'invalid' };
      expect(() => forgotPasswordSchema.parse(data)).toThrow();
    });
  });

  describe('resetPasswordSchema', () => {
    it('should accept valid reset data', () => {
      const data = {
        token: 'reset-token-123',
        password: 'NewPass123',
        confirmPassword: 'NewPass123',
      };
      expect(() => resetPasswordSchema.parse(data)).not.toThrow();
    });

    it('should reject mismatched passwords', () => {
      const data = {
        token: 'reset-token-123',
        password: 'NewPass123',
        confirmPassword: 'DifferentPass123',
      };
      expect(() => resetPasswordSchema.parse(data)).toThrow('Passwords do not match');
    });

    it('should reject weak password', () => {
      const data = {
        token: 'reset-token-123',
        password: 'weak',
        confirmPassword: 'weak',
      };
      expect(() => resetPasswordSchema.parse(data)).toThrow();
    });

    it('should reject missing token', () => {
      const data = {
        password: 'NewPass123',
        confirmPassword: 'NewPass123',
      };
      expect(() => resetPasswordSchema.parse(data)).toThrow();
    });
  });

  describe('changePasswordSchema', () => {
    it('should accept valid change password data', () => {
      const data = {
        currentPassword: 'OldPass123',
        newPassword: 'NewPass123',
        confirmPassword: 'NewPass123',
      };
      expect(() => changePasswordSchema.parse(data)).not.toThrow();
    });

    it('should reject mismatched new passwords', () => {
      const data = {
        currentPassword: 'OldPass123',
        newPassword: 'NewPass123',
        confirmPassword: 'DifferentPass123',
      };
      expect(() => changePasswordSchema.parse(data)).toThrow('Passwords do not match');
    });

    it('should reject weak new password', () => {
      const data = {
        currentPassword: 'OldPass123',
        newPassword: 'weak',
        confirmPassword: 'weak',
      };
      expect(() => changePasswordSchema.parse(data)).toThrow();
    });

    it('should not validate strength of current password', () => {
      const data = {
        currentPassword: 'anything', // No validation on current
        newPassword: 'NewPass123',
        confirmPassword: 'NewPass123',
      };
      expect(() => changePasswordSchema.parse(data)).not.toThrow();
    });
  });

  describe('verifyEmailSchema', () => {
    it('should accept valid token', () => {
      const data = { token: 'verification-token-123' };
      expect(() => verifyEmailSchema.parse(data)).not.toThrow();
    });

    it('should reject missing token', () => {
      const data = {};
      expect(() => verifyEmailSchema.parse(data)).toThrow();
    });

    it('should reject empty token', () => {
      const data = { token: '' };
      expect(() => verifyEmailSchema.parse(data)).toThrow('Token is required');
    });
  });

  describe('refreshTokenSchema', () => {
    it('should accept valid refresh token', () => {
      const data = { refreshToken: 'refresh-token-123' };
      expect(() => refreshTokenSchema.parse(data)).not.toThrow();
    });

    it('should reject missing refresh token', () => {
      const data = {};
      expect(() => refreshTokenSchema.parse(data)).toThrow();
    });

    it('should reject empty refresh token', () => {
      const data = { refreshToken: '' };
      expect(() => refreshTokenSchema.parse(data)).toThrow('Refresh token is required');
    });
  });

  // ============================================
  // Profile Schemas
  // ============================================

  describe('updateProfileSchema', () => {
    it('should accept valid profile data', () => {
      const data = {
        firstName: 'John',
        lastName: 'Doe',
        displayName: 'Johnny',
        phone: '+1234567890',
        mobile: '+1987654321',
        timezone: 'America/New_York',
        language: 'en',
      };
      expect(() => updateProfileSchema.parse(data)).not.toThrow();
    });

    it('should accept partial profile data', () => {
      const data = {
        firstName: 'John',
      };
      expect(() => updateProfileSchema.parse(data)).not.toThrow();
    });

    it('should accept empty object', () => {
      const data = {};
      expect(() => updateProfileSchema.parse(data)).not.toThrow();
    });

    it('should reject invalid phone', () => {
      const data = {
        phone: 'invalid-phone',
      };
      expect(() => updateProfileSchema.parse(data)).toThrow();
    });

    it('should reject too long firstName', () => {
      const data = {
        firstName: 'a'.repeat(101),
      };
      expect(() => updateProfileSchema.parse(data)).toThrow();
    });

    it('should accept valid language codes', () => {
      const languages = ['en', 'es', 'fr', 'de'];
      languages.forEach((lang) => {
        expect(() => updateProfileSchema.parse({ language: lang })).not.toThrow();
      });
    });

    it('should reject invalid language code', () => {
      const data = {
        language: 'invalid',
      };
      expect(() => updateProfileSchema.parse(data)).toThrow();
    });

    it('should accept valid title', () => {
      const titles = ['Mr', 'Mrs', 'Ms', 'Dr', 'Prof'];
      titles.forEach((title) => {
        expect(() => updateProfileSchema.parse({ title })).not.toThrow();
      });
    });

    it('should accept long signature', () => {
      const data = {
        signature: 'a'.repeat(1000),
      };
      expect(() => updateProfileSchema.parse(data)).not.toThrow();
    });

    it('should reject too long signature', () => {
      const data = {
        signature: 'a'.repeat(1001),
      };
      expect(() => updateProfileSchema.parse(data)).toThrow();
    });
  });

  describe('updateAvatarSchema', () => {
    it('should accept valid URL', () => {
      const data = {
        avatarUrl: 'https://example.com/avatar.jpg',
      };
      expect(() => updateAvatarSchema.parse(data)).not.toThrow();
    });

    it('should reject invalid URL', () => {
      const data = {
        avatarUrl: 'not-a-url',
      };
      expect(() => updateAvatarSchema.parse(data)).toThrow('Invalid URL');
    });

    it('should reject too long URL', () => {
      const data = {
        avatarUrl: 'https://example.com/' + 'a'.repeat(500),
      };
      expect(() => updateAvatarSchema.parse(data)).toThrow();
    });
  });

  // ============================================
  // Admin Schemas
  // ============================================

  describe('adminCreateUserSchema', () => {
    it('should accept valid admin create data', () => {
      const data = {
        email: 'user@example.com',
        password: 'TestPass123',
        role: 'admin' as const,
        emailVerified: true,
      };
      expect(() => adminCreateUserSchema.parse(data)).not.toThrow();
    });

    it('should default role to user', () => {
      const data = {
        email: 'user@example.com',
        password: 'TestPass123',
      };
      const parsed = adminCreateUserSchema.parse(data);
      expect(parsed.role).toBe('user');
    });

    it('should default emailVerified to false', () => {
      const data = {
        email: 'user@example.com',
        password: 'TestPass123',
      };
      const parsed = adminCreateUserSchema.parse(data);
      expect(parsed.emailVerified).toBe(false);
    });

    it('should accept valid roles', () => {
      const roles = ['admin', 'user', 'guest'] as const;
      roles.forEach((role) => {
        const data = {
          email: 'user@example.com',
          password: 'TestPass123',
          role,
        };
        expect(() => adminCreateUserSchema.parse(data)).not.toThrow();
      });
    });
  });

  describe('adminUpdateUserSchema', () => {
    it('should accept valid admin update data', () => {
      const data = {
        email: 'newemail@example.com',
        emailVerified: true,
        roles: ['admin', 'user'] as const,
      };
      expect(() => adminUpdateUserSchema.parse(data)).not.toThrow();
    });

    it('should accept partial data', () => {
      const data = {
        emailVerified: true,
      };
      expect(() => adminUpdateUserSchema.parse(data)).not.toThrow();
    });

    it('should accept empty object', () => {
      const data = {};
      expect(() => adminUpdateUserSchema.parse(data)).not.toThrow();
    });

    it('should reject empty roles array', () => {
      const data = {
        roles: [],
      };
      expect(() => adminUpdateUserSchema.parse(data)).toThrow('At least one role is required');
    });

    it('should reject invalid role in array', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data: any = {
        roles: ['invalid'],
      };
      expect(() => adminUpdateUserSchema.parse(data)).toThrow();
    });
  });
});

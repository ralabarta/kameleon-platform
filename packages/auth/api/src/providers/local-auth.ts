/**
 * @org/auth-api - Local Auth Provider
 * 
 * Authentication provider for development using bcrypt + JWT.
 * Does not require external services.
 */

import type { AuthClaims } from '@org/auth-types';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import type { AuthProvider, AuthProviderResult, VerifyTokenOptions, AuthProviderConfig } from '../ports/auth-provider';

const SALT_ROUNDS = 10;
const DEFAULT_EXPIRES_IN = '1h';
const DEFAULT_REFRESH_EXPIRES_IN = '7d';

/**
 * Local auth provider implementation.
 * Uses bcrypt for password hashing and JWT for tokens.
 */
export class LocalAuthProvider implements AuthProvider {
  private jwtSecret: string;
  private accessTokenExpiresInSec: number;
  private refreshTokenExpiresInSec: number;
  
  // In-memory storage for tokens (development only)
  private invalidatedTokens: Set<string> = new Set();
  private passwordResetTokens: Map<string, { email: string; expiresAt: Date }> = new Map();
  private emailVerificationTokens: Map<string, { userId: string; expiresAt: Date }> = new Map();

  constructor(config: AuthProviderConfig) {
    this.jwtSecret = config.jwtSecret || 'dev-secret-change-in-production-minimum-32-chars';
    this.accessTokenExpiresInSec = this.parseExpiresIn(config.jwtExpiresIn || DEFAULT_EXPIRES_IN);
    this.refreshTokenExpiresInSec = this.parseExpiresIn(config.refreshTokenExpiresIn || DEFAULT_REFRESH_EXPIRES_IN);
    
    if (this.jwtSecret.length < 32) {
      console.warn('[LocalAuthProvider] JWT secret should be at least 32 characters for security');
    }
  }

  async signUp(_email: string, _password: string): Promise<AuthProviderResult> {
    // Note: User creation is handled by AuthService using UserRepository
    // This method just returns the token structure
    const userId = this.generateUserId();
    
    const accessToken = this.generateAccessToken({ sub: userId, email: _email, emailVerified: false, roles: ['user'] });
    const refreshToken = this.generateRefreshToken(userId);
    
    return {
      user: { id: userId, email: _email, emailVerified: false },
      accessToken,
      refreshToken,
      expiresIn: this.accessTokenExpiresInSec,
    };
  }

  async signIn(_email: string, _password: string): Promise<AuthProviderResult> {
    // Note: Password verification is done by AuthService using UserRepository
    // This method just generates tokens
    throw new Error('signIn should be called through AuthService which handles user lookup');
  }

  /**
   * Generate tokens for a verified user (called by AuthService)
   */
  generateTokensForUser(user: { id: string; email: string; emailVerified: boolean; roles?: string[] }): AuthProviderResult {
    const accessToken = this.generateAccessToken({
      sub: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      roles: (user.roles || ['user']) as AuthClaims['roles'],
    });
    const refreshToken = this.generateRefreshToken(user.id);
    
    return {
      user: { id: user.id, email: user.email, emailVerified: user.emailVerified },
      accessToken,
      refreshToken,
      expiresIn: this.accessTokenExpiresInSec,
    };
  }

  async signOut(token: string): Promise<void> {
    this.invalidatedTokens.add(token);
  }

  async verifyToken(token: string, options?: VerifyTokenOptions): Promise<AuthClaims> {
    if (this.invalidatedTokens.has(token)) {
      throw new Error('Token has been invalidated');
    }
    
    try {
      const decoded = jwt.verify(token, this.jwtSecret, {
        ignoreExpiration: options?.ignoreExpiration,
      }) as AuthClaims;
      
      return decoded;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error('Token has expired');
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new Error('Invalid token');
      }
      throw error;
    }
  }

  async refreshToken(refreshToken: string): Promise<AuthProviderResult> {
    const claims = await this.verifyToken(refreshToken);
    
    const newAccessToken = this.generateAccessToken({
      sub: claims.sub,
      email: claims.email,
      emailVerified: claims.emailVerified,
      roles: claims.roles,
    });
    const newRefreshToken = this.generateRefreshToken(claims.sub);
    
    // Invalidate old refresh token
    this.invalidatedTokens.add(refreshToken);
    
    return {
      user: { id: claims.sub, email: claims.email, emailVerified: claims.emailVerified },
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresIn: this.accessTokenExpiresInSec,
    };
  }

  async sendPasswordReset(email: string): Promise<void> {
    const token = this.generateRandomToken();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    
    this.passwordResetTokens.set(token, { email, expiresAt });
    
    // In production, send email here
    console.warn(`[LocalAuthProvider] Password reset token for ${email}: ${token}`);
  }

  async resetPassword(token: string, _newPassword: string): Promise<void> {
    const resetData = this.passwordResetTokens.get(token);
    
    if (!resetData) {
      throw new Error('Invalid or expired reset token');
    }
    
    if (resetData.expiresAt < new Date()) {
      this.passwordResetTokens.delete(token);
      throw new Error('Reset token has expired');
    }
    
    // Password update is handled by AuthService
    this.passwordResetTokens.delete(token);
  }

  async verifyEmail(token: string): Promise<void> {
    const verifyData = this.emailVerificationTokens.get(token);
    
    if (!verifyData) {
      throw new Error('Invalid or expired verification token');
    }
    
    if (verifyData.expiresAt < new Date()) {
      this.emailVerificationTokens.delete(token);
      throw new Error('Verification token has expired');
    }
    
    this.emailVerificationTokens.delete(token);
  }

  async changePassword(_userId: string, _currentPassword: string, _newPassword: string): Promise<void> {
    // Verification is handled by AuthService
    // This is a no-op in local provider
  }

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  // Helper methods
  
  private generateAccessToken(claims: AuthClaims): string {
    return jwt.sign(claims, this.jwtSecret, {
      expiresIn: this.accessTokenExpiresInSec,
    });
  }

  private generateRefreshToken(userId: string): string {
    return jwt.sign(
      { sub: userId, type: 'refresh' },
      this.jwtSecret,
      { expiresIn: this.refreshTokenExpiresInSec }
    );
  }

  private generateUserId(): string {
    return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateRandomToken(): string {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
  }

  private parseExpiresIn(duration: string): number {
    const match = duration.match(/^(\d+)([smhd])$/);
    if (!match || !match[1] || !match[2]) return 3600; // default 1 hour
    
    const value = parseInt(match[1], 10);
    const unit = match[2];
    
    switch (unit) {
      case 's': return value;
      case 'm': return value * 60;
      case 'h': return value * 3600;
      case 'd': return value * 86400;
      default: return 3600;
    }
  }

  /**
   * Generate email verification token
   */
  generateEmailVerificationToken(userId: string): string {
    const token = this.generateRandomToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    
    this.emailVerificationTokens.set(token, { userId, expiresAt });
    
    return token;
  }

  /**
   * Get email from password reset token
   */
  getEmailFromResetToken(token: string): string | null {
    const data = this.passwordResetTokens.get(token);
    return data?.email || null;
  }
}

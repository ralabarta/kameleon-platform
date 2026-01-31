/**
 * @org/auth-api - Auth Service
 * 
 * Core authentication service that orchestrates auth operations.
 * Uses AuthProvider for token/password operations and UserRepository for persistence.
 */

import type { 
  AuthResult, 
  UserWithProfile,
  SignUpDto,
  SignInDto,
  UpdateProfileDto,
  CreateProfileDto,
} from '@org/auth-types';

import {
  UserNotFoundError,
  InvalidCredentialsError,
  EmailAlreadyExistsError,
  EmailNotVerifiedError,
  InvalidTokenError,
} from '../errors';
import type { AuthProvider, AuthProviderConfig } from '../ports/auth-provider';
import type { UserRepository } from '../ports/user-repository';
import { LocalAuthProvider } from '../providers/local-auth';

/**
 * Auth service configuration
 */
export interface AuthServiceConfig {
  authProvider?: AuthProvider;
  authProviderConfig?: AuthProviderConfig;
  requireEmailVerification?: boolean;
}

/**
 * Extended AuthProvider with generateTokensForUser method
 */
interface ExtendedAuthProvider extends AuthProvider {
  generateTokensForUser?: (user: { id: string; email: string; emailVerified: boolean; roles?: string[] }) => {
    accessToken: string;
    refreshToken?: string;
    expiresIn: number;
  };
}

/**
 * AuthService - orchestrates authentication operations
 */
export class AuthService {
  private authProvider: ExtendedAuthProvider;
  private requireEmailVerification: boolean;

  constructor(
    private userRepository: UserRepository,
    config: AuthServiceConfig = {}
  ) {
    // Create auth provider
    if (config.authProvider) {
      this.authProvider = config.authProvider;
    } else {
      const providerConfig = config.authProviderConfig || {
        provider: 'local' as const,
        jwtSecret: process.env['JWT_SECRET'],
        jwtExpiresIn: process.env['JWT_EXPIRES_IN'] || '1h',
        refreshTokenExpiresIn: process.env['REFRESH_TOKEN_EXPIRES_IN'] || '7d',
      };
      this.authProvider = new LocalAuthProvider(providerConfig);
    }

    this.requireEmailVerification = config.requireEmailVerification ?? false;
  }

  /**
   * Register a new user
   */
  async signUp(dto: SignUpDto): Promise<AuthResult> {
    // Check if email already exists
    const existingUser = await this.userRepository.findByEmail(dto.email);
    if (existingUser) {
      throw new EmailAlreadyExistsError(dto.email);
    }

    // Hash password
    const passwordHash = await this.authProvider.hashPassword(dto.password);

    // Create user
    const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const user = await this.userRepository.create({
      id: userId,
      email: dto.email,
      passwordHash,
      emailVerified: !this.requireEmailVerification,
    });

    // Create profile
    const profileData: CreateProfileDto = {
      userId: user.id,
      firstName: dto.firstName,
      lastName: dto.lastName,
      displayName: dto.firstName && dto.lastName 
        ? `${dto.firstName} ${dto.lastName}` 
        : dto.firstName || dto.lastName,
    };
    const profile = await this.userRepository.createProfile(profileData);

    // Generate tokens
    const tokens = this.generateTokens({
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
    });

    // If email verification required, send verification email
    if (this.requireEmailVerification && this.authProvider instanceof LocalAuthProvider) {
      const verificationToken = this.authProvider.generateEmailVerificationToken(user.id);
      console.warn(`[AuthService] Email verification token for ${dto.email}: ${verificationToken}`);
    }

    return {
      user: { ...user, profile },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
    };
  }

  /**
   * Authenticate user with email/password
   */
  async signIn(dto: SignInDto): Promise<AuthResult> {
    // Find user
    const user = await this.userRepository.findByEmail(dto.email);
    if (!user) {
      throw new InvalidCredentialsError();
    }

    // Get user with profile for password hash
    const fullUser = await this.userRepository.findByIdWithProfile(user.id);
    if (!fullUser) {
      throw new InvalidCredentialsError();
    }

    // Check email verification if required
    if (this.requireEmailVerification && !user.emailVerified) {
      throw new EmailNotVerifiedError(user.email);
    }

    // Update last sign in
    await this.userRepository.updateLastSignIn(user.id);

    // Generate tokens
    const tokens = this.generateTokens({
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
    });

    return {
      user: fullUser,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
    };
  }

  /**
   * Sign out user
   */
  async signOut(token: string): Promise<void> {
    await this.authProvider.signOut(token);
  }

  /**
   * Get current user from token
   */
  async getCurrentUser(token: string): Promise<UserWithProfile> {
    const claims = await this.authProvider.verifyToken(token);
    
    const user = await this.userRepository.findByIdWithProfile(claims.sub);
    if (!user) {
      throw new UserNotFoundError(claims.sub);
    }

    return user;
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<AuthResult> {
    const result = await this.authProvider.refreshToken(refreshToken);
    
    const user = await this.userRepository.findByIdWithProfile(result.user.id);
    if (!user) {
      throw new UserNotFoundError(result.user.id);
    }

    return {
      user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      expiresIn: result.expiresIn,
    };
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<UserWithProfile> {
    await this.userRepository.updateProfile(userId, dto);
    
    const user = await this.userRepository.findByIdWithProfile(userId);
    if (!user) {
      throw new UserNotFoundError(userId);
    }

    return user;
  }

  /**
   * Change password
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    // Get current password hash
    const passwordHash = await this.userRepository.findPasswordHash(userId);
    if (!passwordHash) {
      throw new UserNotFoundError(userId);
    }

    // Verify current password
    const isValid = await this.authProvider.comparePassword(currentPassword, passwordHash);
    if (!isValid) {
      throw new InvalidCredentialsError();
    }

    // Hash new password
    const newPasswordHash = await this.authProvider.hashPassword(newPassword);

    // Update password
    await this.userRepository.updatePassword(userId, newPasswordHash);
  }

  /**
   * Request password reset
   */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      // Don't reveal if email exists
      return;
    }

    await this.authProvider.sendPasswordReset(email);
  }

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    // Get email from token (provider-specific)
    if (!(this.authProvider instanceof LocalAuthProvider)) {
      throw new Error('Reset password not supported for this provider');
    }

    const email = this.authProvider.getEmailFromResetToken(token);
    if (!email) {
      throw new InvalidTokenError('Invalid or expired reset token');
    }

    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new InvalidTokenError('Invalid reset token');
    }

    // Hash and update password
    const passwordHash = await this.authProvider.hashPassword(newPassword);
    await this.userRepository.updatePassword(user.id, passwordHash);

    // Complete reset
    await this.authProvider.resetPassword(token, newPassword);
  }

  /**
   * Verify email
   */
  async verifyEmail(token: string): Promise<void> {
    await this.authProvider.verifyEmail(token);
  }

  // Private helpers

  private generateTokens(user: { id: string; email: string; emailVerified: boolean }) {
    if (this.authProvider instanceof LocalAuthProvider) {
      return this.authProvider.generateTokensForUser(user);
    }
    
    // For other providers, use generic method
    throw new Error('Token generation not implemented for this provider');
  }
}

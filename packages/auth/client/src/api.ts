/**
 * @org/auth-client - API Client
 *
 * Type-safe HTTP client for authentication API endpoints.
 * Uses @org/api-client for base HTTP functionality.
 */

import type {
  SignUpDto,
  SignInDto,
  UpdateProfileDto,
  ChangePasswordDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  AuthResult,
  UserWithProfile,
} from '@org/auth-types';
import { ApiClient, type ApiClientConfig } from '@org/api-client';

/**
 * Configuration for AuthApiClient
 */
export interface AuthApiClientConfig extends ApiClientConfig {
  /** Base URL for auth API endpoints */
  baseUrl?: string;
  /** Function to get access token */
  getAccessToken?: () => string | null;
  /** Function to handle token refresh */
  onTokenRefresh?: (tokens: { accessToken: string; refreshToken?: string }) => void;
  /** Function called when unauthorized (401) */
  onUnauthorized?: () => void;
}

/**
 * Type-safe authentication API client
 */
export class AuthApiClient {
  private client: ApiClient;
  private baseUrl: string;
  private getAccessToken?: () => string | null;
  private onTokenRefresh?: (tokens: { accessToken: string; refreshToken?: string }) => void;
  private onUnauthorized?: () => void;

  constructor(config: AuthApiClientConfig = {}) {
    this.baseUrl = config.baseUrl || '/api/auth';
    this.getAccessToken = config.getAccessToken;
    this.onTokenRefresh = config.onTokenRefresh;
    this.onUnauthorized = config.onUnauthorized;

    this.client = new ApiClient({
      ...config,
      baseUrl: config.baseUrl || '/api',
      interceptors: {
        request: (config) => {
          // Add authorization header if token exists
          const token = this.getAccessToken?.();
          if (token) {
            config.headers = {
              ...config.headers,
              Authorization: `Bearer ${token}`,
            };
          }
          return config;
        },
        response: async (response) => {
          // Handle 401 Unauthorized
          if (response.status === 401 && this.onUnauthorized) {
            this.onUnauthorized();
          }
          return response;
        },
      },
    });
  }

  // ============================================
  // Public Endpoints (No Auth Required)
  // ============================================

  /**
   * Register a new user
   */
  async signUp(data: SignUpDto): Promise<AuthResult> {
    const response = await this.client.post<AuthResult>(`${this.baseUrl}/register`, data);

    if (this.onTokenRefresh && response.accessToken) {
      this.onTokenRefresh({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      });
    }

    return response;
  }

  /**
   * Sign in with email and password
   */
  async signIn(data: SignInDto): Promise<AuthResult> {
    const response = await this.client.post<AuthResult>(`${this.baseUrl}/login`, data);

    if (this.onTokenRefresh && response.accessToken) {
      this.onTokenRefresh({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      });
    }

    return response;
  }

  /**
   * Request password reset email
   */
  async forgotPassword(data: ForgotPasswordDto): Promise<{ message: string }> {
    return this.client.post<{ message: string }>(`${this.baseUrl}/forgot-password`, data);
  }

  /**
   * Reset password with token
   */
  async resetPassword(data: ResetPasswordDto): Promise<{ message: string }> {
    return this.client.post<{ message: string }>(`${this.baseUrl}/reset-password`, data);
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<AuthResult> {
    const response = await this.client.post<AuthResult>(`${this.baseUrl}/refresh`, {
      refreshToken,
    });

    if (this.onTokenRefresh && response.accessToken) {
      this.onTokenRefresh({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      });
    }

    return response;
  }

  // ============================================
  // Protected Endpoints (Auth Required)
  // ============================================

  /**
   * Sign out (invalidate token)
   */
  async signOut(): Promise<{ message: string }> {
    return this.client.post<{ message: string }>(`${this.baseUrl}/logout`, {});
  }

  /**
   * Get current user profile
   */
  async getCurrentUser(): Promise<UserWithProfile> {
    return this.client.get<UserWithProfile>(`${this.baseUrl}/me`);
  }

  /**
   * Update current user profile
   */
  async updateProfile(data: UpdateProfileDto): Promise<UserWithProfile> {
    return this.client.patch<UserWithProfile>(`${this.baseUrl}/me`, data);
  }

  /**
   * Change password (requires current password)
   */
  async changePassword(data: ChangePasswordDto): Promise<{ message: string }> {
    return this.client.post<{ message: string }>(`${this.baseUrl}/me/change-password`, data);
  }

  /**
   * Update avatar URL
   */
  async updateAvatar(avatarUrl: string): Promise<UserWithProfile> {
    return this.client.patch<UserWithProfile>(`${this.baseUrl}/me`, { avatarUrl });
  }
}

/**
 * Create a singleton instance of AuthApiClient
 */
let authApiClientInstance: AuthApiClient | null = null;

/**
 * Get or create singleton AuthApiClient instance
 */
export function getAuthApiClient(config?: AuthApiClientConfig): AuthApiClient {
  if (!authApiClientInstance) {
    authApiClientInstance = new AuthApiClient(config);
  }
  return authApiClientInstance;
}

/**
 * Reset singleton instance (useful for testing)
 */
export function resetAuthApiClient(): void {
  authApiClientInstance = null;
}

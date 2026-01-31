/**
 * @org/auth-api - Auth Routes
 * 
 * Express router factory for authentication endpoints.
 */

 

import { asyncHandler, validate } from '@org/api-utils';
import type {
  SignUpDto,
  SignInDto,
  UpdateProfileDto,
} from '@org/auth-types';
import {
  signUpSchema,
  signInSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  refreshTokenSchema,
  updateProfileSchema,
} from '@org/auth-types';
import { Router } from 'express';
import type { Request, Response } from 'express';

import type { AuthenticatedRequest } from '../middleware/authenticate';
import { createAuthenticateMiddleware } from '../middleware/authenticate';
import type { AuthProvider } from '../ports/auth-provider';
import type { UserRepository } from '../ports/user-repository';
import { AuthService, type AuthServiceConfig } from '../services/auth.service';

/**
 * Router configuration
 */
export interface AuthRouterConfig extends AuthServiceConfig {
  repository: UserRepository;
  authProvider?: AuthProvider;
}

/**
 * Creates the authentication router
 */
export function createAuthRouter(config: AuthRouterConfig): Router {
  const router = Router();
  const service = new AuthService(config.repository, config);
  const authenticateMiddleware = config.authProvider 
    ? createAuthenticateMiddleware(config.authProvider) 
    : null;

  // ============================================
  // Public routes
  // ============================================

  /**
   * POST /auth/register
   * Register a new user
   */
  router.post(
    '/register',
    validate({ body: signUpSchema }),
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as SignUpDto;
      const result = await service.signUp(body);
      res.status(201).json(result);
    })
  );

  /**
   * POST /auth/login
   * Sign in with email/password
   */
  router.post(
    '/login',
    validate({ body: signInSchema }),
    asyncHandler(async (req: Request, res: Response) => {
      const body = req.body as SignInDto;
      const result = await service.signIn(body);
      res.json(result);
    })
  );

  /**
   * POST /auth/forgot-password
   * Request password reset email
   */
  router.post(
    '/forgot-password',
    validate({ body: forgotPasswordSchema }),
    asyncHandler(async (req: Request, res: Response) => {
      const { email } = req.body as { email: string };
      await service.forgotPassword(email);
      res.json({ message: 'If the email exists, a reset link has been sent' });
    })
  );

  /**
   * POST /auth/reset-password
   * Reset password with token
   */
  router.post(
    '/reset-password',
    validate({ body: resetPasswordSchema }),
    asyncHandler(async (req: Request, res: Response) => {
      const { token, password } = req.body as { token: string; password: string };
      await service.resetPassword(token, password);
      res.json({ message: 'Password has been reset successfully' });
    })
  );

  /**
   * POST /auth/refresh
   * Refresh access token
   */
  router.post(
    '/refresh',
    validate({ body: refreshTokenSchema }),
    asyncHandler(async (req: Request, res: Response) => {
      const { refreshToken } = req.body as { refreshToken: string };
      const result = await service.refreshToken(refreshToken);
      res.json(result);
    })
  );

  // ============================================
  // Protected routes (require authentication)
  // ============================================

  // Only add protected routes if we have an auth provider for middleware
  if (authenticateMiddleware) {
    const requireAuth = authenticateMiddleware({});

    /**
     * POST /auth/logout
     * Sign out (invalidate token)
     */
    router.post(
      '/logout',
      requireAuth,
      asyncHandler(async (req: Request, res: Response) => {
        const authReq = req as AuthenticatedRequest;
        if (authReq.token) {
          await service.signOut(authReq.token);
        }
        res.json({ message: 'Logged out successfully' });
      })
    );

    /**
     * GET /auth/me
     * Get current user profile
     */
    router.get(
      '/me',
      requireAuth,
      asyncHandler(async (req: Request, res: Response) => {
        const authReq = req as AuthenticatedRequest;
        const user = await service.getCurrentUser(authReq.token!);
        res.json(user);
      })
    );

    /**
     * PATCH /auth/me
     * Update current user profile
     */
    router.patch(
      '/me',
      requireAuth,
      validate({ body: updateProfileSchema }),
      asyncHandler(async (req: Request, res: Response) => {
        const authReq = req as AuthenticatedRequest;
        const body = req.body as UpdateProfileDto;
        const user = await service.updateProfile(authReq.user!.sub, body);
        res.json(user);
      })
    );

    /**
     * POST /auth/me/change-password
     * Change password (when authenticated)
     */
    router.post(
      '/me/change-password',
      requireAuth,
      validate({ body: changePasswordSchema }),
      asyncHandler(async (req: Request, res: Response) => {
        const authReq = req as AuthenticatedRequest;
        const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string };
        await service.changePassword(
          authReq.user!.sub,
          currentPassword,
          newPassword
        );
        res.json({ message: 'Password changed successfully' });
      })
    );
  }

  return router;
}

/**
 * Password Reset Service
 *
 * Handles password reset flow including:
 * - Token generation and storage
 * - Token validation
 * - Password update
 * - Email triggering
 */

import { prisma } from '@kameleon/db';
import { randomBytes, createHash } from 'crypto';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { router, publicProcedure, authedProcedure } from '../trpc';
import { logger } from '../lib/logger';
import { createRateLimitMiddleware, RATE_LIMITS } from '../middleware/rate-limit-trpc';
// TODO: Fix cross-package imports - worker needs to be packaged properly
// import { queuePasswordResetEmail } from '../../worker/src/queues/notifications';

/**
 * Password reset configuration
 */
const CONFIG = {
  /** Token expiry in minutes */
  tokenExpiryMinutes: 60,
  /** Minimum password length */
  minPasswordLength: 8,
  /** Rate limit: max requests per email per hour */
  maxRequestsPerHour: 3,
};

/**
 * Generate secure reset token
 */
function generateResetToken(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Hash token for storage
 */
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Hash password securely with bcrypt
 */
async function hashPassword(password: string): Promise<string> {
  const bcrypt = await import('bcrypt');
  return bcrypt.hash(password, 10);
}

/**
 * Password Reset Router
 */
export const passwordResetRouter = router({
  /**
   * Request password reset
   *
   * Generates token, stores it, and queues email.
   * Always returns success to prevent email enumeration.
   */
  requestReset: publicProcedure
    .use(createRateLimitMiddleware(RATE_LIMITS.AUTH))
    .input(
      z.object({
        email: z.string().email(),
      })
    )
    .mutation(async ({ input }) => {
      const { email } = input;

      // Find user by email
      const user = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
        select: { id: true, email: true },
      });

      // Always return success to prevent email enumeration
      if (!user) {
        return { 
          success: true,
          message: 'If the email exists, a reset link has been sent.',
        };
      }

      // Check rate limit (simple in-db check)
      const recentRequests = await prisma.passwordResetToken.count({
        where: {
          userId: user.id,
          createdAt: {
            gte: new Date(Date.now() - 60 * 60 * 1000), // Last hour
          },
        },
      });

      if (recentRequests >= CONFIG.maxRequestsPerHour) {
        // Don't reveal rate limiting to prevent enumeration
        return {
          success: true,
          message: 'If the email exists, a reset link has been sent.',
        };
      }

      // Generate token
      const token = generateResetToken();
      const hashedToken = hashToken(token);
      const expiresAt = new Date(Date.now() + CONFIG.tokenExpiryMinutes * 60 * 1000);

      // Invalidate existing tokens
      await prisma.passwordResetToken.updateMany({
        where: { 
          userId: user.id,
          usedAt: null,
        },
        data: { 
          usedAt: new Date(),
        },
      });

      // Store new token
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          token: hashedToken,
          expiresAt,
        },
      });

      // Queue email (if worker is available)
      // TODO: Re-enable when worker cross-package imports are fixed
      /*
      try {
        await queuePasswordResetEmail({
          userId: user.id,
          email: user.email,
          resetToken: token, // Send unhashed token in email
          expiresAt,
        });
      } catch (error) {
        logError(logger, error as Error, 'Failed to queue password reset email');
        // Continue anyway - don't reveal worker issues
      }
      */
      logger.info({ userId: user.id }, 'Password reset requested - email queuing disabled');

      return {
        success: true,
        message: 'If the email exists, a reset link has been sent.',
      };
    }),

  /**
   * Validate reset token
   *
   * Checks if token is valid and not expired.
   */
  validateToken: publicProcedure
    .input(
      z.object({
        token: z.string().min(1),
      })
    )
    .query(async ({ input }) => {
      const hashedToken = hashToken(input.token);

      const resetToken = await prisma.passwordResetToken.findFirst({
        where: {
          token: hashedToken,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        select: {
          id: true,
          userId: true,
          expiresAt: true,
        },
      });

      if (!resetToken) {
        return {
          valid: false,
          reason: 'Token is invalid or has expired',
        };
      }

      return {
        valid: true,
        expiresAt: resetToken.expiresAt,
      };
    }),

  /**
   * Reset password with token
   *
   * Validates token and updates password.
   */
  resetPassword: publicProcedure
    .input(
      z.object({
        token: z.string().min(1),
        newPassword: z.string().min(CONFIG.minPasswordLength, {
          message: `Password must be at least ${CONFIG.minPasswordLength} characters`,
        }),
      })
    )
    .mutation(async ({ input }) => {
      const hashedToken = hashToken(input.token);

      // Find and validate token
      const resetToken = await prisma.passwordResetToken.findFirst({
        where: {
          token: hashedToken,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        select: {
          id: true,
          userId: true,
        },
      });

      if (!resetToken) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invalid or expired reset token',
        });
      }

      // Hash new password
      const newHashedPassword = await hashPassword(input.newPassword);

      // Update password and mark token as used
      await prisma.$transaction([
        prisma.user.update({
          where: { id: resetToken.userId },
          data: { 
            hashedPassword: newHashedPassword,
          },
        }),
        prisma.passwordResetToken.update({
          where: { id: resetToken.id },
          data: { usedAt: new Date() },
        }),
      ]);

      return {
        success: true,
        message: 'Password has been reset successfully',
      };
    }),

  /**
   * Change password (authenticated)
   *
   * For users who know their current password.
   */
  changePassword: authedProcedure
    .input(
      z.object({
        currentPassword: z.string().min(1),
        newPassword: z.string().min(CONFIG.minPasswordLength),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.auth?.user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
        });
      }

      // Verify current password first
      const user = await prisma.user.findUnique({
        where: { id: ctx.auth.user.id },
        select: { hashedPassword: true },
      });

      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'User not found',
        });
      }

      // Verify current password is correct
      const bcrypt = await import('bcrypt');
      const isValid = await bcrypt.compare(input.currentPassword, user.hashedPassword);

      if (!isValid) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Current password is incorrect',
        });
      }

      // Hash new password
      const newHashedPassword = await hashPassword(input.newPassword);

      // Update password
      await prisma.user.update({
        where: { id: ctx.auth.user.id },
        data: {
          hashedPassword: newHashedPassword,
        },
      });

      logger.info({ userId: ctx.auth.user.id }, 'Password changed successfully');

      return {
        success: true,
        message: 'Password changed successfully',
      };
    }),
});

export default passwordResetRouter;

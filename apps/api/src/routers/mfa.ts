/**
 * MFA Router
 *
 * tRPC procedures for Multi-Factor Authentication (MFA/2FA).
 * Supports TOTP-based authentication with backup codes.
 */

import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure, publicProcedure } from '../trpc';
import { mfaService } from '../services/mfa.service';
import { logger } from '../lib/logger';
import { createRateLimitMiddleware, RATE_LIMITS } from '../middleware/rate-limit-trpc';

/**
 * MFA Router
 */
export const mfaRouter = router({
  /**
   * Get MFA setup data (QR code and secret)
   *
   * Generates a new TOTP secret and QR code for the user to scan.
   * The secret is stored in a pending state until verified.
   */
  setup: authedProcedure.query(async ({ ctx }) => {
    if (!ctx.auth?.user) {
      throw new TRPCError({ code: 'UNAUTHORIZED', message: 'User not authenticated' });
    }
    const setup = await mfaService.generateSetup(ctx.auth.user.id, ctx.auth.user.email);
    logger.info({ userId: ctx.auth.user.id }, 'MFA setup initiated');
    return {
      secret: setup.secret,
      otpauthUrl: setup.otpauthUrl,
      qrCodeDataUrl: setup.qrCodeDataUrl,
    };
  }),

  /**
   * Verify token and activate MFA
   *
   * Validates the TOTP token and activates MFA for the user.
   * Returns backup codes that should be stored securely.
   */
  activate: authedProcedure
    .input(z.object({ token: z.string().length(6).regex(/^\d+$/) }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.auth?.user) {
        throw new TRPCError({ code: 'UNAUTHORIZED', message: 'User not authenticated' });
      }
      const result = await mfaService.verifyAndActivate(ctx.auth.user.id, input.token);

      if (!result.success) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invalid verification code. Please try again.',
        });
      }

      logger.info({ userId: ctx.auth.user.id }, 'MFA activated');

      return {
        success: true,
        backupCodes: result.backupCodes,
      };
    }),

  /**
   * Disable MFA
   *
   * Requires current TOTP token to disable MFA.
   */
  disable: authedProcedure
    .input(z.object({ token: z.string().length(6).regex(/^\d+$/) }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.auth?.user) {
        throw new TRPCError({ code: 'UNAUTHORIZED', message: 'User not authenticated' });
      }
      const success = await mfaService.disable(ctx.auth.user.id, input.token);

      if (!success) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invalid verification code. Please try again.',
        });
      }

      logger.info({ userId: ctx.auth.user.id }, 'MFA disabled');

      return { success: true };
    }),

  /**
   * Get MFA status
   *
   * Returns whether MFA is enabled for the current user and tenant policy.
   */
  status: authedProcedure.query(async ({ ctx }) => {
    if (!ctx.auth?.user) {
      throw new TRPCError({ code: 'UNAUTHORIZED', message: 'User not authenticated' });
    }
    const enabled = await mfaService.isEnabled(ctx.auth.user.id);

    // Get tenant MFA policy
    const tenant = await ctx.prisma.tenant.findUnique({
      where: { id: ctx.tenant.tenantId },
      select: { mfaRequired: true, mfaEnforced: true },
    });

    return {
      enabled,
      tenantPolicy: {
        required: tenant?.mfaRequired ?? false,
        enforced: tenant?.mfaEnforced ?? false,
      },
    };
  }),

  /**
   * Regenerate backup codes
   *
   * Generates new backup codes, invalidating the old ones.
   * Requires current TOTP token.
   */
  regenerateBackupCodes: authedProcedure
    .input(z.object({ token: z.string().length(6).regex(/^\d+$/) }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.auth?.user) {
        throw new TRPCError({ code: 'UNAUTHORIZED', message: 'User not authenticated' });
      }
      const backupCodes = await mfaService.regenerateBackupCodes(ctx.auth.user.id, input.token);

      if (!backupCodes) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invalid verification code. Please try again.',
        });
      }

      logger.info({ userId: ctx.auth.user.id }, 'MFA backup codes regenerated');

      return { backupCodes };
    }),

  /**
   * Verify MFA token during login
   *
   * Called after initial login when MFA is required.
   * Rate limited to prevent brute force attacks.
   */
  verifyLoginToken: publicProcedure
    .use(createRateLimitMiddleware(RATE_LIMITS.LOGIN))
    .input(
      z.object({
        userId: z.string().uuid(),
        token: z.string().min(6).max(8),
        useBackupCode: z.boolean().default(false),
      })
    )
    .mutation(async ({ ctx, input }) => {
      let isValid: boolean;

      if (input.useBackupCode) {
        isValid = await mfaService.verifyBackupCode(input.userId, input.token);
      } else {
        isValid = await mfaService.verifyToken(input.userId, input.token);
      }

      if (!isValid) {
        logger.warn({ userId: input.userId }, 'Invalid MFA token attempt');
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid verification code.',
        });
      }

      // Create session after successful MFA verification
      const { createSession } = await import('../lib/auth');
      const sessionToken = await createSession(input.userId);

      // Get user details
      const user = await ctx.prisma.user.findUnique({
        where: { id: input.userId },
        select: { id: true, email: true, name: true },
      });

      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'User not found.',
        });
      }

      logger.info({ userId: input.userId }, 'MFA verification successful');

      return {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
        sessionToken,
      };
    }),
});

export default mfaRouter;

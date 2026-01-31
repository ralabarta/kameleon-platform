/**
 * OAuth Router
 *
 * tRPC procedures for OAuth authentication flows.
 */

import { z } from 'zod';
import { router, publicProcedure } from '../trpc';
import { oauthService } from '../services/oauth.service';
import { TRPCError } from '@trpc/server';

export const oauthRouter = router({
  /**
   * Get Google OAuth authorization URL
   */
  getGoogleAuthUrl: publicProcedure
    .input(z.object({ 
      redirectTo: z.string().optional(),
    }).optional())
    .query(({ input }) => {
      if (!oauthService.isGoogleOAuthConfigured()) {
        throw new TRPCError({
          code: 'PRECONDITION_FAILED',
          message: 'Google OAuth is not configured',
        });
      }

      // Encode redirect path in state
      const state = input?.redirectTo 
        ? Buffer.from(JSON.stringify({ redirectTo: input.redirectTo })).toString('base64')
        : undefined;

      return {
        url: oauthService.getGoogleAuthUrl(state),
        configured: true,
      };
    }),

  /**
   * Check if Google OAuth is available
   */
  isGoogleConfigured: publicProcedure.query(() => ({
    configured: oauthService.isGoogleOAuthConfigured(),
  })),

  /**
   * Handle Google OAuth callback (called from frontend after redirect)
   */
  handleGoogleCallback: publicProcedure
    .input(z.object({
      code: z.string(),
      state: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      try {
        const result = await oauthService.handleGoogleCallback(input.code);

        // Parse state to get redirect URL
        let redirectTo = '/dashboard';
        if (input.state) {
          try {
            const stateData = JSON.parse(Buffer.from(input.state, 'base64').toString());
            if (stateData.redirectTo) {
              redirectTo = stateData.redirectTo;
            }
          } catch {
            // Ignore state parsing errors
          }
        }

        return {
          ...result,
          redirectTo,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: error instanceof Error ? error.message : 'OAuth authentication failed',
        });
      }
    }),
});

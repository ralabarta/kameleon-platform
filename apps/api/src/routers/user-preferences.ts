/**
 * User Preferences Router
 *
 * tRPC procedures for user-specific UI and notification preferences.
 */

import { z } from 'zod';
import { router, authedProcedure } from '../trpc';
import * as userPreferencesService from '../services/user-preferences.service';
import { TRPCError } from '@trpc/server';

/**
 * Zod schemas for input validation
 */

const updateUserPreferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  locale: z.string().min(2).max(10).optional(),
  emailNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  compactMode: z.boolean().optional(),
  sidebarOpen: z.boolean().optional(),
  customPrefs: z.record(z.any()).optional(),
});

/**
 * User Preferences Router
 */
export const userPreferencesRouter = router({
  /**
   * Get current user's preferences
   *
   * Any authenticated user can view their own preferences
   */
  getMyPreferences: authedProcedure.query(async ({ ctx }) => {
    if (!ctx.auth?.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    return await userPreferencesService.getUserPreferences(ctx.auth.user.id);
  }),

  /**
   * Update current user's preferences
   *
   * Any authenticated user can update their own preferences
   */
  updateMyPreferences: authedProcedure
    .input(updateUserPreferencesSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.auth?.user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        });
      }

      return await userPreferencesService.updateUserPreferences(
        ctx.auth.user.id,
        input
      );
    }),
});

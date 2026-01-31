/**
 * Profile Router
 *
 * tRPC procedures for user profile management.
 */

import { z } from 'zod';
import { router, authedProcedure } from '../trpc';
import * as profileService from '../services/profile.service';
import { TRPCError } from '@trpc/server';

/**
 * Zod schemas for input validation
 */
const updateProfileSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  avatarUrl: z.string().url().max(500).optional().nullable().transform((val) => val ?? undefined),
  bio: z.string().max(1000).optional().nullable().transform((val) => val ?? undefined),
  phone: z.string().max(30).optional().nullable().transform((val) => val ?? undefined),
  mobile: z.string().max(30).optional().nullable().transform((val) => val ?? undefined),
  jobTitle: z.string().max(100).optional().nullable().transform((val) => val ?? undefined),
  department: z.string().max(100).optional().nullable().transform((val) => val ?? undefined),
  company: z.string().max(255).optional().nullable().transform((val) => val ?? undefined),
  location: z.string().max(100).optional().nullable().transform((val) => val ?? undefined),
  city: z.string().max(100).optional().nullable().transform((val) => val ?? undefined),
  country: z.string().max(100).optional().nullable().transform((val) => val ?? undefined),
  timezone: z.string().max(50).optional().nullable().transform((val) => val ?? undefined),
  birthDate: z.string().datetime().optional().nullable().transform((val) => val ? new Date(val) : null),
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional().nullable().transform((val) => val ?? undefined),
  languages: z.array(z.string().max(50)).max(20).optional(),
  skills: z.array(z.string().max(50)).max(50).optional(),
  linkedinUrl: z.string().url().max(255).optional().nullable().transform((val) => val ?? undefined),
  twitterUrl: z.string().url().max(255).optional().nullable().transform((val) => val ?? undefined),
  githubUrl: z.string().url().max(255).optional().nullable().transform((val) => val ?? undefined),
  websiteUrl: z.string().url().max(255).optional().nullable().transform((val) => val ?? undefined),
});

const updateAvatarSchema = z.object({
  avatarUrl: z.string().url().max(500).nullable(),
});

/**
 * Profile Router
 */
export const profileRouter = router({
  /**
   * Get current user's profile
   *
   * Any authenticated user can view their own profile
   */
  getMyProfile: authedProcedure.query(async ({ ctx }) => {
    if (!ctx.auth?.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const profile = await profileService.getProfile(ctx.auth.user.id);
    
    if (!profile) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Profile not found',
      });
    }

    return profile;
  }),

  /**
   * Update current user's profile
   *
   * Any authenticated user can update their own profile
   */
  updateMyProfile: authedProcedure
    .input(updateProfileSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.auth?.user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        });
      }

      return await profileService.updateProfile(ctx.auth.user.id, input);
    }),

  /**
   * Update current user's avatar
   *
   * Separate endpoint for avatar updates (used with file upload)
   */
  updateMyAvatar: authedProcedure
    .input(updateAvatarSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.auth?.user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        });
      }

      return await profileService.updateAvatar(ctx.auth.user.id, input.avatarUrl);
    }),
});

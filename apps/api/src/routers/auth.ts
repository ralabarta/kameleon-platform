/**
 * Auth Router
 *
 * tRPC procedures for authentication (login, logout, session management).
 */

import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, publicProcedure } from '../trpc';
import { createSession, invalidateSession } from '../lib/auth';
import { MembershipStatus } from '@kameleon/platform-types';
import bcrypt from 'bcrypt';
import { logger } from '../lib/logger';
import { createRateLimitMiddleware, RATE_LIMITS } from '../middleware/rate-limit-trpc';

/**
 * Auth router
 */
export const authRouter = router({
  /**
   * Login with email and password
   *
   * Creates a session and returns the session token.
   * If MFA is enabled, returns a partial response requiring MFA verification.
   */
  login: publicProcedure
    .use(createRateLimitMiddleware(RATE_LIMITS.LOGIN))
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Find user by email
      const user = await ctx.prisma.user.findUnique({
        where: { email: input.email },
        select: {
          id: true,
          email: true,
          name: true,
          hashedPassword: true,
          mfaEnabled: true,
        },
      });

      if (!user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid email or password',
        });
      }

      // Verify password
      const isValid = await bcrypt.compare(input.password, user.hashedPassword);

      if (!isValid) {
        logger.warn({ userId: user.id }, 'Invalid password attempt');
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid email or password',
        });
      }

      // Check if MFA is enabled
      if (user.mfaEnabled) {
        // Return partial response - client must complete MFA verification
        return {
          requiresMFA: true as const,
          userId: user.id,
          user: null,
          sessionToken: null,
        };
      }

      // Create session (no MFA required)
      const sessionToken = await createSession(user.id);

      // Check if user is SuperAdmin
      const superAdmin = await ctx.prisma.superAdmin.findUnique({
        where: { userId: user.id },
      });

      // Get user memberships
      const memberships = await ctx.prisma.membership.findMany({
        where: {
          userId: user.id,
          status: {
            in: [MembershipStatus.ACTIVE, MembershipStatus.INVITED],
          },
        },
        include: {
          tenant: {
            select: {
              id: true,
              slug: true,
              name: true,
            },
          },
          role: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      return {
        requiresMFA: false as const,
        userId: null,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          isSuperAdmin: !!superAdmin,
          memberships: memberships.map((m) => ({
            id: m.id,
            status: m.status,
            tenant: m.tenant,
            role: m.role,
            createdAt: m.createdAt,
          })),
        },
        sessionToken,
      };
    }),

  /**
   * Logout
   *
   * Invalidates the current session and clears all server-side caches.
   * Uses publicProcedure so users can logout even with stale/invalid sessions.
   */
  logout: publicProcedure.mutation(async ({ ctx }) => {
    // Extract token from multiple sources
    let token: string | null = null;
    let userId: string | null = null;

    // 1. Try auth context first (most reliable if session is valid)
    if (ctx.auth?.user) {
      userId = ctx.auth.user.id;
    }

    // 2. Try to extract token from request metadata
    if (ctx.request) {
      // Try to parse from cookie header if present
      const cookieHeader = (ctx.request as any).cookies?.['kameleon-session'];
      if (cookieHeader) {
        token = cookieHeader;
      }
    }

    // 3. If we have userId but no token, find and invalidate all sessions for user
    if (userId) {
      // Find all active sessions for this user
      const sessions = await ctx.prisma.session.findMany({
        where: { userId },
        select: { token: true },
      });

      // Invalidate all sessions (useful if user has multiple active sessions)
      for (const session of sessions) {
        await invalidateSession(session.token);
      }

      // CRITICAL: Clear all server-side caches for this user
      const { invalidateUserCaches } = await import('../lib/context-cache');
      invalidateUserCaches(userId);

      logger.info({ userId }, 'User logged out - all sessions and caches invalidated');
    } else if (token) {
      // No userId but we have a token - invalidate just that session
      await invalidateSession(token);
      logger.info({ token: token.substring(0, 10) + '...' }, 'Session invalidated via token');
    }

    // Always return success - even if token wasn't found, the client should clear local storage
    return { success: true };
  }),

  /**
   * Get current user
   *
   * Returns the currently authenticated user with their memberships.
   * Note: This doesn't require tenant context since we're just getting user info.
   */
  getCurrentUser: publicProcedure.use(async ({ ctx, next }) => {
    // Check authentication manually
    if (!ctx.auth || !ctx.auth.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Authentication required.',
      });
    }
    return next({ ctx });
  }).query(async ({ ctx }) => {
    if (!ctx.auth?.user) {
      return null;
    }

    // Check if user is SuperAdmin
    const superAdmin = await ctx.prisma.superAdmin.findUnique({
      where: { userId: ctx.auth.user.id },
    });

    const user = await ctx.prisma.user.findUnique({
      where: { id: ctx.auth.user.id },
      include: {
        memberships: {
          where: {
            status: {
              in: [MembershipStatus.ACTIVE, MembershipStatus.INVITED],
            },
          },
          include: {
            tenant: {
              select: {
                id: true,
                slug: true,
                name: true,
              },
            },
            role: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'User not found',
      });
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      isSuperAdmin: !!superAdmin,
      memberships: user.memberships.map((m) => ({
        id: m.id,
        status: m.status,
        tenant: m.tenant,
        role: m.role,
        createdAt: m.createdAt,
      })),
    };
  }),

  /**
   * Accept invitation
   *
   * Activates a pending membership invitation by setting a password.
   * This is called when a user clicks the invitation link and sets their password.
   */
  acceptInvitation: publicProcedure
    .input(
      z.object({
        token: z.string().uuid(),
        password: z.string().min(8),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Find invitation token
      const invitationToken = await ctx.prisma.invitationToken.findUnique({
        where: { token: input.token },
        include: {
          membership: {
            include: {
              user: true,
              tenant: true,
            },
          },
        },
      });

      if (!invitationToken) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Invalid invitation token',
        });
      }

      // Check if token has expired
      if (invitationToken.expiresAt < new Date()) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invitation link has expired. Please request a new invitation.',
        });
      }

      // Check if token has already been used
      if (invitationToken.usedAt) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invitation link has already been used',
        });
      }

      // Check if membership is still pending
      if (invitationToken.membership.status !== MembershipStatus.INVITED) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invitation is no longer valid',
        });
      }

      const user = invitationToken.membership.user;
      const membership = invitationToken.membership;

      // Hash the new password
      const hashedPassword = await bcrypt.hash(input.password, 10);

      // Update user password, activate membership, and mark token as used
      await ctx.prisma.$transaction([
        ctx.prisma.user.update({
          where: { id: user.id },
          data: { hashedPassword },
        }),
        ctx.prisma.membership.update({
          where: { id: membership.id },
          data: { status: MembershipStatus.ACTIVE },
        }),
        ctx.prisma.invitationToken.update({
          where: { id: invitationToken.id },
          data: { usedAt: new Date() },
        }),
      ]);

      // Create session
      const sessionToken = await createSession(user.id);

      return {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
        sessionToken,
      };
    }),

  /**
   * Check session validity
   *
   * Returns whether the current session is valid.
   */
  checkSession: publicProcedure.query(async ({ ctx }) => {
    return {
      isAuthenticated: ctx.auth?.user !== null && ctx.auth?.user !== undefined,
      user: ctx.auth?.user || null,
    };
  }),
});

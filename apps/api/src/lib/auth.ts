/**
 * Better Auth Configuration
 *
 * Configures authentication with database session storage.
 * 
 * NOTE: Better Auth is now enabled with Prisma adapter for PostgreSQL.
 * Manual session functions are kept as primary implementation until
 * Better Auth is fully validated.
 */

import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from '@kameleon/db';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';

/**
 * Better Auth instance configured with Prisma adapter
 * 
 * Uses database-only session storage (no Redis required).
 * Supports email/password and Google OAuth authentication.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const auth: ReturnType<typeof betterAuth> = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),

  // Base path for auth endpoints
  basePath: '/api/auth',

  // Email/password authentication
  emailAndPassword: {
    enabled: true,
    async hashPassword(password: string) {
      return bcrypt.hash(password, 10);
    },
    async verifyPassword(password: string, hash: string) {
      return bcrypt.compare(password, hash);
    },
  },

  // Social OAuth providers
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      // Map Google profile to our user fields
      mapProfileToUser: (profile) => ({
        email: profile.email,
        name: profile.name || profile.email.split('@')[0],
        image: profile.picture,
      }),
    },
  },

  // Session configuration - Database only, no Redis
  session: {
    expiresIn: 7 * 24 * 60 * 60, // 7 days in seconds
    updateAge: 24 * 60 * 60, // Update session every 24 hours
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // Cache for 5 minutes
    },
  },

  // User configuration
  user: {
    modelName: 'User',
    fields: {
      email: 'email',
      name: 'name',
    },
  },

  // Security settings
  advanced: {
    cookiePrefix: 'kameleon',
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    },
  },
});

/**
 * Simplified User type for our application
 */
export interface SimpleUser {
  id: string;
  email: string;
  name: string;
}

/**
 * Simplified Session type
 */
export interface SimpleSession {
  user: SimpleUser;
}

/**
 * Legacy types for backwards compatibility with Better Auth
 */
export type Session = Awaited<ReturnType<typeof auth.api.getSession>>;
export type User = NonNullable<Session>['user'];

/**
 * Manual Session Management (Primary Implementation)
 * 
 * These functions provide direct session management using Prisma.
 * These are the primary auth functions used throughout the application.
 */

/**
 * Create session from user ID
 */
export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString('hex');
  
  const session = await prisma.session.create({
    data: {
      userId,
      token,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
  });

  return session.token;
}

/**
 * Validate session token
 * 
 * Uses in-memory cache to avoid DB queries for verified sessions.
 * Cache TTL: 5 minutes
 */
export async function validateSession(token: string): Promise<{ user: SimpleUser; session: SimpleSession } | null> {
  // Import cache lazily to avoid circular dependencies
  const { sessionCache } = await import('./context-cache');
  
  // Check cache first
  const cached = sessionCache.get(token);
  if (cached) {
    const user: SimpleUser = {
      id: cached.userId,
      email: cached.email,
      name: cached.name,
    };
    return {
      user,
      session: { user },
    };
  }

  // Cache miss - query database
  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!session) {
    return null;
  }

  // Check if session is expired
  if (session.expiresAt < new Date()) {
    await prisma.session.delete({ where: { id: session.id } });
    return null;
  }

  // Update session if it's older than 24 hours (background, don't await)
  const shouldUpdate = new Date(session.updatedAt.getTime() + 24 * 60 * 60 * 1000) < new Date();
  if (shouldUpdate) {
    prisma.session.update({
      where: { id: session.id },
      data: { expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
    }).catch(() => {
      // Ignore update errors
    });
  }

  const user: SimpleUser = {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
  };

  // Cache the validated session (use CachedSession format with userId)
  sessionCache.set(token, {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
  });

  return {
    user,
    session: { user },
  };
}

/**
 * Invalidate session
 */
export async function invalidateSession(token: string): Promise<void> {
  // Invalidate cache first
  const { invalidateSessionCache } = await import('./context-cache');
  invalidateSessionCache(token);
  
  await prisma.session.delete({ where: { token } }).catch(() => {
    // Ignore errors if session doesn't exist
  });
}

/**
 * OAuth Service
 *
 * Handles OAuth authentication flows including Google.
 * Integrates with the invitation system to auto-activate invited users.
 */

import { prisma, enableTenantBypass, disableTenantBypass } from '@kameleon/db';
import { createSession } from '../lib/auth';
import { MembershipStatus } from '@kameleon/platform-types';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { logger } from '../lib/logger';

// Google OAuth configuration - read dynamically to ensure dotenv has loaded
function getGoogleClientId(): string {
  return process.env.GOOGLE_CLIENT_ID || '';
}

function getGoogleClientSecret(): string {
  return process.env.GOOGLE_CLIENT_SECRET || '';
}

function getOAuthCallbackUrl(): string {
  return process.env.OAUTH_CALLBACK_URL || 'http://localhost:4000';
}
interface GoogleTokenResponse {
  access_token: string;
  id_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
  refresh_token?: string;
}

interface GoogleUserInfo {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
}

export interface OAuthLoginResult {
  user: {
    id: string;
    email: string;
    name: string;
    isSuperAdmin: boolean;
  };
  sessionToken: string;
  isNewUser: boolean;
  activatedMemberships: number;
}

/**
 * Generate Google OAuth authorization URL
 */
export function getGoogleAuthUrl(state?: string): string {
  const params = new URLSearchParams({
    client_id: getGoogleClientId(),
    redirect_uri: `${getOAuthCallbackUrl()}/api/auth/callback/google`,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'consent',
    ...(state && { state }),
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Exchange authorization code for tokens
 */
async function exchangeCodeForTokens(code: string): Promise<GoogleTokenResponse> {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: getGoogleClientId(),
      client_secret: getGoogleClientSecret(),
      redirect_uri: `${getOAuthCallbackUrl()}/api/auth/callback/google`,
      grant_type: 'authorization_code',
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    logger.error({ error }, 'Failed to exchange code for tokens');
    throw new Error('Failed to exchange authorization code');
  }

  return response.json() as Promise<GoogleTokenResponse>;
}

/**
 * Get user info from Google
 */
async function getGoogleUserInfo(accessToken: string): Promise<GoogleUserInfo> {
  const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error('Failed to get user info from Google');
  }

  return response.json() as Promise<GoogleUserInfo>;
}

/**
 * Handle Google OAuth callback
 * 
 * This function:
 * 1. Exchanges the auth code for tokens
 * 2. Gets user info from Google
 * 3. Creates or finds the user
 * 4. Auto-activates any invited memberships
 * 5. Creates a session
 */
export async function handleGoogleCallback(code: string): Promise<OAuthLoginResult> {
  // Exchange code for tokens
  const tokens = await exchangeCodeForTokens(code);
  
  // Get user info
  const googleUser = await getGoogleUserInfo(tokens.access_token);
  
  if (!googleUser.verified_email) {
    throw new Error('Email not verified with Google');
  }

  enableTenantBypass();
  try {
    // Check if user exists
    let user = await prisma.user.findUnique({
      where: { email: googleUser.email },
      include: {
        superAdmin: true,
        memberships: {
          where: { status: MembershipStatus.INVITED },
        },
      },
    });

    let isNewUser = false;
    let activatedMemberships = 0;

    if (!user) {
      // Create new user with OAuth
      isNewUser = true;
      const placeholderPassword = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
      
      user = await prisma.user.create({
        data: {
          email: googleUser.email,
          name: googleUser.name || googleUser.email.split('@')[0],
          hashedPassword: placeholderPassword,
        },
        include: {
          superAdmin: true,
          memberships: {
            where: { status: MembershipStatus.INVITED },
          },
        },
      });

      logger.info({ userId: user.id, email: user.email }, 'New user created via Google OAuth');
    } else {
      // Note: User model doesn't have image/emailVerified fields
      // If needed in the future, add migration first
    }

    // Auto-activate any invited memberships
    if (user.memberships && user.memberships.length > 0) {
      const invitedMembershipIds = user.memberships.map(m => m.id);
      
      await prisma.membership.updateMany({
        where: { id: { in: invitedMembershipIds } },
        data: { status: MembershipStatus.ACTIVE },
      });

      activatedMemberships = invitedMembershipIds.length;
      logger.info(
        { userId: user.id, count: activatedMemberships },
        'Auto-activated invited memberships via Google OAuth'
      );
    }

    // Create session
    const sessionToken = await createSession(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isSuperAdmin: !!user.superAdmin,
      },
      sessionToken,
      isNewUser,
      activatedMemberships,
    };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Check if Google OAuth is configured
 */
export function isGoogleOAuthConfigured(): boolean {
  return !!(getGoogleClientId() && getGoogleClientSecret());
}

export const oauthService = {
  getGoogleAuthUrl,
  handleGoogleCallback,
  isGoogleOAuthConfigured,
};

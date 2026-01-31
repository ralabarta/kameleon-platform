/**
 * Authentication Middleware
 *
 * Extracts and validates session token, populates user context.
 */

import { TRPCError } from '@trpc/server';
import { validateSession } from '../lib/auth';
import { prisma } from '@kameleon/db';

/**
 * User permission from role
 */
export interface UserPermission {
  key: string;
  scope: 'all' | 'own' | 'team';
}

export interface AuthContext {
  user: {
    id: string;
    email: string;
    name: string;
  } | null;
  /**
   * User permissions in the current tenant context
   * Loaded when tenant context is available
   */
  permissions: UserPermission[];
}

/**
 * Extract session token from request
 */
export function extractSessionToken(req: any): string | null {
  // Try cookie first
  const cookieToken = req.cookies?.['kameleon-session'];
  if (cookieToken) {
    return cookieToken;
  }

  // Try Authorization header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  return null;
}

/**
 * Populate auth context from session token
 */
export async function populateAuthContext(req: any): Promise<AuthContext> {
  const token = extractSessionToken(req);

  if (!token) {
    return { user: null, permissions: [] };
  }

  try {
    const result = await validateSession(token);

    if (!result) {
      return { user: null, permissions: [] };
    }

    return {
      user: result.user,
      permissions: [], // Permissions are loaded separately per tenant context
    };
  } catch (error) {
    console.error('[Auth] Session validation error:', error);
    return { user: null, permissions: [] };
  }
}

/**
 * Load user permissions for a specific tenant
 *
 * Called after tenant context is resolved to get user's permissions
 * in that tenant based on:
 * 1. Direct role assignment via membership
 * 2. Group role assignments (inherited from user groups)
 *
 * Permissions are merged with the highest scope winning:
 * all > team > own
 */
export async function loadUserPermissions(
  userId: string,
  tenantId: string
): Promise<UserPermission[]> {
  try {
    // 1. Get permissions from direct role assignment
    const membership = await prisma.membership.findFirst({
      where: {
        userId,
        tenantId,
        status: 'active',
      },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    const directPermissions: UserPermission[] =
      membership?.role?.rolePermissions.map((rp) => ({
        key: rp.permission.key,
        scope: rp.scope as 'all' | 'own' | 'team',
      })) || [];

    // 2. Get permissions from user groups
    const userGroups = await prisma.userGroupMembership.findMany({
      where: {
        userId,
        group: {
          tenantId,
        },
      },
      include: {
        group: {
          include: {
            roleAssignments: {
              include: {
                role: {
                  include: {
                    rolePermissions: {
                      include: {
                        permission: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    // Flatten group permissions
    const groupPermissions: UserPermission[] = userGroups.flatMap((ugm) =>
      ugm.group.roleAssignments.flatMap((gra) =>
        gra.role.rolePermissions.map((rp) => ({
          key: rp.permission.key,
          scope: rp.scope as 'all' | 'own' | 'team',
        }))
      )
    );

    // 3. Merge permissions with highest scope winning
    const mergedPermissions = mergePermissions([
      ...directPermissions,
      ...groupPermissions,
    ]);

    return mergedPermissions;
  } catch (error) {
    console.error('[Auth] Error loading user permissions:', error);
    return [];
  }
}

/**
 * Merge permissions with highest scope winning
 *
 * Scope hierarchy: all > team > own
 */
function mergePermissions(permissions: UserPermission[]): UserPermission[] {
  const permissionMap = new Map<string, UserPermission>();

  for (const permission of permissions) {
    const existing = permissionMap.get(permission.key);

    if (!existing) {
      permissionMap.set(permission.key, permission);
      continue;
    }

    // Keep permission with higher scope
    const newScopeRank = getScopeRank(permission.scope);
    const existingScopeRank = getScopeRank(existing.scope);

    if (newScopeRank > existingScopeRank) {
      permissionMap.set(permission.key, permission);
    }
  }

  return Array.from(permissionMap.values());
}

/**
 * Get scope rank for comparison
 * Higher rank = more permissive scope
 */
function getScopeRank(scope: 'all' | 'own' | 'team'): number {
  const ranks = { own: 1, team: 2, all: 3 };
  return ranks[scope];
}

/**
 * Require authenticated user
 */
export function requireAuth(user: AuthContext['user']): asserts user is NonNullable<AuthContext['user']> {
  if (!user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }
}

/**
 * Get user memberships with roles
 */
export async function getUserMemberships(userId: string) {
  return prisma.membership.findMany({
    where: { userId, status: 'active' },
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
}

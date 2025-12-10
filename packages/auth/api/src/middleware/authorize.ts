/**
 * @org/auth-api - Authorize Middleware
 * 
 * Role-based access control middleware.
 */

import { ForbiddenError, UnauthorizedError } from '@org/api-utils';
import type { UserRole } from '@org/auth-types';
import type { Request, Response, NextFunction } from 'express';


import type { AuthenticatedRequest } from './authenticate';

/**
 * Authorize middleware - requires authentication first
 * Usage: router.get('/admin', authenticate, authorize(['admin']), handler)
 */
export function authorize(allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    const userRoles = authReq.user.roles || [];
    const hasRole = allowedRoles.some(role => userRoles.includes(role));

    if (!hasRole) {
      next(new ForbiddenError(
        `Access denied. Required roles: ${allowedRoles.join(', ')}`
      ));
      return;
    }

    next();
  };
}

/**
 * Require email verification
 */
export function requireEmailVerified() {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthenticatedRequest;
    if (!authReq.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    if (!authReq.user.emailVerified) {
      next(new ForbiddenError('Email verification required'));
      return;
    }

    next();
  };
}

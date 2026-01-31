/**
 * @org/auth-api - Authenticate Middleware
 * 
 * Express middleware for JWT authentication.
 * Extracts and verifies the Bearer token from Authorization header.
 */

import { asyncHandler } from '@org/api-utils';
import type { AuthClaims } from '@org/auth-types';
import type { Request, Response, NextFunction, RequestHandler } from 'express';

import { InvalidTokenError, TokenExpiredError } from '../errors';
import type { AuthProvider } from '../ports/auth-provider';

/**
 * Extended request with auth properties
 */
export interface AuthenticatedRequest extends Request {
  user?: AuthClaims;
  token?: string;
}

/**
 * Options for authenticate middleware
 */
export interface AuthenticateOptions {
  /** If true, don't throw error for missing/invalid token, just set req.user to undefined */
  optional?: boolean;
}

/**
 * Creates an authenticate middleware
 */
export function createAuthenticateMiddleware(authProvider: AuthProvider): (options?: AuthenticateOptions) => RequestHandler {
  /**
   * Middleware that verifies JWT and attaches user claims to request
   */
  return function authenticate(options: AuthenticateOptions = {}): RequestHandler {
    return asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      const authHeader = req.headers.authorization;
      
      if (!authHeader) {
        if (options.optional) {
          next();
          return;
        }
        throw new InvalidTokenError('Authorization header is required');
      }

      const parts = authHeader.split(' ');
      if (parts.length !== 2 || parts[0] !== 'Bearer') {
        if (options.optional) {
          next();
          return;
        }
        throw new InvalidTokenError('Invalid authorization header format. Use: Bearer <token>');
      }

      const token = parts[1] as string;
      
      try {
        const claims = await authProvider.verifyToken(token);
        const authReq = req as AuthenticatedRequest;
        authReq.user = claims;
        authReq.token = token;
        next();
      } catch (error) {
        if (options.optional) {
          next();
          return;
        }
        
        if (error instanceof Error) {
          if (error.message.includes('expired')) {
            throw new TokenExpiredError();
          }
          throw new InvalidTokenError(error.message);
        }
        throw new InvalidTokenError('Token verification failed');
      }
    });
  };
}

/**
 * Simple authenticate middleware factory
 * Usage: router.get('/protected', authenticate(authProvider), handler)
 */
export function authenticate(authProvider: AuthProvider, options?: AuthenticateOptions): RequestHandler {
  return createAuthenticateMiddleware(authProvider)(options);
}

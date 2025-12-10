/**
 * @org/auth-api - Auth Errors
 * 
 * Domain-specific errors for authentication operations.
 */

import { DomainError, NotFoundError } from '@org/api-utils';
export { UnauthorizedError, ForbiddenError } from '@org/api-utils';

/**
 * User not found
 */
export class UserNotFoundError extends NotFoundError {
  constructor(identifier: string) {
    super('User', identifier);
  }
}

/**
 * Invalid credentials (email/password)
 */
export class InvalidCredentialsError extends DomainError {
  constructor() {
    super('INVALID_CREDENTIALS', 'Invalid email or password', 401);
  }
}

/**
 * Email not verified
 */
export class EmailNotVerifiedError extends DomainError {
  constructor(email: string) {
    super('EMAIL_NOT_VERIFIED', `Email ${email} has not been verified`, 403);
  }
}

/**
 * User is suspended
 */
export class UserSuspendedError extends DomainError {
  constructor(_userId: string) {
    super('USER_SUSPENDED', 'User account has been suspended', 403);
  }
}

/**
 * Email already exists
 */
export class EmailAlreadyExistsError extends DomainError {
  constructor(email: string) {
    super('EMAIL_ALREADY_EXISTS', `Email ${email} is already registered`, 409, { email });
  }
}

/**
 * Invalid token (expired, malformed, etc.)
 */
export class InvalidTokenError extends DomainError {
  constructor(reason: string = 'Token is invalid') {
    super('INVALID_TOKEN', reason, 401);
  }
}

/**
 * Token expired
 */
export class TokenExpiredError extends DomainError {
  constructor() {
    super('TOKEN_EXPIRED', 'Token has expired', 401);
  }
}

/**
 * Password too weak
 */
export class PasswordTooWeakError extends DomainError {
  constructor(requirements: string) {
    super('PASSWORD_TOO_WEAK', `Password does not meet requirements: ${requirements}`, 400);
  }
}

/**
 * Passwords don't match
 */
export class PasswordsDontMatchError extends DomainError {
  constructor() {
    super('PASSWORDS_DONT_MATCH', 'Password and confirm password do not match', 400);
  }
}

/**
 * Current password is incorrect
 */
export class IncorrectPasswordError extends DomainError {
  constructor() {
    super('INCORRECT_PASSWORD', 'Current password is incorrect', 401);
  }
}

/**
 * Session expired
 */
export class SessionExpiredError extends DomainError {
  constructor() {
    super('SESSION_EXPIRED', 'Session has expired', 401);
  }
}

import type { HttpStatusCode } from '@org/types';

export class DomainError extends Error {
  public readonly timestamp: string;

  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: HttpStatusCode = 400,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'DomainError';
    this.timestamp = new Date().toISOString();
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      error: this.message,
      code: this.code,
      details: this.details,
      timestamp: this.timestamp,
    };
  }
}

// === Errores Predefinidos ===

export class NotFoundError extends DomainError {
  constructor(entity: string, id?: string) {
    super(
      'NOT_FOUND',
      id ? `${entity} with id '${id}' not found` : `${entity} not found`,
      404
    );
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = 'Authentication required') {
    super('UNAUTHORIZED', message, 401);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = 'Insufficient permissions') {
    super('FORBIDDEN', message, 403);
  }
}

export class ConflictError extends DomainError {
  constructor(message: string, details?: unknown) {
    super('CONFLICT', message, 409, details);
  }
}

export class ValidationError extends DomainError {
  constructor(details: Array<{ path: string; message: string }>) {
    super('VALIDATION_ERROR', 'Validation failed', 400, details);
  }
}

export class BadRequestError extends DomainError {
  constructor(message: string, details?: unknown) {
    super('BAD_REQUEST', message, 400, details);
  }
}

export class TooManyRequestsError extends DomainError {
  constructor(retryAfter?: number) {
    super('TOO_MANY_REQUESTS', 'Too many requests', 429, { retryAfter });
  }
}

export class InternalError extends DomainError {
  constructor(message = 'Internal server error') {
    super('INTERNAL_ERROR', message, 500);
  }
}

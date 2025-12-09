import type { HttpStatusCode } from '@org/types';

export class ApiError extends Error {
  public readonly timestamp: string;

  constructor(
    public readonly statusCode: HttpStatusCode | 0,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
    public readonly requestId?: string
  ) {
    super(message);
    this.name = 'ApiError';
    this.timestamp = new Date().toISOString();
  }

  // === Type Guards ===

  static isApiError(error: unknown): error is ApiError {
    return error instanceof ApiError;
  }

  static isNotFound(error: unknown): boolean {
    return ApiError.isApiError(error) && error.statusCode === 404;
  }

  static isUnauthorized(error: unknown): boolean {
    return ApiError.isApiError(error) && error.statusCode === 401;
  }

  static isForbidden(error: unknown): boolean {
    return ApiError.isApiError(error) && error.statusCode === 403;
  }

  static isValidationError(error: unknown): boolean {
    return ApiError.isApiError(error) && error.code === 'VALIDATION_ERROR';
  }

  static isNetworkError(error: unknown): boolean {
    return ApiError.isApiError(error) && error.statusCode === 0;
  }

  static isServerError(error: unknown): boolean {
    return ApiError.isApiError(error) && error.statusCode >= 500;
  }

  static isClientError(error: unknown): boolean {
    return ApiError.isApiError(error) && error.statusCode >= 400 && error.statusCode < 500;
  }
}

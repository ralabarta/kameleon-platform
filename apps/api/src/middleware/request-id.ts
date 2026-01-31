/**
 * Request ID Middleware
 *
 * Generates unique request IDs for tracing requests through the system.
 */

import { v4 as uuid } from 'uuid';

/**
 * Extract or generate request ID from headers
 */
export function getRequestId(headers: Headers | Record<string, string | undefined>): string {
  // Check for existing request ID from reverse proxy or client
  const existingId =
    (headers instanceof Headers
      ? headers.get('x-request-id')
      : headers['x-request-id']) ||
    (headers instanceof Headers
      ? headers.get('x-trace-id')
      : headers['x-trace-id']);

  if (existingId && typeof existingId === 'string') {
    return existingId;
  }

  return uuid();
}

/**
 * Request context with tracing info
 */
export interface RequestContext {
  requestId: string;
  tenantId?: string;
  userId?: string;
  startTime: number;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Create request context from request headers
 */
export function createRequestContext(
  headers: Headers | Record<string, string | undefined>
): RequestContext {
  return {
    requestId: getRequestId(headers),
    startTime: Date.now(),
    ipAddress:
      (headers instanceof Headers
        ? headers.get('x-forwarded-for')
        : headers['x-forwarded-for'])?.split(',')[0] ||
      (headers instanceof Headers
        ? headers.get('x-real-ip')
        : headers['x-real-ip']) ||
      undefined,
    userAgent:
      (headers instanceof Headers
        ? headers.get('user-agent')
        : headers['user-agent']) || undefined,
  };
}

/**
 * Add tenant and user context to request context
 */
export function enrichRequestContext(
  ctx: RequestContext,
  tenantId?: string,
  userId?: string
): RequestContext {
  return {
    ...ctx,
    tenantId,
    userId,
  };
}

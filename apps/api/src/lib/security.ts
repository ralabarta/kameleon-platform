/**
 * Security Utilities
 *
 * Security-related helpers and validation functions.
 */

/**
 * Validate that tenant ID is never accepted from client input
 *
 * This is a runtime check to ensure tenant isolation.
 * Should be called on router inputs that might contain tenant data.
 */
export function assertNoTenantInInput(input: Record<string, any>): void {
  const forbiddenFields = ['tenantId', 'tenant_id', 'TenantId', 'tenant'];

  for (const field of forbiddenFields) {
    if (field in input) {
      throw new Error(
        `Security violation: tenant identifier "${field}" must not be provided in input`
      );
    }
  }
}

/**
 * Check if all mutations in a list are protected by permission checks
 *
 * This is a development-time validation helper.
 */
export function validateMutationsHavePermissions(
  routerProcedures: Record<string, any>
): string[] {
  const unprotectedMutations: string[] = [];

  for (const [name, procedure] of Object.entries(routerProcedures)) {
    // Check if it's a mutation
    if (procedure._type === 'mutation') {
      // Check if it has permission middleware
      const hasPermissionCheck = procedure._def?.middlewares?.some(
        (m: any) => m.name === 'permissionMiddleware'
      );

      if (!hasPermissionCheck) {
        unprotectedMutations.push(name);
      }
    }
  }

  return unprotectedMutations;
}

/**
 * Secure cookie options
 */
export function getSecureCookieOptions(isProduction: boolean) {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? ('strict' as const) : ('lax' as const),
    path: '/',
    domain: isProduction ? process.env.COOKIE_DOMAIN : undefined,
  };
}

/**
 * Parse and validate allowed CORS origins
 */
export function getCorsOrigins(): string[] {
  const origins = process.env.CORS_ORIGINS;
  if (!origins) {
    // Development default
    return ['http://localhost:3000'];
  }
  return origins.split(',').map((o) => o.trim());
}

/**
 * Create CORS configuration for subdomain access
 */
export function getCorsConfig(isProduction: boolean) {
  const origins = getCorsOrigins();

  return {
    origin: isProduction
      ? (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
          // Allow requests with no origin (same-origin, Postman, etc.)
          if (!origin) {
            callback(null, true);
            return;
          }

          // Check against allowed origins
          if (origins.includes(origin)) {
            callback(null, true);
            return;
          }

          // Check for subdomain pattern (e.g., *.kameleon.app)
          const appDomain = process.env.APP_DOMAIN || 'kameleon.app';
          const subdomainPattern = new RegExp(`^https?://[a-zA-Z0-9-]+\\.${appDomain.replace('.', '\\.')}$`);
          if (subdomainPattern.test(origin)) {
            callback(null, true);
            return;
          }

          callback(new Error('Not allowed by CORS'));
        }
      : true, // Allow all origins in development
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-Tenant-Slug'],
    exposedHeaders: ['X-Request-ID'],
    maxAge: 86400, // 24 hours
  };
}

/**
 * Rate limiting configuration
 */
export function getRateLimitConfig() {
  return {
    windowMs: 60 * 1000, // 1 minute
    max: process.env.NODE_ENV === 'production' ? 100 : 1000, // requests per window
    message: 'Too many requests, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
  };
}

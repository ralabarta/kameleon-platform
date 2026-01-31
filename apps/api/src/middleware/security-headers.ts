/**
 * Security Headers Middleware
 *
 * Implements CSP, HSTS, and other security headers.
 */

import { Request, Response, NextFunction } from 'express';

/**
 * Security headers configuration
 */
export interface SecurityHeadersConfig {
  /** Enable Content-Security-Policy */
  csp?: boolean;
  /** Enable Strict-Transport-Security (HSTS) */
  hsts?: boolean;
  /** Enable X-Frame-Options */
  frameOptions?: 'DENY' | 'SAMEORIGIN' | false;
  /** Enable X-Content-Type-Options */
  contentTypeNoSniff?: boolean;
  /** Enable X-XSS-Protection */
  xssProtection?: boolean;
  /** Enable Referrer-Policy */
  referrerPolicy?: string | false;
  /** Additional CSP directives */
  cspDirectives?: Record<string, string[]>;
}

/**
 * Default CSP directives
 */
const DEFAULT_CSP_DIRECTIVES: Record<string, string[]> = {
  'default-src': ["'self'"],
  'script-src': ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
  'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  'font-src': ["'self'", 'https://fonts.gstatic.com'],
  'img-src': ["'self'", 'data:', 'https:', 'blob:'],
  'connect-src': [
    "'self'",
    'https://*.supabase.co',
    'wss://*.supabase.co',
    process.env.API_URL || 'http://localhost:3001',
  ],
  'frame-ancestors': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
};

/**
 * Build CSP header string
 */
function buildCSP(directives: Record<string, string[]>): string {
  return Object.entries(directives)
    .map(([key, values]) => `${key} ${values.join(' ')}`)
    .join('; ');
}

/**
 * Security headers middleware factory
 */
export function securityHeaders(config: SecurityHeadersConfig = {}) {
  const {
    csp = true,
    hsts = true,
    frameOptions = 'DENY',
    contentTypeNoSniff = true,
    xssProtection = true,
    referrerPolicy = 'strict-origin-when-cross-origin',
    cspDirectives = {},
  } = config;

  return (_req: Request, res: Response, next: NextFunction) => {
    // Content-Security-Policy
    if (csp) {
      const mergedDirectives = { ...DEFAULT_CSP_DIRECTIVES };
      for (const [key, values] of Object.entries(cspDirectives)) {
        mergedDirectives[key] = [
          ...(mergedDirectives[key] || []),
          ...values,
        ];
      }
      res.setHeader('Content-Security-Policy', buildCSP(mergedDirectives));
    }

    // Strict-Transport-Security (HSTS)
    if (hsts && process.env.NODE_ENV === 'production') {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains; preload'
      );
    }

    // X-Frame-Options
    if (frameOptions) {
      res.setHeader('X-Frame-Options', frameOptions);
    }

    // X-Content-Type-Options
    if (contentTypeNoSniff) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    }

    // X-XSS-Protection
    if (xssProtection) {
      res.setHeader('X-XSS-Protection', '1; mode=block');
    }

    // Referrer-Policy
    if (referrerPolicy) {
      res.setHeader('Referrer-Policy', referrerPolicy);
    }

    // Permissions-Policy
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), interest-cohort=()'
    );

    next();
  };
}

/**
 * CORS headers for API
 */
export function corsHeaders(allowedOrigins: string[] = []) {
  const origins = new Set([
    'http://localhost:3000',
    'http://localhost:3001',
    process.env.APP_URL,
    ...allowedOrigins,
  ].filter(Boolean));

  return (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;

    if (origin && origins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    }

    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader(
      'Access-Control-Allow-Methods',
      'GET, POST, PUT, DELETE, OPTIONS, PATCH'
    );
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Request-ID, X-Tenant-ID'
    );
    res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours

    // Handle preflight
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  };
}

/**
 * CSP report-only middleware (for testing)
 */
export function cspReportOnly(reportUri: string) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const csp = buildCSP(DEFAULT_CSP_DIRECTIVES) + `; report-uri ${reportUri}`;
    res.setHeader('Content-Security-Policy-Report-Only', csp);
    next();
  };
}

export default securityHeaders;

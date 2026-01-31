/**
 * Tenant Resolution
 *
 * Resolves tenant from:
 * 1. Subdomain (primary): {slug}.kameleon.app
 * 2. Header (secondary, testing only): X-Tenant-Slug
 *
 * Returns null if tenant cannot be resolved.
 */

import { PartialTenantContext } from './context';

/**
 * Extract tenant slug from subdomain
 *
 * Examples:
 * - demo.kameleon.app → "demo"
 * - acme-corp.localhost:3000 → "acme-corp"
 * - localhost:3000 → null (no subdomain)
 * - www.kameleon.app → null (www is not a tenant)
 *
 * @param host - Request host header (e.g., "demo.kameleon.app")
 * @returns Tenant slug or null
 */
export function extractTenantFromSubdomain(host: string | undefined | null): string | null {
  if (!host) return null;

  // Remove port if present
  const hostWithoutPort = host.split(':')[0];

  // Split by dots
  const parts = hostWithoutPort.split('.');

  // Need at least 2 parts for a subdomain
  if (parts.length < 2) return null;

  // For localhost (e.g., demo.localhost), 2 parts is valid
  // For standard domains (e.g., demo.kameleon.app), need 3+ parts
  const isLocalhost = parts[parts.length - 1] === 'localhost';
  if (!isLocalhost && parts.length < 3) return null;

  // Get the first part (potential tenant slug)
  const firstPart = parts[0];

  // Ignore common non-tenant subdomains
  const ignoredSubdomains = ['www', 'api', 'app', 'admin'];
  if (ignoredSubdomains.includes(firstPart)) return null;

  // Validate slug format (alphanumeric and hyphens, 2-63 chars)
  const slugRegex = /^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/;
  if (!slugRegex.test(firstPart)) return null;

  return firstPart;
}

/**
 * Extract tenant slug from header
 *
 * Used for testing and internal integrations.
 * Header name: X-Tenant-Slug
 *
 * @param headers - Request headers object or Map
 * @returns Tenant slug or null
 */
export function extractTenantFromHeader(
  headers: Record<string, string | string[] | undefined> | Map<string, string> | Headers
): string | null {
  let tenantSlug: string | string[] | undefined | null = null;

  // Handle different header types
  if (headers instanceof Map) {
    tenantSlug = headers.get('x-tenant-slug') || headers.get('X-Tenant-Slug');
  } else if (headers instanceof Headers) {
    tenantSlug = headers.get('x-tenant-slug') || headers.get('X-Tenant-Slug');
  } else {
    tenantSlug = headers['x-tenant-slug'] || headers['X-Tenant-Slug'];
  }

  // Handle array values (some frameworks return arrays)
  if (Array.isArray(tenantSlug)) {
    tenantSlug = tenantSlug[0];
  }

  if (!tenantSlug || typeof tenantSlug !== 'string') return null;

  // Validate slug format
  const slugRegex = /^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/;
  if (!slugRegex.test(tenantSlug)) return null;

  return tenantSlug;
}

/**
 * Resolve tenant context from request
 *
 * Resolution order:
 * 1. Subdomain (primary)
 * 2. Header X-Tenant-Slug (fallback for testing)
 *
 * @param host - Request host header
 * @param headers - Request headers
 * @returns Partial tenant context or null if not resolvable
 */
export function resolveTenantContext(
  host: string | undefined | null,
  headers: Record<string, string | string[] | undefined> | Map<string, string> | Headers
): PartialTenantContext | null {
  // Try subdomain first (primary method)
  const subdomainSlug = extractTenantFromSubdomain(host);
  if (subdomainSlug) {
    return { tenantSlug: subdomainSlug };
  }

  // Fallback to header (for testing/internal use)
  const headerSlug = extractTenantFromHeader(headers);
  if (headerSlug) {
    return { tenantSlug: headerSlug };
  }

  // No tenant could be resolved
  return null;
}

/**
 * Validate tenant slug format
 *
 * Rules:
 * - 2-63 characters
 * - Lowercase alphanumeric and hyphens
 * - Must start and end with alphanumeric
 * - Cannot be a reserved word
 *
 * @param slug - Tenant slug to validate
 * @returns true if valid, false otherwise
 */
export function isValidTenantSlug(slug: string): boolean {
  // Check length
  if (slug.length < 2 || slug.length > 63) return false;

  // Check format
  const slugRegex = /^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/;
  if (!slugRegex.test(slug)) return false;

  // Check reserved words
  const reservedSlugs = [
    'www',
    'api',
    'app',
    'admin',
    'dashboard',
    'login',
    'signup',
    'auth',
    'static',
    'cdn',
    'assets',
    'public',
    'docs',
    'blog',
    'help',
    'support',
    'status',
    'mail',
    'email',
  ];

  if (reservedSlugs.includes(slug)) return false;

  return true;
}

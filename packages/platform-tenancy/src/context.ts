/**
 * Tenant Context
 *
 * Defines the tenant context that is carried throughout a request.
 * This context is resolved at the beginning of each request and used
 * to filter all database queries.
 */

/**
 * Tenant context interface
 */
export interface TenantContext {
  /**
   * Tenant UUID (from database)
   * Set after tenant slug is resolved from the database
   */
  tenantId: string;

  /**
   * Tenant slug (from subdomain or header)
   * Used for routing and display
   */
  tenantSlug: string;

  /**
   * Optional plan information
   * Can be loaded lazily if needed for authorization
   */
  plan?: {
    planKey: string;
    maxUsers: number | null;
    maxProjects: number | null;
    allowedModules: string[];
  };
}

/**
 * Partial tenant context with only slug resolved
 * Used before database lookup
 */
export interface PartialTenantContext {
  tenantSlug: string;
}

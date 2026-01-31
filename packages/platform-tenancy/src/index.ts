/**
 * @kameleon/platform-tenancy
 *
 * Tenant resolution and context management for Kameleon Platform
 */

// Context types
export type { TenantContext, PartialTenantContext } from './context';

// Resolver functions
export {
  extractTenantFromSubdomain,
  extractTenantFromHeader,
  resolveTenantContext,
  isValidTenantSlug,
} from './resolver';

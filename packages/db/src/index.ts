/**
 * @kameleon/db
 *
 * Prisma database client and utilities for Kameleon Platform
 */

export { prisma, default } from './client';
export * from '@prisma/client';

// Tenant middleware
export {
  tenantMiddleware,
  setTenantContext,
  getTenantContext,
  clearTenantContext,
  withTenant,
  enableTenantBypass,
  disableTenantBypass,
} from './tenant-middleware';

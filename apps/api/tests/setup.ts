/**
 * Vitest Test Setup
 *
 * Configures the test environment for integration tests.
 * 
 * IMPORTANT: This file only handles database connection lifecycle.
 * Individual test files are responsible for their own data cleanup/setup.
 *
 * @module tests/setup
 */

import { prisma } from '@kameleon/db';
import { beforeAll, afterAll } from 'vitest';

// ===========================================
// VITEST LIFECYCLE HOOKS
// ===========================================

/**
 * Before all tests: Verify database connection
 * 
 * Individual test files handle their own data setup via beforeAll/beforeEach.
 */
beforeAll(async () => {
  try {
    await prisma.$connect();
    // eslint-disable-next-line no-console
    console.log('✓ Test database connected');
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('✗ Failed to connect to test database:', error);
    throw error;
  }
});

/**
 * After all tests: Disconnect from database
 */
afterAll(async () => {
  await prisma.$disconnect();
  // eslint-disable-next-line no-console
  console.log('✓ Test database disconnected');
});

// ===========================================
// EXPORTS FOR TEST FILES
// ===========================================

/**
 * Export prisma client for use in tests
 */
export { prisma as testPrisma };

/**
 * Test user credentials for authentication tests
 */
export const TEST_USER = {
  email: 'test@test.com',
  password: 'test123',
  name: 'Test User',
};

/**
 * Test tenant for multi-tenancy tests
 */
export const TEST_TENANT = {
  slug: 'test-tenant',
  name: 'Test Tenant',
};

/**
 * Helper to clean specific tables (for use in individual test files)
 * 
 * @param tables - Array of table names to truncate
 */
export async function cleanTables(tables: string[]): Promise<void> {
  await prisma.$executeRawUnsafe('SET session_replication_role = replica;');
  
  for (const table of tables) {
    try {
      await prisma.$executeRawUnsafe(`TRUNCATE TABLE "${table}" CASCADE;`);
    } catch {
      // Table might not exist - ignore
    }
  }
  
  await prisma.$executeRawUnsafe('SET session_replication_role = DEFAULT;');
}

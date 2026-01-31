/**
 * Tenant Isolation Integration Tests
 *
 * Validates that multi-tenant data isolation works correctly.
 * CRITICAL: These tests must pass before production deployment.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { prisma, setTenantContext, clearTenantContext, enableTenantBypass, disableTenantBypass } from '@kameleon/db';

describe('Tenant Isolation', () => {
  let tenant1Id: string;
  let tenant2Id: string;
  let user1Id: string;
  let user2Id: string;
  let role1Id: string;
  let role2Id: string;

  beforeAll(async () => {
    // Create test tenants
    const tenant1 = await prisma.tenant.create({
      data: { slug: 'test-tenant-1', name: 'Test Tenant 1' },
    });
    tenant1Id = tenant1.id;

    const tenant2 = await prisma.tenant.create({
      data: { slug: 'test-tenant-2', name: 'Test Tenant 2' },
    });
    tenant2Id = tenant2.id;

    // Create test users
    const user1 = await prisma.user.create({
      data: {
        email: 'user1@test.com',
        name: 'User 1',
        hashedPassword: 'hashed',
      },
    });
    user1Id = user1.id;

    const user2 = await prisma.user.create({
      data: {
        email: 'user2@test.com',
        name: 'User 2',
        hashedPassword: 'hashed',
      },
    });
    user2Id = user2.id;

    // Create roles for each tenant
    setTenantContext(tenant1Id);
    const role1 = await prisma.role.create({
      data: {
        tenantId: tenant1Id,
        name: 'Admin',
        description: 'Admin role',
      },
    });
    role1Id = role1.id;

    setTenantContext(tenant2Id);
    const role2 = await prisma.role.create({
      data: {
        tenantId: tenant2Id,
        name: 'Admin',
        description: 'Admin role',
      },
    });
    role2Id = role2.id;

    clearTenantContext();
  });

  afterEach(async () => {
    // Cleanup data created during individual tests with bypass
    enableTenantBypass();

    try {
      await prisma.membership.deleteMany({
        where: {
          tenantId: { in: [tenant1Id, tenant2Id] },
        },
      });
      // We don't delete roles/tenants/users here as they are needed for other tests
    } finally {
      disableTenantBypass();
    }
  });

  afterAll(async () => {
    // Cleanup test data with bypass
    enableTenantBypass();

    try {
      await prisma.membership.deleteMany({
        where: {
          tenantId: { in: [tenant1Id, tenant2Id] },
        },
      });

      await prisma.role.deleteMany({
        where: {
          tenantId: { in: [tenant1Id, tenant2Id] },
        },
      });

      await prisma.tenant.deleteMany({
        where: {
          id: { in: [tenant1Id, tenant2Id] },
        },
      });

      await prisma.user.deleteMany({
        where: {
          id: { in: [user1Id, user2Id] },
        },
      });
    } finally {
      disableTenantBypass();
    }

    await prisma.$disconnect();
  });

  it('should isolate roles between tenants', async () => {
    // Set context to tenant 1
    setTenantContext(tenant1Id);

    const tenant1Roles = await prisma.role.findMany();
    expect(tenant1Roles).toHaveLength(1);
    expect(tenant1Roles[0].id).toBe(role1Id);

    // Set context to tenant 2
    setTenantContext(tenant2Id);

    const tenant2Roles = await prisma.role.findMany();
    expect(tenant2Roles).toHaveLength(1);
    expect(tenant2Roles[0].id).toBe(role2Id);

    clearTenantContext();
  });

  it('should prevent cross-tenant data access for memberships', async () => {
    // Create membership in tenant 1
    setTenantContext(tenant1Id);
    const membership1 = await prisma.membership.create({
      data: {
        tenantId: tenant1Id,
        userId: user1Id,
        roleId: role1Id,
        status: 'active',
      },
    });

    // Create membership in tenant 2
    setTenantContext(tenant2Id);
    const membership2 = await prisma.membership.create({
      data: {
        tenantId: tenant2Id,
        userId: user2Id,
        roleId: role2Id,
        status: 'active',
      },
    });

    // Query from tenant 1 should only see tenant 1 memberships
    setTenantContext(tenant1Id);
    const tenant1Memberships = await prisma.membership.findMany();
    expect(tenant1Memberships).toHaveLength(1);
    expect(tenant1Memberships[0].id).toBe(membership1.id);
    expect(tenant1Memberships[0].tenantId).toBe(tenant1Id);

    // Query from tenant 2 should only see tenant 2 memberships
    setTenantContext(tenant2Id);
    const tenant2Memberships = await prisma.membership.findMany();
    expect(tenant2Memberships).toHaveLength(1);
    expect(tenant2Memberships[0].id).toBe(membership2.id);
    expect(tenant2Memberships[0].tenantId).toBe(tenant2Id);

    clearTenantContext();
  });

  it('should throw error when trying to access tenant-scoped model without context', async () => {
    clearTenantContext();

    await expect(async () => {
      await prisma.role.findMany();
    }).rejects.toThrow(/Tenant context is required/);
  });

  it('should auto-inject tenant_id on create operations', async () => {
    setTenantContext(tenant1Id);

    // Create membership without explicit tenantId
    const membership = await prisma.membership.create({
      data: {
        userId: user1Id,
        roleId: role1Id,
        status: 'invited',
        // tenantId is auto-injected by middleware
      },
    });

    expect(membership.tenantId).toBe(tenant1Id);

    clearTenantContext();
  });

  it('should ensure users can belong to multiple tenants', async () => {
    setTenantContext(tenant1Id);
    await prisma.membership.create({
      data: {
        tenantId: tenant1Id,
        userId: user1Id,
        roleId: role1Id,
        status: 'active',
      },
    });

    setTenantContext(tenant2Id);
    await prisma.membership.create({
      data: {
        tenantId: tenant2Id,
        userId: user1Id,
        roleId: role2Id,
        status: 'active',
      },
    });

    // User should have memberships in both tenants
    clearTenantContext();
    const user = await prisma.user.findUnique({
      where: { id: user1Id },
      include: { memberships: true },
    });

    expect(user?.memberships).toHaveLength(2);

    const tenantIds = user?.memberships.map((m) => m.tenantId).sort();
    expect(tenantIds).toEqual([tenant1Id, tenant2Id].sort());

    clearTenantContext();
  });
});

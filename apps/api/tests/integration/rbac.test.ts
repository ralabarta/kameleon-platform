/**
 * RBAC Integration Tests
 *
 * Tests for role creation, permission assignment, and enforcement.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { prisma } from '@kameleon/db';
import { rbacService } from '../../src/services/rbac.service';

/**
 * Test helpers
 */
async function createTestTenant(slug: string) {
  return prisma.tenant.create({
    data: {
      slug,
      name: `Test Tenant ${slug}`,
    },
  });
}

async function createTestUser(email: string) {
  return prisma.user.create({
    data: {
      email,
      name: 'Test User',
      hashedPassword: 'test-hash',
    },
  });
}

// Helper for audit context in tests
function getTestAuditContext(tenantId: string, userId?: string) {
  return {
    tenantId,
    userId: userId || 'test-user-id',
    requestId: 'test-request-' + Date.now(),
    userAgent: 'test-agent',
    ipAddress: '127.0.0.1',
  };
}

async function cleanupTestData() {
  // Clean up in reverse dependency order
  await prisma.auditLog.deleteMany({});
  await prisma.rolePermission.deleteMany({});
  await prisma.membership.deleteMany({});
  await prisma.role.deleteMany({});
  await prisma.tenantModule.deleteMany({});
  await prisma.subscription.deleteMany({});
  await prisma.tenant.deleteMany({});
  await prisma.user.deleteMany({});
}

describe('RBAC Service', () => {
  let testTenant: any;
  let testUser: any;

  beforeAll(async () => {
    await cleanupTestData();
    testTenant = await createTestTenant('rbac-test-tenant');
    testUser = await createTestUser('rbac-test@example.com');
    
    // Seed permissions
    await rbacService.seedPermissions();
  });

  afterAll(async () => {
    await cleanupTestData();
  });

  beforeEach(async () => {
    // Clean roles before each test (except permissions)
    await prisma.rolePermission.deleteMany({});
    await prisma.membership.deleteMany({});
    await prisma.role.deleteMany({ where: { tenantId: testTenant.id } });
  });

  describe('T122: Role Creation', () => {
    it('should create a new role', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Test Manager',
        description: 'Can manage test resources',
        auditContext: getTestAuditContext(testTenant.id),
      });

      expect(role).toBeDefined();
      expect(role.name).toBe('Test Manager');
      expect(role.description).toBe('Can manage test resources');
      expect(role.isSystem).toBe(false);
      expect(role.tenantId).toBe(testTenant.id);
    });

    it('should reject duplicate role names in same tenant', async () => {
      await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Unique Role',
      });

      await expect(
        rbacService.createRole({
          tenantId: testTenant.id,
          name: 'Unique Role',
        })
      ).rejects.toThrow('already exists');
    });

    it('should allow same role name in different tenants', async () => {
      const otherTenant = await createTestTenant('rbac-test-tenant-2');

      await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Common Role',
      });

      const role2 = await rbacService.createRole({
        tenantId: otherTenant.id,
        name: 'Common Role',
      });

      expect(role2).toBeDefined();
      expect(role2.name).toBe('Common Role');
    });
  });

  describe('T123: Permission Assignment', () => {
    it('should assign permissions to a role', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Permission Test Role',
      });

      const permissions = await prisma.permission.findMany({ take: 3 });

      const updatedRole = await rbacService.assignPermissions({
        roleId: role.id,
        tenantId: testTenant.id,
        permissions: permissions.map((p) => ({
          permissionId: p.id,
          scope: 'all' as const,
        })),
      });

      expect(updatedRole.rolePermissions).toHaveLength(3);
    });

    it('should replace existing permissions on reassignment', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Replace Permission Role',
      });

      const allPermissions = await prisma.permission.findMany();
      const firstTwo = allPermissions.slice(0, 2);
      const lastTwo = allPermissions.slice(-2);

      // Assign first two
      await rbacService.assignPermissions({
        roleId: role.id,
        tenantId: testTenant.id,
        permissions: firstTwo.map((p) => ({
          permissionId: p.id,
          scope: 'all' as const,
        })),
      });

      // Replace with last two
      const updatedRole = await rbacService.assignPermissions({
        roleId: role.id,
        tenantId: testTenant.id,
        permissions: lastTwo.map((p) => ({
          permissionId: p.id,
          scope: 'own' as const,
        })),
      });

      expect(updatedRole.rolePermissions).toHaveLength(2);
      expect(updatedRole.rolePermissions[0].scope).toBe('own');
    });

    it('should reject invalid permission IDs', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Invalid Permission Role',
      });

      await expect(
        rbacService.assignPermissions({
          roleId: role.id,
          tenantId: testTenant.id,
          permissions: [
            { permissionId: 'invalid-uuid', scope: 'all' },
          ],
        })
      ).rejects.toThrow();
    });
  });

  describe('T124-T126: Permission Enforcement', () => {
    it('should load user permissions from role', async () => {
      // Create role with permissions
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'User Role',
      });

      const permissions = await prisma.permission.findMany({ take: 2 });
      await rbacService.assignPermissions({
        roleId: role.id,
        tenantId: testTenant.id,
        permissions: [
          { permissionId: permissions[0].id, scope: 'all' },
          { permissionId: permissions[1].id, scope: 'own' },
        ],
      });

      // Create membership with role
      await prisma.membership.create({
        data: {
          tenantId: testTenant.id,
          userId: testUser.id,
          roleId: role.id,
          status: 'active',
        },
      });

      // Get user permissions
      const userPermissions = await rbacService.getUserPermissions(
        testUser.id,
        testTenant.id
      );

      expect(userPermissions).toHaveLength(2);
      expect(userPermissions[0].scope).toBe('all');
      expect(userPermissions[1].scope).toBe('own');
    });

    it('should return empty permissions for user without role', async () => {
      await prisma.membership.create({
        data: {
          tenantId: testTenant.id,
          userId: testUser.id,
          roleId: null,
          status: 'active',
        },
      });

      const userPermissions = await rbacService.getUserPermissions(
        testUser.id,
        testTenant.id
      );

      expect(userPermissions).toHaveLength(0);
    });

    it('should return empty permissions for suspended membership', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Suspended Test Role',
      });

      await prisma.membership.create({
        data: {
          tenantId: testTenant.id,
          userId: testUser.id,
          roleId: role.id,
          status: 'suspended',
        },
      });

      const userPermissions = await rbacService.getUserPermissions(
        testUser.id,
        testTenant.id
      );

      expect(userPermissions).toHaveLength(0);
    });

    it('should return empty permissions for invited membership', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Invited Test Role',
      });

      await prisma.membership.create({
        data: {
          tenantId: testTenant.id,
          userId: testUser.id,
          roleId: role.id,
          status: 'invited',
        },
      });

      const userPermissions = await rbacService.getUserPermissions(
        testUser.id,
        testTenant.id
      );

      expect(userPermissions).toHaveLength(0);
    });
  });

  describe('Role Deletion', () => {
    it('should delete a role without assignments', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Deletable Role',
      });

      await rbacService.deleteRole(role.id, testTenant.id);

      const deletedRole = await prisma.role.findUnique({
        where: { id: role.id },
      });

      expect(deletedRole).toBeNull();
    });

    it('should reject deletion of role with assignments', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Assigned Role',
      });

      await prisma.membership.create({
        data: {
          tenantId: testTenant.id,
          userId: testUser.id,
          roleId: role.id,
          status: 'active',
        },
      });

      await expect(
        rbacService.deleteRole(role.id, testTenant.id)
      ).rejects.toThrow('Cannot delete role that is assigned');
    });

    it('should reject deletion of system roles', async () => {
      await rbacService.createDefaultRoles(testTenant.id);

      const adminRole = await prisma.role.findFirst({
        where: { tenantId: testTenant.id, name: 'Admin' },
      });

      await expect(
        rbacService.deleteRole(adminRole!.id, testTenant.id)
      ).rejects.toThrow('Cannot delete system roles');
    });
  });

  describe('Default Roles', () => {
    it('should create Admin and Member system roles', async () => {
      await rbacService.createDefaultRoles(testTenant.id);

      const roles = await prisma.role.findMany({
        where: { tenantId: testTenant.id, isSystem: true },
      });

      expect(roles).toHaveLength(2);
      expect(roles.map((r) => r.name).sort()).toEqual(['Admin', 'Member']);
    });

    it('should assign all permissions to Admin role', async () => {
      await rbacService.createDefaultRoles(testTenant.id);

      const adminRole = await prisma.role.findFirst({
        where: { tenantId: testTenant.id, name: 'Admin' },
        include: { rolePermissions: true },
      });

      const allPermissions = await prisma.permission.count();

      expect(adminRole?.rolePermissions.length).toBe(allPermissions);
    });
  });
});

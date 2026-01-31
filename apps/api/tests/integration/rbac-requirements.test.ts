/**
 * RBAC Functional Requirements Validation
 * 
 * T127: Validates FR-RBAC-001 through FR-RBAC-007
 * 
 * These tests verify that the RBAC implementation meets all functional requirements
 * as defined in the specification document.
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

async function cleanupTestData() {
  await prisma.auditLog.deleteMany({});
  await prisma.rolePermission.deleteMany({});
  await prisma.membership.deleteMany({});
  await prisma.role.deleteMany({});
  await prisma.tenantModule.deleteMany({});
  await prisma.subscription.deleteMany({});
  await prisma.tenant.deleteMany({});
  await prisma.user.deleteMany({});
}

describe('FR-RBAC Functional Requirements Validation', () => {
  let testTenant: any;
  let testUser: any;

  beforeAll(async () => {
    await cleanupTestData();
    testTenant = await createTestTenant('fr-rbac-test');
    testUser = await createTestUser('fr-rbac@example.com');
    await rbacService.seedPermissions();
  });

  afterAll(async () => {
    await cleanupTestData();
  });

  beforeEach(async () => {
    await prisma.rolePermission.deleteMany({});
    await prisma.membership.deleteMany({});
    await prisma.role.deleteMany({ where: { tenantId: testTenant.id } });
  });

  /**
   * FR-RBAC-001: System shall support role creation
   * 
   * The system shall allow administrators to create custom roles with:
   * - Tenant-scoped isolation
   * - Unique name per tenant
   * - Optional description
   */
  describe('FR-RBAC-001: Role Creation', () => {
    it('should create roles that are tenant-scoped', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Custom Role',
      });

      expect(role.tenantId).toBe(testTenant.id);
    });

    it('should enforce unique role names per tenant', async () => {
      await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Unique Role',
      });

      await expect(
        rbacService.createRole({
          tenantId: testTenant.id,
          name: 'Unique Role',
        })
      ).rejects.toThrow();
    });

    it('should support optional description', async () => {
      const roleWithDesc = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Described Role',
        description: 'This role has a description',
      });

      const roleWithoutDesc = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Undescribed Role',
      });

      expect(roleWithDesc.description).toBe('This role has a description');
      expect(roleWithoutDesc.description).toBeNull();
    });
  });

  /**
   * FR-RBAC-002: System shall support permission assignment
   * 
   * The system shall allow assigning permissions to roles with:
   * - Multiple permissions per role
   * - Scope specification (all, own, team)
   * - Replace semantics on update
   */
  describe('FR-RBAC-002: Permission Assignment', () => {
    it('should assign multiple permissions to a role', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Multi-Permission Role',
      });

      const permissions = await prisma.permission.findMany({ take: 5 });

      const updatedRole = await rbacService.assignPermissions({
        roleId: role.id,
        tenantId: testTenant.id,
        permissions: permissions.map((p) => ({
          permissionId: p.id,
          scope: 'all' as const,
        })),
      });

      expect(updatedRole.rolePermissions).toHaveLength(5);
    });

    it('should support different scopes per permission', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Scoped Role',
      });

      const permissions = await prisma.permission.findMany({ take: 2 });

      const updatedRole = await rbacService.assignPermissions({
        roleId: role.id,
        tenantId: testTenant.id,
        permissions: [
          { permissionId: permissions[0].id, scope: 'all' },
          { permissionId: permissions[1].id, scope: 'own' },
        ],
      });

      expect(updatedRole.rolePermissions.map((rp) => rp.scope).sort()).toEqual(
        ['all', 'own'].sort()
      );
    });

    it('should replace existing permissions on reassignment', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Replace Role',
      });

      const permissions = await prisma.permission.findMany();
      const firstSet = permissions.slice(0, 2);
      const secondSet = permissions.slice(2, 4);

      await rbacService.assignPermissions({
        roleId: role.id,
        tenantId: testTenant.id,
        permissions: firstSet.map((p) => ({
          permissionId: p.id,
          scope: 'all' as const,
        })),
      });

      const updatedRole = await rbacService.assignPermissions({
        roleId: role.id,
        tenantId: testTenant.id,
        permissions: secondSet.map((p) => ({
          permissionId: p.id,
          scope: 'all' as const,
        })),
      });

      // Should only have the second set
      const permIds = updatedRole.rolePermissions.map((rp) => rp.permissionId);
      expect(permIds).toHaveLength(2);
      expect(permIds).toContain(secondSet[0].id);
      expect(permIds).toContain(secondSet[1].id);
      expect(permIds).not.toContain(firstSet[0].id);
    });
  });

  /**
   * FR-RBAC-003: System shall enforce permission checks
   * 
   * The system shall check user permissions on protected operations.
   * Tests verify that getUserPermissions correctly loads permissions.
   */
  describe('FR-RBAC-003: Permission Enforcement', () => {
    it('should load user permissions through membership role', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Enforced Role',
      });

      const permissions = await prisma.permission.findMany({ take: 2 });
      await rbacService.assignPermissions({
        roleId: role.id,
        tenantId: testTenant.id,
        permissions: permissions.map((p) => ({
          permissionId: p.id,
          scope: 'all' as const,
        })),
      });

      await prisma.membership.create({
        data: {
          tenantId: testTenant.id,
          userId: testUser.id,
          roleId: role.id,
          status: 'active',
        },
      });

      const userPerms = await rbacService.getUserPermissions(
        testUser.id,
        testTenant.id
      );

      expect(userPerms).toHaveLength(2);
      expect(userPerms.every((p) => p.scope === 'all')).toBe(true);
    });

    it('should return empty permissions for inactive membership', async () => {
      const role = await rbacService.createRole({
        tenantId: testTenant.id,
        name: 'Inactive Role',
      });

      await prisma.membership.create({
        data: {
          tenantId: testTenant.id,
          userId: testUser.id,
          roleId: role.id,
          status: 'suspended',
        },
      });

      const userPerms = await rbacService.getUserPermissions(
        testUser.id,
        testTenant.id
      );

      expect(userPerms).toHaveLength(0);
    });
  });

  /**
   * FR-RBAC-004: System shall protect system roles
   * 
   * System roles (Admin, Member) should not be deletable or modifiable.
   */
  describe('FR-RBAC-004: System Role Protection', () => {
    it('should create Admin and Member as system roles', async () => {
      await rbacService.createDefaultRoles(testTenant.id);

      const roles = await prisma.role.findMany({
        where: { tenantId: testTenant.id, isSystem: true },
      });

      expect(roles.map((r) => r.name).sort()).toEqual(['Admin', 'Member']);
      expect(roles.every((r) => r.isSystem)).toBe(true);
    });

    it('should prevent deletion of system roles', async () => {
      await rbacService.createDefaultRoles(testTenant.id);

      const adminRole = await prisma.role.findFirst({
        where: { tenantId: testTenant.id, name: 'Admin' },
      });

      await expect(
        rbacService.deleteRole(adminRole!.id, testTenant.id)
      ).rejects.toThrow('Cannot delete system roles');
    });

    it('should prevent permission modification on system roles', async () => {
      await rbacService.createDefaultRoles(testTenant.id);

      const adminRole = await prisma.role.findFirst({
        where: { tenantId: testTenant.id, name: 'Admin' },
      });

      await expect(
        rbacService.assignPermissions({
          roleId: adminRole!.id,
          tenantId: testTenant.id,
          permissions: [],
        })
      ).rejects.toThrow('Cannot modify permissions on system roles');
    });
  });

  /**
   * FR-RBAC-005: System shall prevent role deletion when in use
   */
  describe('FR-RBAC-005: Role Deletion with Assignments', () => {
    it('should prevent deletion of roles assigned to members', async () => {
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
  });

  /**
   * FR-RBAC-006: System shall list all available permissions
   */
  describe('FR-RBAC-006: Permission Catalog', () => {
    it('should return all platform permissions', async () => {
      const permissions = await rbacService.listPermissions();

      expect(permissions.length).toBeGreaterThan(0);
      expect(permissions.every((p) => p.key && p.module)).toBe(true);
    });

    it('should return static permission definitions', () => {
      const definitions = rbacService.getPermissionDefinitions();

      expect(definitions.length).toBeGreaterThan(0);
      expect(definitions.every((d) => d.key && d.description && d.module)).toBe(
        true
      );
    });
  });

  /**
   * FR-RBAC-007: Admin role shall have all permissions
   */
  describe('FR-RBAC-007: Admin Full Permissions', () => {
    it('should grant all permissions to Admin role', async () => {
      await rbacService.createDefaultRoles(testTenant.id);

      const adminRole = await prisma.role.findFirst({
        where: { tenantId: testTenant.id, name: 'Admin' },
        include: { rolePermissions: true },
      });

      const allPermissions = await prisma.permission.count();

      expect(adminRole?.rolePermissions.length).toBe(allPermissions);
    });

    it('should grant Admin permissions with all scope', async () => {
      await rbacService.createDefaultRoles(testTenant.id);

      const adminRole = await prisma.role.findFirst({
        where: { tenantId: testTenant.id, name: 'Admin' },
        include: { rolePermissions: true },
      });

      expect(adminRole?.rolePermissions.every((rp) => rp.scope === 'all')).toBe(
        true
      );
    });
  });
});

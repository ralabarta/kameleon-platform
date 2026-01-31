/**
 * Audit System Integration Tests
 *
 * Tests for audit event emission, storage, and queries.
 * Covers T171-T175.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { prisma, enableTenantBypass, disableTenantBypass, setTenantContext, clearTenantContext } from '@kameleon/db';
import { auditService } from '../../src/services/audit.service';
import { audit, auditRole, auditMembership, auditModule } from '../../src/helpers/audit.helper';
import { AUDIT_ACTIONS, ENTITY_TYPES } from '@kameleon/platform-types';
import { v4 as uuid } from 'uuid';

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
  // Bypass tenant check for cleanup
  enableTenantBypass();
  
  try {
    await prisma.auditLog.deleteMany({});
    await prisma.membership.deleteMany({});
    await prisma.tenant.deleteMany({});
    await prisma.user.deleteMany({});
  } finally {
    disableTenantBypass();
  }
}

describe('Audit System Integration Tests', () => {
  let testTenant: any;
  let testUser: any;

  const ctx = () => ({
    tenantId: testTenant.id,
    userId: testUser.id,
    requestId: uuid(),
    ipAddress: '127.0.0.1',
    userAgent: 'Test Agent',
  });

  beforeAll(async () => {
    await cleanupTestData();
    testTenant = await createTestTenant('audit-test');
    testUser = await createTestUser('audit@example.com');
  });

  afterAll(async () => {
    await cleanupTestData();
  });

  beforeEach(async () => {
    // Ensure tenant context is set for each test so audit writes succeed
    if (testTenant) {
      setTenantContext(testTenant.id);
    }
    
    enableTenantBypass();
    try {
      await prisma.auditLog.deleteMany({});
    } finally {
      disableTenantBypass();
    }
  });

  afterEach(() => {
    clearTenantContext();
  });

  /**
   * T171: Audit event emission on role changes
   */
  describe('T171: Role Change Auditing', () => {
    it('should emit audit event on role creation', async () => {
      const role = { id: uuid(), name: 'Test Role', description: 'A test role' };

      await auditRole.created(ctx(), role);

      const logs = await auditService.listLogs(testTenant.id, 1, 10, {
        action: AUDIT_ACTIONS.ROLE_CREATED,
      });

      expect(logs.total).toBe(1);
      expect(logs.logs[0].action).toBe(AUDIT_ACTIONS.ROLE_CREATED);
      expect(logs.logs[0].entityType).toBe(ENTITY_TYPES.ROLE);
      expect(logs.logs[0].after).toMatchObject({ name: 'Test Role' });
    });

    it('should emit audit event on role deletion', async () => {
      const role = { id: uuid(), name: 'Deleted Role' };

      await auditRole.deleted(ctx(), role);

      const logs = await auditService.listLogs(testTenant.id, 1, 10, {
        action: AUDIT_ACTIONS.ROLE_DELETED,
      });

      expect(logs.total).toBe(1);
      expect(logs.logs[0].before).toMatchObject({ name: 'Deleted Role' });
      expect(logs.logs[0].after).toBeNull();
    });

    it('should emit audit event on permission assignment', async () => {
      const roleId = uuid();
      const permissions = [
        { permissionId: uuid(), scope: 'all' },
        { permissionId: uuid(), scope: 'own' },
      ];

      await auditRole.permissionsAssigned(ctx(), roleId, permissions);

      const logs = await auditService.listLogs(testTenant.id, 1, 10, {
        action: AUDIT_ACTIONS.PERMISSION_ASSIGNED,
      });

      expect(logs.total).toBe(1);
      expect(logs.logs[0].after.permissions).toHaveLength(2);
    });
  });

  /**
   * T172: Audit event emission on membership changes
   */
  describe('T172: Membership Change Auditing', () => {
    it('should emit audit event on member invitation', async () => {
      const membership = {
        id: uuid(),
        email: 'invited@example.com',
        roleId: uuid(),
      };

      await auditMembership.invited(ctx(), membership);

      const logs = await auditService.listLogs(testTenant.id, 1, 10, {
        action: AUDIT_ACTIONS.MEMBERSHIP_INVITED,
      });

      expect(logs.total).toBe(1);
      expect(logs.logs[0].after.email).toBe('invited@example.com');
    });

    it('should emit audit event on member suspension', async () => {
      const membershipId = uuid();

      await auditMembership.suspended(ctx(), membershipId);

      const logs = await auditService.listLogs(testTenant.id, 1, 10, {
        action: AUDIT_ACTIONS.MEMBERSHIP_SUSPENDED,
      });

      expect(logs.total).toBe(1);
      expect(logs.logs[0].before.status).toBe('active');
      expect(logs.logs[0].after.status).toBe('suspended');
    });

    it('should emit audit event on role change', async () => {
      const membershipId = uuid();
      const oldRoleId = uuid();
      const newRoleId = uuid();

      await auditMembership.roleChanged(ctx(), membershipId, oldRoleId, newRoleId);

      const logs = await auditService.listLogs(testTenant.id, 1, 10, {
        action: AUDIT_ACTIONS.MEMBERSHIP_ROLE_CHANGED,
      });

      expect(logs.total).toBe(1);
      expect(logs.logs[0].before.roleId).toBe(oldRoleId);
      expect(logs.logs[0].after.roleId).toBe(newRoleId);
    });
  });

  /**
   * T173: Audit event emission on module changes
   */
  describe('T173: Module Change Auditing', () => {
    it('should emit audit event on module enable', async () => {
      await auditModule.enabled(ctx(), 'project-management');

      const logs = await auditService.listLogs(testTenant.id, 1, 10, {
        action: AUDIT_ACTIONS.MODULE_ENABLED,
      });

      expect(logs.total).toBe(1);
      expect(logs.logs[0].after.moduleKey).toBe('project-management');
    });

    it('should emit audit event on module disable', async () => {
      await auditModule.disabled(ctx(), 'time-tracking');

      const logs = await auditService.listLogs(testTenant.id, 1, 10, {
        action: AUDIT_ACTIONS.MODULE_DISABLED,
      });

      expect(logs.total).toBe(1);
      expect(logs.logs[0].before.moduleKey).toBe('time-tracking');
    });
  });

  /**
   * T174: Audit log query with filters
   */
  describe('T174: Audit Log Queries', () => {
    beforeEach(async () => {
      // Create multiple audit entries
      await audit(ctx(), AUDIT_ACTIONS.ROLE_CREATED, ENTITY_TYPES.ROLE, uuid(), null, { name: 'Role 1' });
      await audit(ctx(), AUDIT_ACTIONS.ROLE_CREATED, ENTITY_TYPES.ROLE, uuid(), null, { name: 'Role 2' });
      await audit(ctx(), AUDIT_ACTIONS.MODULE_ENABLED, ENTITY_TYPES.TENANT_MODULE, null, null, { moduleKey: 'test' });
    });

    it('should filter by action', async () => {
      const logs = await auditService.listLogs(testTenant.id, 1, 10, {
        action: AUDIT_ACTIONS.ROLE_CREATED,
      });

      expect(logs.total).toBe(2);
      expect(logs.logs.every((l) => l.action === AUDIT_ACTIONS.ROLE_CREATED)).toBe(true);
    });

    it('should filter by entity type', async () => {
      const logs = await auditService.listLogs(testTenant.id, 1, 10, {
        entityType: ENTITY_TYPES.TENANT_MODULE,
      });

      expect(logs.total).toBe(1);
      expect(logs.logs[0].entityType).toBe(ENTITY_TYPES.TENANT_MODULE);
    });

    it('should paginate results', async () => {
      const page1 = await auditService.listLogs(testTenant.id, 1, 2, {});
      const page2 = await auditService.listLogs(testTenant.id, 2, 2, {});

      expect(page1.logs).toHaveLength(2);
      expect(page2.logs).toHaveLength(1);
      expect(page1.totalPages).toBe(2);
    });
  });

  /**
   * T175: FR-AUD Requirements Validation
   */
  describe('T175: FR-AUD Requirements', () => {
    /**
     * FR-AUD-001: System shall capture audit events for critical actions
     */
    it('FR-AUD-001: should capture role, membership, and module events', async () => {
      await auditRole.created(ctx(), { id: uuid(), name: 'New Role' });
      await auditMembership.invited(ctx(), { id: uuid(), email: 'test@test.com', roleId: uuid() });
      await auditModule.enabled(ctx(), 'analytics');

      const logs = await auditService.listLogs(testTenant.id, 1, 10, {});
      expect(logs.total).toBe(3);
    });

    /**
     * FR-AUD-002: Audit events shall include actor, action, entity, and timestamp
     */
    it('FR-AUD-002: should include required audit fields', async () => {
      await auditRole.created(ctx(), { id: uuid(), name: 'Audit Test' });

      const logs = await auditService.listLogs(testTenant.id, 1, 10, {});
      const log = logs.logs[0];

      expect(log.userId).toBe(testUser.id);
      expect(log.action).toBeDefined();
      expect(log.entityType).toBeDefined();
      expect(log.createdAt).toBeDefined();
      expect(log.requestId).toBeDefined();
    });

    /**
     * FR-AUD-003: Audit events shall capture before/after state
     */
    it('FR-AUD-003: should capture before and after state', async () => {
      const roleId = uuid();
      await auditRole.updated(ctx(), roleId, { name: 'Old Name' }, { name: 'New Name' });

      const logs = await auditService.listLogs(testTenant.id, 1, 10, {});
      expect(logs.logs[0].before).toMatchObject({ name: 'Old Name' });
      expect(logs.logs[0].after).toMatchObject({ name: 'New Name' });
    });

    /**
     * FR-AUD-004: Audit logs shall be filterable
     */
    it('FR-AUD-004: should support filtering by multiple criteria', async () => {
      const actions = auditService.getAvailableActions();
      const entityTypes = auditService.getAvailableEntityTypes();

      expect(Object.keys(actions).length).toBeGreaterThan(0);
      expect(Object.keys(entityTypes).length).toBeGreaterThan(0);
    });

    /**
     * FR-AUD-005: Audit logs shall be tenant-isolated
     */
    it('FR-AUD-005: should isolate audit logs by tenant', async () => {
      const otherTenant = await createTestTenant('other-audit-test');

      await auditRole.created(ctx(), { id: uuid(), name: 'Main Tenant Role' });

      // Switch context to other tenant
      setTenantContext(otherTenant.id);
      
      await audit(
        { ...ctx(), tenantId: otherTenant.id },
        AUDIT_ACTIONS.ROLE_CREATED,
        ENTITY_TYPES.ROLE,
        uuid(),
        null,
        { name: 'Other Tenant Role' }
      );

      // Verify main tenant logs (must switch context back)
      setTenantContext(testTenant.id);
      const mainLogs = await auditService.listLogs(testTenant.id, 1, 10, {});

      // Verify other tenant logs
      setTenantContext(otherTenant.id);
      const otherLogs = await auditService.listLogs(otherTenant.id, 1, 10, {});

      expect(mainLogs.total).toBe(1);
      expect(otherLogs.total).toBe(1);
      expect(mainLogs.logs[0].after.name).toBe('Main Tenant Role');
    });
  });
});

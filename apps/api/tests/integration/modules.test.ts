/**
 * Module Integration Tests
 *
 * Tests for module enablement, disablement, and plan gating.
 * Covers T145-T150.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { prisma } from '@kameleon/db';
import { moduleService } from '../../src/services/module.service';
import { subscriptionService } from '../../src/services/subscription.service';
import { PLATFORM_MODULES, PLATFORM_PLANS } from '@kameleon/platform-types';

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

async function cleanupTestData() {
  await prisma.tenantModule.deleteMany({});
  await prisma.subscription.deleteMany({});
  await prisma.tenant.deleteMany({});
}

describe('Module System Integration Tests', () => {
  let testTenant: any;

  beforeAll(async () => {
    await cleanupTestData();
    testTenant = await createTestTenant('module-test');
  });

  afterAll(async () => {
    await cleanupTestData();
  });

  beforeEach(async () => {
    // Clean modules and reset subscription before each test
    await prisma.tenantModule.deleteMany({});
    await prisma.subscription.deleteMany({});
  });

  /**
   * T145: Module Enablement
   */
  describe('T145: Module Enablement', () => {
    it('should enable a module when included in plan', async () => {
      const plan = PLATFORM_PLANS.find((p) => p.key === 'professional')!;

      await moduleService.enableModule(
        testTenant.id,
        'project-management',
        plan.allowedModules
      );

      const isEnabled = await moduleService.isModuleEnabled(
        testTenant.id,
        'project-management'
      );

      expect(isEnabled).toBe(true);
    });

    it('should list enabled modules after enablement', async () => {
      const plan = PLATFORM_PLANS.find((p) => p.key === 'professional')!;

      await moduleService.enableModule(
        testTenant.id,
        'time-tracking',
        plan.allowedModules
      );

      const enabledModules = await moduleService.listEnabledModules(testTenant.id);

      // Should include core + time-tracking
      expect(enabledModules.some((m) => m.key === 'time-tracking')).toBe(true);
      expect(enabledModules.some((m) => m.key === 'core')).toBe(true);
    });

    it('should reject enabling a module already enabled', async () => {
      const plan = PLATFORM_PLANS.find((p) => p.key === 'enterprise')!;

      await moduleService.enableModule(
        testTenant.id,
        'invoicing',
        plan.allowedModules
      );

      await expect(
        moduleService.enableModule(testTenant.id, 'invoicing', plan.allowedModules)
      ).rejects.toThrow('already enabled');
    });
  });

  /**
   * T146: Module Disablement
   */
  describe('T146: Module Disablement', () => {
    it('should disable an enabled module', async () => {
      const plan = PLATFORM_PLANS.find((p) => p.key === 'enterprise')!;

      await moduleService.enableModule(
        testTenant.id,
        'documents',
        plan.allowedModules
      );

      await moduleService.disableModule(testTenant.id, 'documents');

      const isEnabled = await moduleService.isModuleEnabled(
        testTenant.id,
        'documents'
      );

      expect(isEnabled).toBe(false);
    });

    it('should reject disabling a module not enabled', async () => {
      await expect(
        moduleService.disableModule(testTenant.id, 'analytics')
      ).rejects.toThrow('not enabled');
    });

    it('should reject disabling core modules', async () => {
      await expect(
        moduleService.disableModule(testTenant.id, 'core')
      ).rejects.toThrow('cannot be disabled');
    });
  });

  /**
   * T147: Plan Gating
   */
  describe('T147: Plan Gating', () => {
    it('should reject enabling a module not in plan', async () => {
      // Starter plan has limited modules
      const starterPlan = PLATFORM_PLANS.find((p) => p.key === 'starter')!;

      // ai-features is only in enterprise
      await expect(
        moduleService.enableModule(
          testTenant.id,
          'ai-features',
          starterPlan.allowedModules
        )
      ).rejects.toThrow('not available in your current plan');
    });

    it('should list available modules with plan availability', async () => {
      const starterPlan = PLATFORM_PLANS.find((p) => p.key === 'starter')!;

      const availableModules = await moduleService.listAvailableModules(
        testTenant.id,
        starterPlan.allowedModules
      );

      // Find AI features module
      const aiModule = availableModules.find((m) => m.key === 'ai-features');
      expect(aiModule?.isAvailableInPlan).toBe(false);

      // Project Management should be available
      const pmModule = availableModules.find((m) => m.key === 'project-management');
      expect(pmModule?.isAvailableInPlan).toBe(true);
    });

    it('should allow core modules regardless of plan', async () => {
      const starterPlan = PLATFORM_PLANS.find((p) => p.key === 'starter')!;

      const isEnabled = await moduleService.isModuleEnabled(
        testTenant.id,
        'core'
      );

      // Core is always enabled
      expect(isEnabled).toBe(true);
    });
  });

  /**
   * T148: Plan Limit Enforcement
   */
  describe('T148: Plan Limit Enforcement', () => {
    it('should check user limit against subscription', async () => {
      await subscriptionService.updateSubscription(testTenant.id, 'starter');

      const result = await subscriptionService.checkUserLimit(testTenant.id);

      expect(result.limit).toBe(5); // Starter plan max
      expect(result.current).toBe(0);
      expect(result.allowed).toBe(true);
    });

    it('should enforce project limit', async () => {
      await subscriptionService.updateSubscription(testTenant.id, 'starter');

      const result = await subscriptionService.checkProjectLimit(testTenant.id);

      expect(result.limit).toBe(10); // Starter plan max
      expect(result.allowed).toBe(true);
    });

    it('should return subscription details with usage', async () => {
      await subscriptionService.updateSubscription(testTenant.id, 'professional');

      const subscription = await subscriptionService.getSubscription(testTenant.id);

      expect(subscription).not.toBeNull();
      expect(subscription?.planKey).toBe('professional');
      expect(subscription?.maxUsers).toBe(25);
      expect(subscription?.maxProjects).toBe(50);
      expect(subscription?.usage).toBeDefined();
    });
  });

  /**
   * T149: FR-MOD Requirements Validation
   */
  describe('T149: FR-MOD Requirements', () => {
    /**
     * FR-MOD-001: System shall maintain a module registry
     */
    it('FR-MOD-001: should have module registry with metadata', () => {
      expect(PLATFORM_MODULES.length).toBeGreaterThan(0);
      
      PLATFORM_MODULES.forEach((module) => {
        expect(module.key).toBeDefined();
        expect(module.name).toBeDefined();
        expect(module.description).toBeDefined();
        expect(module.status).toBeDefined();
        expect(typeof module.isCore).toBe('boolean');
      });
    });

    /**
     * FR-MOD-002: System shall support enable/disable of modules
     */
    it('FR-MOD-002: should enable and disable modules', async () => {
      const plan = PLATFORM_PLANS.find((p) => p.key === 'enterprise')!;

      // Enable
      await moduleService.enableModule(testTenant.id, 'crm', plan.allowedModules);
      let isEnabled = await moduleService.isModuleEnabled(testTenant.id, 'crm');
      expect(isEnabled).toBe(true);

      // Disable
      await moduleService.disableModule(testTenant.id, 'crm');
      isEnabled = await moduleService.isModuleEnabled(testTenant.id, 'crm');
      expect(isEnabled).toBe(false);
    });
  });

  /**
   * T150: FR-SUB Requirements Validation
   */
  describe('T150: FR-SUB Requirements', () => {
    /**
     * FR-SUB-001: System shall define subscription plans
     */
    it('FR-SUB-001: should have defined subscription plans', () => {
      expect(PLATFORM_PLANS.length).toBeGreaterThan(0);
      
      PLATFORM_PLANS.forEach((plan) => {
        expect(plan.key).toBeDefined();
        expect(plan.name).toBeDefined();
        expect(plan.maxUsers).toBeGreaterThan(0);
        expect(plan.maxProjects).toBeGreaterThan(0);
        expect(Array.isArray(plan.allowedModules)).toBe(true);
      });
    });

    /**
     * FR-SUB-002: System shall enforce plan limits
     */
    it('FR-SUB-002: should enforce plan user limits', async () => {
      await subscriptionService.updateSubscription(testTenant.id, 'starter');

      const result = await subscriptionService.checkUserLimit(testTenant.id);
      expect(result.limit).toBe(5);
    });

    /**
     * FR-SUB-003: System shall support plan upgrades
     */
    it('FR-SUB-003: should allow plan changes', async () => {
      // Start with starter
      await subscriptionService.updateSubscription(testTenant.id, 'starter');
      let sub = await subscriptionService.getSubscription(testTenant.id);
      expect(sub?.planKey).toBe('starter');

      // Upgrade to professional
      await subscriptionService.updateSubscription(testTenant.id, 'professional');
      sub = await subscriptionService.getSubscription(testTenant.id);
      expect(sub?.planKey).toBe('professional');
      expect(sub?.maxUsers).toBe(25);
    });
  });
});

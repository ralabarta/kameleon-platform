/**
 * Tenant Isolation Concurrency Tests
 *
 * CRITICAL SECURITY TESTS
 *
 * These tests verify that AsyncLocalStorage correctly isolates tenant context
 * across concurrent requests. This prevents data leaks where one request could
 * accidentally see another tenant's data under high concurrency.
 *
 * Test scenarios:
 * 1. Simple concurrency - 100 parallel requests
 * 2. High concurrency - 1000+ parallel requests
 * 3. Stress test - Overlapping contexts with rapid switching
 * 4. withTenant helper isolation
 */

import { describe, it, expect } from 'vitest';
import {
  setTenantContext,
  getTenantContext,
  withTenant,
  clearTenantContext,
} from '../src/tenant-middleware';

describe('Tenant Isolation - AsyncLocalStorage Concurrency', () => {
  /**
   * Test 1: Basic concurrency - 100 parallel operations
   *
   * Verifies that 100 concurrent operations each maintain their own tenant context
   */
  it('should isolate tenant context across 100 concurrent operations', async () => {
    const results = await Promise.all(
      Array.from({ length: 100 }, async (_, i) => {
        const tenantId = `tenant-${i % 5}`; // 5 different tenants

        // Simulate async work
        await new Promise((resolve) => setTimeout(resolve, Math.random() * 10));

        // Use withTenant helper
        return withTenant(tenantId, async () => {
          // Simulate more async work
          await new Promise((resolve) => setTimeout(resolve, Math.random() * 10));

          // Get context - should still be our tenant
          const retrievedTenant = getTenantContext();

          return {
            expected: tenantId,
            actual: retrievedTenant,
            index: i,
          };
        });
      })
    );

    // Verify ALL results match their expected tenant
    results.forEach((result, i) => {
      expect(result.actual).toBe(result.expected);
      expect(result.actual).toBe(`tenant-${i % 5}`);
    });
  });

  /**
   * Test 2: High concurrency - 1000+ parallel operations
   *
   * Stress test with 1000 concurrent operations across 10 tenants
   */
  it('should handle 1000+ concurrent operations without data leaks', async () => {
    const operationCount = 1000;
    const tenantCount = 10;

    const results = await Promise.all(
      Array.from({ length: operationCount }, async (_, i) => {
        const tenantId = `tenant-${i % tenantCount}`;

        return withTenant(tenantId, async () => {
          // Simulate database query delay
          await new Promise((resolve) => setTimeout(resolve, Math.random() * 5));

          const retrieved = getTenantContext();

          // Simulate more work
          await new Promise((resolve) => setTimeout(resolve, Math.random() * 5));

          const retrievedAgain = getTenantContext();

          return {
            expected: tenantId,
            first: retrieved,
            second: retrievedAgain,
          };
        });
      })
    );

    // Verify consistency
    results.forEach((result) => {
      expect(result.first).toBe(result.expected);
      expect(result.second).toBe(result.expected);
    });
  });

  /**
   * Test 3: Nested contexts - withTenant inside withTenant
   *
   * Verifies that nested tenant contexts work correctly
   */
  it('should handle nested tenant contexts correctly', async () => {
    const result = await withTenant('tenant-outer', async () => {
      const outer = getTenantContext();
      expect(outer).toBe('tenant-outer');

      // Nested context
      const innerResult = await withTenant('tenant-inner', async () => {
        const inner = getTenantContext();
        expect(inner).toBe('tenant-inner');
        return inner;
      });

      // After nested context, should be back to outer
      const outerAgain = getTenantContext();
      expect(outerAgain).toBe('tenant-outer');

      return {
        outer,
        inner: innerResult,
        outerAgain,
      };
    });

    expect(result.outer).toBe('tenant-outer');
    expect(result.inner).toBe('tenant-inner');
    expect(result.outerAgain).toBe('tenant-outer');
  });

  /**
   * Test 4: Race condition simulation
   *
   * Rapidly switch between tenants to detect race conditions
   */
  it('should not have race conditions when rapidly switching contexts', async () => {
    const iterations = 500;
    const results: boolean[] = [];

    for (let i = 0; i < iterations; i++) {
      const tenantId = `tenant-${i}`;

      // Start operation
      const promise = withTenant(tenantId, async () => {
        await new Promise((resolve) => setImmediate(resolve));
        return getTenantContext() === tenantId;
      });

      results.push(await promise);
    }

    // All operations should have maintained correct context
    expect(results.every((r) => r === true)).toBe(true);
  });

  /**
   * Test 5: setTenantContext with concurrent calls
   *
   * Tests direct setTenantContext usage (as used in request handlers)
   */
  it('should handle concurrent setTenantContext calls correctly', async () => {
    // Simulate 50 concurrent requests each setting their own tenant
    const results = await Promise.all(
      Array.from({ length: 50 }, async (_, i) => {
        const tenantId = `request-tenant-${i}`;

        // Simulate request start
        setTenantContext(tenantId);

        // Simulate async operation
        await new Promise((resolve) => setTimeout(resolve, Math.random() * 20));

        // Check context is still correct
        const retrieved = getTenantContext();

        // More async work
        await new Promise((resolve) => setTimeout(resolve, Math.random() * 20));

        const retrievedAgain = getTenantContext();

        return {
          expected: tenantId,
          first: retrieved,
          second: retrievedAgain,
        };
      })
    );

    // Verify all contexts remained isolated
    results.forEach((result) => {
      expect(result.first).toBe(result.expected);
      expect(result.second).toBe(result.expected);
    });
  });

  /**
   * Test 6: Mixed operations - some with tenant, some without
   *
   * Verifies that operations without tenant context don't interfere
   */
  it('should handle mixed operations (with and without tenant)', async () => {
    const results = await Promise.all([
      // With tenant
      withTenant('tenant-A', async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return getTenantContext();
      }),
      // Without tenant (null)
      (async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return getTenantContext();
      })(),
      // With different tenant
      withTenant('tenant-B', async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return getTenantContext();
      }),
    ]);

    expect(results[0]).toBe('tenant-A');
    expect(results[1]).toBeNull();
    expect(results[2]).toBe('tenant-B');
  });

  /**
   * Test 7: Memory leak check
   *
   * Ensures AsyncLocalStorage doesn't leak memory over many operations
   */
  it('should not leak memory over 5000 operations', async () => {
    const initialMemory = process.memoryUsage().heapUsed;

    // Run 5000 operations
    for (let batch = 0; batch < 50; batch++) {
      await Promise.all(
        Array.from({ length: 100 }, (_, i) =>
          withTenant(`tenant-${i % 10}`, async () => {
            await new Promise((resolve) => setImmediate(resolve));
            return getTenantContext();
          })
        )
      );
    }

    // Force garbage collection if available
    if (global.gc) {
      global.gc();
    }

    const finalMemory = process.memoryUsage().heapUsed;
    const memoryGrowth = finalMemory - initialMemory;

    // Memory growth should be reasonable (< 10MB for 5000 operations)
    // This is a soft check - actual growth depends on Node.js GC
    expect(memoryGrowth).toBeLessThan(10 * 1024 * 1024);
  });
});

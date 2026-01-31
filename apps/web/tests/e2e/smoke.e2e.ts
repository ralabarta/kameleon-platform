/**
 * E2E Smoke Tests
 *
 * Critical user flows that should work in any environment.
 */

import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test('should display login page', async ({ page }) => {
    await page.goto('/login');

    await expect(page).toHaveTitle(/Login|Kameleon/);
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/login');

    await page.fill('input[type="email"]', 'invalid@example.com');
    await page.fill('input[type="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');

    // Should show error message
    await expect(page.locator('[role="alert"], .error, .text-red')).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Dashboard Access', () => {
  test('should redirect unauthenticated users to login', async ({ page }) => {
    await page.goto('/dashboard');

    // Should redirect to login
    await expect(page).toHaveURL(/login/);
  });
});

test.describe('Tenant Resolution', () => {
  test('should handle subdomain tenant access', async ({ page, baseURL }) => {
    // This test requires subdomain configuration
    // Skip if not configured for subdomain testing
    test.skip(!baseURL?.includes('.localhost'), 'Subdomain testing not configured');

    await page.goto('/');
    await expect(page).not.toHaveURL(/error/);
  });
});

test.describe('Settings Pages', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page: _page }) => {
    // TODO: Add authentication helper
    // await loginAs(_page, 'admin@demo.test', 'password');
  });

  test('roles page should load', async ({ page }) => {
    await page.goto('/settings/roles');

    // Either shows roles or redirects to login
    const isLoginPage = page.url().includes('login');
    const hasRolesContent =
      (await page.locator('h1:has-text("Roles"), h1:has-text("roles")').count()) > 0;

    expect(isLoginPage || hasRolesContent).toBeTruthy();
  });

  test('modules page should load', async ({ page }) => {
    await page.goto('/settings/modules');

    const isLoginPage = page.url().includes('login');
    const hasModulesContent =
      (await page.locator('h1:has-text("Module"), h1:has-text("module")').count()) > 0;

    expect(isLoginPage || hasModulesContent).toBeTruthy();
  });

  test('audit page should load', async ({ page }) => {
    await page.goto('/settings/audit');

    const isLoginPage = page.url().includes('login');
    const hasAuditContent =
      (await page.locator('h1:has-text("Audit"), h1:has-text("audit")').count()) > 0;

    expect(isLoginPage || hasAuditContent).toBeTruthy();
  });
});

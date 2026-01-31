/**
 * Signup E2E Tests
 *
 * Tests for tenant signup flow.
 */

import { test, expect } from '@playwright/test';

test.describe('Tenant Signup', () => {
  test('should display signup form', async ({ page }) => {
    await page.goto('/signup');

    await expect(page.getByRole('heading', { name: /create your organization/i })).toBeVisible();
    await expect(page.getByLabel(/organization slug/i)).toBeVisible();
    await expect(page.getByLabel(/organization name/i)).toBeVisible();
    await expect(page.getByLabel(/admin email/i)).toBeVisible();
    await expect(page.getByLabel(/admin name/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
  });

  test('should validate slug format', async ({ page }) => {
    await page.goto('/signup');

    const slugInput = page.getByLabel(/organization slug/i);
    await slugInput.fill('Invalid Slug!');

    // HTML5 validation should prevent submission
    await page.getByRole('button', { name: /create organization/i }).click();

    // Form should not submit due to pattern validation
    await expect(slugInput).toBeFocused();
  });

  // TODO: Add more tests after API integration
  // - Test successful signup
  // - Test duplicate slug error
  // - Test password validation
});

import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';
import { loginAsTestUser } from '../fixtures/auth';

test.describe('User Account Pages', () => {
  let basePage: BasePage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    await loginAsTestUser(page);
  });

  test('settings page shows API Keys tab', async ({ page }) => {
    await basePage.goto('/settings');
    await basePage.verifyHeading(/Settings/i);
    await expect(page.getByRole('button', { name: 'API Keys' })).toBeVisible();
  });

  test('settings page shows Webhooks tab', async ({ page }) => {
    await basePage.goto('/settings');
    await expect(page.getByRole('button', { name: 'Webhooks' })).toBeVisible();
  });

  test('onboarding page renders', async ({ page }) => {
    await basePage.goto('/onboarding');
    await expect(page.locator('body')).toBeVisible();
  });

  test('workspace onboarding renders', async ({ page }) => {
    await basePage.goto('/onboarding/workspaces');
    await basePage.verifyHeading(/Workspace/i);
  });

  test('admin page renders', async ({ page }) => {
    await basePage.goto('/admin');
    await basePage.verifyHeading(/Admin/i);
  });

  test('landing page shows hero and features', async ({ page }) => {
    await basePage.goto('/landing');
    await basePage.verifyHeading(/understand them/i);
  });
});

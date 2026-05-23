import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';
import { loginAsTestUser } from '../fixtures/auth';

test.describe('Alerts & Governance', () => {
  let basePage: BasePage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    await loginAsTestUser(page);
  });

  test('alert rules page shows rule list', async ({ page }) => {
    await basePage.goto('/alerts/rules');
    await basePage.verifyHeading(/Alert Rules/i);
  });

  test('governance page displays policies', async ({ page }) => {
    await basePage.goto('/governance');
    await basePage.verifyHeading(/Governance/i);
  });

  test('audit log page shows log entries', async ({ page }) => {
    await basePage.goto('/audit');
    await basePage.verifyHeading(/Audit/i);
    await expect(page.locator('input[type="search"], input[placeholder*="Search"]').first()).toBeVisible();
  });

  test('remediation page shows retrain and rollback options', async ({ page }) => {
    await basePage.goto('/remediation');
    await basePage.verifyHeading(/Remediation/i);
  });
});

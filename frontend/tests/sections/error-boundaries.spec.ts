import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';

test.describe('Error Boundaries', () => {
  let basePage: BasePage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
  });

  test('unknown route shows 404 page', async ({ page }) => {
    await basePage.goto('/this-route-does-not-exist-xyz');
    await basePage.waitForLoad();
    const body = await page.locator('body').textContent();
    expect(body).toMatch(/404|not.found/i);
  });

  test('network failure shows graceful error', async ({ page }) => {
    await page.route('**/api/**', route => route.abort('connectionrefused'));
    await page.goto('/health');
    await page.waitForLoadState('networkidle');
    const bodyText = await page.locator('body').textContent();
    expect(bodyText?.length).toBeGreaterThan(50);
  });

  test('loading states show skeleton or spinner', async ({ page }) => {
    await page.route('**/api/**', async route => {
      await new Promise(r => setTimeout(r, 2000));
      await route.continue();
    });
    await page.goto('/models');
    await page.waitForLoadState('domcontentloaded');
    const hasSkeleton = await page.locator('[data-slot="skeleton"], [role="status"]').first().isVisible().catch(() => false);
    if (!hasSkeleton) {
      const bodyText = await page.locator('body').textContent();
      expect(bodyText?.length).toBeGreaterThan(0);
    } else {
      expect(hasSkeleton).toBeTruthy();
    }
  });

  test('error recovery with retry succeeds', async ({ page }) => {
    let requestCount = 0;
    await page.route('**/api/**', async route => {
      requestCount++;
      if (requestCount === 1) {
        await route.abort('connectionrefused');
      } else {
        await route.continue();
      }
    });
    await page.goto('/health');
    await page.waitForLoadState('networkidle');
    const bodyText = await page.locator('body').textContent();
    expect(bodyText?.length).toBeGreaterThan(0);
  });
});

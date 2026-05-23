import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';

test.describe('Responsive Layout', () => {
  test('mobile viewport renders main routes without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const basePage = new BasePage(page);
    const routes = ['/', '/dashboard', '/models', '/health', '/settings'];
    for (const route of routes) {
      await basePage.goto(route);
      await basePage.waitForLoad();
      const overflowX = await page.evaluate(() => {
        return document.documentElement.scrollWidth <= document.documentElement.clientWidth;
      });
      expect(overflowX).toBeTruthy();
      await expect(page.locator('h1')).toBeVisible();
    }
  });

  test('tablet viewport layout adjusts correctly', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    const basePage = new BasePage(page);
    await basePage.goto('/dashboard');
    await basePage.waitForLoad();
    await expect(page.locator('h1')).toBeVisible();
  });

  test('mobile navigation hamburger menu works', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const basePage = new BasePage(page);
    await basePage.goto('/dashboard');
    const hamburger = page.locator('[data-testid="mobile-menu-button"], button:has(svg.lucide-menu)');
    if (await hamburger.isVisible()) {
      await hamburger.click();
      await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();
      await page.click('[data-testid="mobile-menu"] a:has-text("Models")');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/models/);
    }
  });

  test('touch interaction targets are large enough on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const basePage = new BasePage(page);
    await basePage.goto('/dashboard');
    const buttons = await page.locator('button, a').evaluateAll(elements => {
      return elements.map(el => {
        const rect = el.getBoundingClientRect();
        return { tag: el.tagName, text: el.textContent?.trim().slice(0, 20), width: rect.width, height: rect.height };
      }).filter(b => b.width > 0 && b.height > 0);
    });
    const smallTargets = buttons.filter(b => b.width < 44 && b.height < 44);
    expect(smallTargets.length).toBeLessThan(buttons.length * 0.3);
  });
});

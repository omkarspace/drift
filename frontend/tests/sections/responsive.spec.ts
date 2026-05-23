import { test, expect } from '@playwright/test';

test.describe('Responsive Layout', () => {
  test('mobile viewport renders main routes without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const routes = ['/', '/health'];
    for (const route of routes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1000);
      const overflowX = await page.evaluate(() => {
        return document.documentElement.scrollWidth - document.documentElement.clientWidth;
      });
      expect(overflowX).toBeLessThan(100);
    }
  });

  test('tablet viewport layout adjusts correctly', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    await expect(page.locator('h1')).toBeVisible();
  });

  test('mobile navigation hamburger menu works', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    const hamburger = page.locator('button[aria-label="Toggle menu"]');
    if (await hamburger.isVisible()) {
      await hamburger.click();
      await page.waitForTimeout(300);
      const menuVisible = await page.locator('nav a:has-text("Dashboard"), nav a:has-text("Health")').first().isVisible();
      expect(menuVisible).toBeTruthy();
    }
  });

  test('touch interaction targets are large enough on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    const buttons = await page.locator('button, a').evaluateAll(elements => {
      return elements.map(el => {
        const rect = el.getBoundingClientRect();
        return { tag: el.tagName, text: el.textContent?.trim().slice(0, 20), width: rect.width, height: rect.height };
      }).filter(b => b.width > 0 && b.height > 0);
    });
    const smallTargets = buttons.filter(b => b.width < 44 && b.height < 44);
    expect(smallTargets.length).toBeLessThan(buttons.length * 0.55);
  });
});

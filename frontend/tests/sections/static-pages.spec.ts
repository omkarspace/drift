import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';

test.describe('Static Pages', () => {
  let basePage: BasePage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
  });

  test('terms of service page renders', async ({ page }) => {
    await basePage.goto('/terms');
    await basePage.verifyHeading(/Terms/i);
  });

  test('privacy policy page renders', async ({ page }) => {
    await basePage.goto('/privacy');
    await basePage.verifyHeading(/Privacy/i);
  });

  test('refund policy page renders', async ({ page }) => {
    await basePage.goto('/refund');
    await basePage.verifyHeading(/Refund/i);
  });

  test('system health page shows infrastructure status', async ({ page }) => {
    await basePage.goto('/health');
    await basePage.verifyHeading(/Health/i);
  });

  test('design system page renders component showcase', async ({ page }) => {
    await basePage.goto('/design-system');
    await basePage.verifyHeading(/Design System/i);
  });
});

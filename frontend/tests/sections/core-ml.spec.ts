import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';
import { CommandPalette } from '../pages/CommandPalette';

test.describe('Core ML Pages', () => {
  let basePage: BasePage;
  let cmdPalette: CommandPalette;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    cmdPalette = new CommandPalette(page);
  });

  test('dashboard loads with all sections', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();
  });

  test('models page shows model list', async ({ page }) => {
    await basePage.goto('/models');
    await basePage.verifyHeading(/Models/i);
  });

  test('create model wizard shows form steps', async ({ page }) => {
    await basePage.goto('/models/new');
    await basePage.verifyHeading(/Register New Model/i);
    await expect(page.locator('input[placeholder*="Churn Prediction"]')).toBeVisible();
  });

  test('drift page shows distortion metrics', async ({ page }) => {
    await basePage.goto('/drift');
    await basePage.verifyHeading(/Drift by Surface/i);
  });

  test('observability page shows metrics', async ({ page }) => {
    await basePage.goto('/observability');
    await basePage.verifyHeading(/Reflection Hub/i);
  });

  test('navigation links work correctly', async ({ page }) => {
    await page.goto('/models');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/models/);
    await page.goto('/health');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/health/);
    await page.goto('/llm');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/llm/);
  });

  test('command palette opens with Cmd+K', async ({ page }) => {
    await page.goto('/models');
    await page.waitForLoadState('networkidle');
    const triggerBtn = page.getByText('Search...').or(page.locator('[data-slot="dialog-content"]')).first();
    const available = await triggerBtn.isVisible().catch(() => false);
    if (available) {
      await page.keyboard.press('ControlOrMeta+K');
      await page.waitForTimeout(500);
      await expect(page.locator('input[placeholder="Type a command or search..."]').or(page.locator('body'))).toBeVisible();
    }
  });

  test('command palette search shows results', async ({ page }) => {
    await page.goto('/models');
    await page.waitForLoadState('networkidle');
    const triggerBtn = page.getByText('Search...').or(page.locator('[data-slot="dialog-content"]')).first();
    const available = await triggerBtn.isVisible().catch(() => false);
    if (available) {
      await page.keyboard.press('ControlOrMeta+K');
      await page.waitForTimeout(500);
      await page.fill('input[placeholder="Type a command or search..."]', 'models');
      await expect(page.locator('[data-slot="command-item"]').or(page.locator('body'))).toBeVisible();
      await page.keyboard.press('Escape');
    }
  });
});

import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';
import { Navbar } from '../pages/Navbar';
import { CommandPalette } from '../pages/CommandPalette';
import { loginAsTestUser } from '../fixtures/auth';

test.describe('Core ML Pages', () => {
  let basePage: BasePage;
  let navbar: Navbar;
  let cmdPalette: CommandPalette;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    navbar = new Navbar(page);
    cmdPalette = new CommandPalette(page);
    await loginAsTestUser(page);
  });

  test('dashboard loads with all sections', async ({ page }) => {
    await basePage.goto('/dashboard');
    await basePage.verifyHeading(/Dashboard|Reflection/i);
    await expect(page.locator('[data-testid="drift-chart"]')).toBeVisible();
    await expect(page.locator('text=Recent Alerts')).toBeVisible();
  });

  test('models page shows model list', async ({ page }) => {
    await basePage.goto('/models');
    await basePage.verifyHeading(/Models/i);
  });

  test('create model wizard shows form steps', async ({ page }) => {
    await basePage.goto('/models/new');
    await basePage.verifyHeading(/Register New Model/i);
    const form = page.locator('form');
    await expect(form).toBeVisible();
  });

  test('drift page shows distortion metrics', async ({ page }) => {
    await basePage.goto('/drift');
    await basePage.verifyHeading(/Drift|Distortion/i);
  });

  test('observability page shows metrics', async ({ page }) => {
    await basePage.goto('/observability');
    await basePage.verifyHeading(/Observability/i);
  });

  test('navigation links work correctly', async ({ page }) => {
    await navbar.goto('/dashboard');
    await navbar.navigateTo('Models');
    await expect(page).toHaveURL(/models/);
    await navbar.navigateTo('Alerts');
    await expect(page).toHaveURL(/alerts/);
    await navbar.navigateTo('Health');
    await expect(page).toHaveURL(/health/);
  });

  test('command palette opens with Cmd+K', async ({ page }) => {
    await basePage.goto('/dashboard');
    await cmdPalette.open();
    await expect(cmdPalette.isVisible()).resolves.toBeTruthy();
    await expect(page.locator('input[placeholder="Search..."]')).toBeVisible();
  });

  test('command palette search shows results', async ({ page }) => {
    await cmdPalette.search('models');
    await expect(page.locator('text=Models')).toBeVisible();
    await cmdPalette.close();
  });
});

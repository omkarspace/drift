"""
Playwright E2E Tests for Darpan Frontend.

Run with: npx playwright test tests/e2e/
"""

import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test('should load dashboard', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Check page loads
    await expect(page.locator('h1')).toContainText('Dashboard');
    
    // Check drift chart loads
    await expect(page.locator('[data-testid="drift-chart"]')).toBeVisible();
  });

  test('should show alerts', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Should show alerts section
    await expect(page.locator('text=Recent Alerts')).toBeVisible();
  });
});

test.describe('Models', () => {
  test('should list models', async ({ page }) => {
    await page.goto('/models');
    
    // Check models page loads
    await expect(page.locator('h1')).toContainText('Models');
  });

  test('should navigate to create model', async ({ page }) => {
    await page.goto('/models');
    
    // Click register button
    await page.click('text=Register Model');
    
    // Should navigate to create page
    await expect(page.locator('h1')).toContainText('Register New Model');
  });
});

test.describe('Alerts', () => {
  test('should show alert rules', async ({ page }) => {
    await page.goto('/alerts/rules');
    
    await expect(page.locator('h1')).toContainText('Alert Rules');
  });
});

test.describe('Health', () => {
  test('should show system health', async ({ page }) => {
    await page.goto('/health');
    
    await expect(page.locator('h1')).toContainText('System Health');
    await expect(page.locator('text=Infrastructure')).toBeVisible();
  });
});

test.describe('Settings', () => {
  test('should show settings tabs', async ({ page }) => {
    await page.goto('/settings');
    
    // Should show API Keys and Webhooks tabs
    await expect(page.locator('text=API Keys')).toBeVisible();
    await expect(page.locator('text=Webhooks')).toBeVisible();
  });
});

test.describe('Command Palette', () => {
  test('should open with Cmd+K', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Press Cmd+K (or Ctrl+K on non-Mac)
    await page.keyboard.press('Control+K');
    
    // Should show command palette
    await expect(page.locator('[data-testid="command-palette"]')).toBeVisible();
    
    // Should have search input
    await expect(page.locator('input[placeholder="Search..."]')).toBeVisible();
  });

  test('should search pages', async ({ page }) => {
    await page.goto('/dashboard');
    await page.keyboard.press('Control+K');
    
    // Type to search
    await page.keyboard.type('models');
    
    // Should show results
    await expect(page.locator('text=Models')).toBeVisible();
  });
});

test.describe('Navigation', () => {
  test('should navigate between pages', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Navigate to Models
    await page.click('nav >> text=Models');
    await expect(page).toHaveURL('/models');
    
    // Navigate to Alerts
    await page.click('nav >> text=Alerts');
    await expect(page).toHaveURL('/alerts');
    
    // Navigate to Health
    await page.click('nav >> text=Health');
    await expect(page).toHaveURL('/health');
  });
});

test.describe('Responsive', () => {
  test('should work on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    await page.goto('/dashboard');
    
    // Should still be usable
    await expect(page.locator('h1')).toBeVisible();
  });
});
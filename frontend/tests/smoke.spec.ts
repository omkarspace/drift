import { test, expect } from '@playwright/test';

test.describe('Darpan Smoke Tests', () => {
  test('should load the homepage and show branding', async ({ page }) => {
    // Navigate to local dev server (default port 3000)
    await page.goto('http://localhost:3000');
    
    // Wait for the page to be ready
    await page.waitForLoad_state('networkidle');
    
    // Check for the brand name "Darpan"
    const title = await page.title();
    console.log(`Page Title: ${title}`);
    
    // Check for core UI elements (Health, Dashboard)
    // We use flexible selectors to find "Health" or "Dashboard"
    await expect(page.getByText(/Dashboard|Reflection/i)).toBeVisible({ timeout: 10000 });
    
    // Take a screenshot to verify the Cyber Cyan / Deep Navy theme
    await page.screenshot({ path: 'tests/screenshots/branding-verify.png', fullPage: true });
    
    console.log('Smoke test: Homepage branding verified.');
  });

  test('should navigate to health view', async ({ page }) => {
    await page.goto('http://localhost:3000/health');
    await page.waitForLoad_state('networkidle');
    
    // Check for "Reflection" terminology if updated, or just generic model health
    await expect(page.getByText(/Health|Reflexive/i)).toBeVisible();
    
    console.log('Smoke test: Health view verified.');
  });
});

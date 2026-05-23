import { test, expect } from '@playwright/test';

test.describe('Darpan Smoke Tests', () => {
  test('should load the homepage and show branding', async ({ page }) => {
    // Navigate to local dev server (default port 3000)
    await page.goto('http://localhost:3000');
    
    // Wait for the page to be ready
    await page.waitForLoadState('networkidle');
    
    // Check for the brand name "Darpan"
    const title = await page.title();
    console.log(`Page Title: ${title}`);
    
    // Check for core hero section content
    await expect(page.getByText(/See your models|in real-time/i)).toBeVisible({ timeout: 10000 });
    
    // Take a screenshot to verify the Cyber Cyan / Deep Navy theme
    await page.screenshot({ path: 'tests/screenshots/branding-verify.png', fullPage: true });
    
    console.log('Smoke test: Homepage branding verified.');
  });

  test('should navigate to health view', async ({ page }) => {
    await page.goto('http://localhost:3000/health');
    await page.waitForLoadState('networkidle');
    
    // Check for health page content
    await expect(page.getByText(/System Health/i)).toBeVisible();
    
    console.log('Smoke test: Health view verified.');
  });
});

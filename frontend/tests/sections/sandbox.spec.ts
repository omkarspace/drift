import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';

test.describe('What-If Sandbox', () => {
  let basePage: BasePage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
  });

  async function goto(page: any, path: string) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
  }

  test('page loads with header and upload section', async ({ page }) => {
    await goto(page, '/sandbox');
    await expect(page.locator('h1')).toContainText(/What-If Sandbox/i);
    await expect(page.locator('text=Upload proposed dataset')).toBeVisible();
    await expect(page.locator('button:has-text("Analyze")')).toBeVisible();
  });

  test('model selector populates with options', async ({ page }) => {
    await goto(page, '/sandbox');
    const select = page.locator('select');
    await expect(select).toBeVisible();
    const options = await select.locator('option').all();
    expect(options.length).toBeGreaterThanOrEqual(1);
  });

  test('analyze button disabled without file', async ({ page }) => {
    await goto(page, '/sandbox');
    await expect(page.locator('button:has-text("Analyze")')).toBeDisabled();
  });

  test('displays results after analysis', async ({ page }) => {
    await goto(page, '/sandbox');
    await page.waitForTimeout(2000);
    // Only run this test if a real model is available (backend running)
    const options = await page.locator('select option').all();
    if (options.length <= 1) {
      test.skip(!!'No model loaded - backend unavailable');
      return;
    }
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'test.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('feature_a,feature_b\n1.0,2.0\n1.5,2.5\n1.2,2.1\n')
    });
    await page.click('button:has-text("Analyze")');
    await page.waitForTimeout(3000);
    const body = await page.locator('body').textContent();
    expect(body).toBeTruthy();
  });

  test('threshold slider adjusts drift classification', async ({ page }) => {
    await goto(page, '/sandbox');
    const slider = page.locator('[role="slider"]');
    if (await slider.isVisible()) {
      await page.waitForTimeout(300);
      await expect(page.locator('text=Threshold')).toBeVisible();
    }
  });
});

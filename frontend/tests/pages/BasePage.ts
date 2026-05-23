import { mkdir } from 'fs/promises';
import { Page, expect } from '@playwright/test';

export class BasePage {
  constructor(protected page: Page) {}

  async goto(path: string) {
    await this.page.goto(path);
    await this.page.waitForLoadState('networkidle');
  }

  async waitForLoad() {
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(500);
  }

  async verifyHeading(text: string | RegExp) {
    const headings = await this.page.locator('h1, h2').allTextContents();
    const matches = headings.some(h => text instanceof RegExp ? text.test(h) : h.toLowerCase().includes(text.toLowerCase()));
    expect(matches).toBeTruthy();
  }

  async verifyElement(testId: string) {
    await expect(this.page.locator(`[data-testid="${testId}"]`)).toBeVisible();
  }

  async takeScreenshot(name: string) {
    await mkdir('tests/screenshots', { recursive: true });
    await this.page.screenshot({ path: `tests/screenshots/${name}.png`, fullPage: true });
  }

  async getErrorState() {
    return this.page.locator('text=Something went wrong, text=Failed to load data');
  }

  async isErrorStateVisible() {
    return this.page.locator('text=Something went wrong, text=Failed to load data').first().isVisible().catch(() => false);
  }
}

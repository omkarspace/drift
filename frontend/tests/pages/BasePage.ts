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
    await expect(this.page.locator('h1')).toContainText(text);
  }

  async verifyElement(testId: string) {
    await expect(this.page.locator(`[data-testid="${testId}"]`)).toBeVisible();
  }

  async takeScreenshot(name: string) {
    await mkdir('tests/screenshots', { recursive: true });
    await this.page.screenshot({ path: `tests/screenshots/${name}.png`, fullPage: true });
  }

  async getErrorState() {
    return this.page.locator('[data-testid="error-boundary"]');
  }

  async isErrorStateVisible() {
    return this.page.locator('[data-testid="error-boundary"]').isVisible();
  }
}

import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CommandPalette extends BasePage {
  async open() {
    await this.page.keyboard.press('ControlOrMeta+K');
    await this.page.waitForTimeout(300);
  }

  async close() {
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(200);
  }

  async search(query: string) {
    await this.open();
    await this.page.fill('input[placeholder="Search..."]', query);
    await this.page.waitForTimeout(200);
  }

  async selectResult(index: number = 0) {
    const results = this.page.locator('[data-testid="command-palette"] a');
    await results.nth(index).click();
    await this.waitForLoad();
  }

  async isVisible() {
    return this.page.locator('[data-testid="command-palette"]').isVisible();
  }
}

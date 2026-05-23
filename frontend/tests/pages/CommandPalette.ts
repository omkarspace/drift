import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CommandPalette extends BasePage {
  async open() {
    await this.page.keyboard.press('ControlOrMeta+K');
    await this.page.locator('[data-slot="dialog-content"]').waitFor({ state: 'visible', timeout: 5000 });
  }

  async close() {
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(200);
  }

  async search(query: string) {
    await this.open();
    await this.page.fill('input[placeholder="Type a command or search..."]', query);
    await this.page.waitForTimeout(200);
  }

  async selectResult(index: number = 0) {
    const results = this.page.locator('[data-slot="command-item"]');
    await results.nth(index).click();
    await this.waitForLoad();
  }

  async isVisible() {
    return this.page.locator('[data-slot="dialog-content"]').isVisible();
  }
}

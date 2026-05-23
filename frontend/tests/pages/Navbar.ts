import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class Navbar extends BasePage {
  async navigateTo(section: string) {
    await this.page.getByRole('link', { name: section }).click();
    await this.page.waitForLoadState('networkidle');
  }

  async getActiveSection() {
    return (await this.page.locator('nav a[aria-current="page"]').textContent()) ?? '';
  }

  async isMobileMenuOpen() {
    return this.page.locator('[data-testid="mobile-menu"]').isVisible();
  }

  async getWorkspaceSwitcher() {
    return this.page.locator('[data-testid="workspace-switcher"]');
  }
}

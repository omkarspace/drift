import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class AuthPage extends BasePage {
  async login(email: string, password: string) {
    await this.goto('/sign-in');
    await this.page.fill('input[type="email"]', email);
    await this.page.fill('input[type="password"]', password);
    await this.page.click('button[type="submit"]');
    await this.page.waitForLoadState('networkidle');
  }

  async signup(email: string, password: string, name?: string) {
    await this.goto('/sign-up');
    if (name) {
      await this.page.fill('input[id="fullName"]', name);
    }
    await this.page.fill('input[type="email"]', email);
    await this.page.fill('input[id="password"]', password);
    await this.page.click('button[type="submit"]');
    await this.page.waitForLoadState('networkidle');
  }

  async logout() {
    await this.page.getByText('Logout').first().click();
    await this.page.waitForLoadState('networkidle');
  }

  async isLoggedIn() {
    return this.page.url().includes('/dashboard');
  }

  async getErrorMessage() {
    return (await this.page.locator('text=Invalid, text=Error, text=failed').first().textContent().catch(() => '')) ?? '';
  }
}

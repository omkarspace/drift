import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class AuthPage extends BasePage {
  async login(email: string, password: string) {
    await this.goto('/login');
    await this.page.fill('input[type="email"]', email);
    await this.page.fill('input[type="password"]', password);
    await this.page.click('button[type="submit"]');
    await this.page.waitForLoadState('networkidle');
  }

  async signup(email: string, password: string, name?: string) {
    await this.goto('/signup');
    if (name) {
      await this.page.fill('input[name="name"]', name);
    }
    await this.page.fill('input[type="email"]', email);
    await this.page.fill('input[type="password"]', password);
    await this.page.click('button[type="submit"]');
    await this.page.waitForLoadState('networkidle');
  }

  async logout() {
    await this.page.click('[data-testid="user-button"]');
    await this.page.click('[data-testid="logout-button"]');
    await this.page.waitForLoadState('networkidle');
  }

  async isLoggedIn() {
    return this.page.locator('[data-testid="user-button"]').isVisible();
  }

  async getErrorMessage() {
    return (await this.page.locator('[data-testid="auth-error"]').textContent()) ?? '';
  }
}

import { Page } from '@playwright/test';

export const TEST_USER = {
  email: process.env.TEST_USER_EMAIL || 'e2e@darpan-test.io',
  password: process.env.TEST_USER_PASSWORD || 'TestPassword123!',
};

/** Performs full login via Clerk sign-in form. Requires real credentials in env vars. */
export async function loginAsTestUser(page: Page) {
  await page.goto('/sign-in');
  await page.fill('input[type="email"]', TEST_USER.email);
  await page.fill('input[type="password"]', TEST_USER.password);
  await page.waitForTimeout(300);
  await page.click('button[type="submit"]');
  await page.waitForLoadState('networkidle');
}

export async function setMockAuthCookies(page: Page) {
  await page.context().addCookies([
    {
      name: '__session',
      value: 'mock-session-token',
      domain: 'localhost',
      path: '/',
    },
  ]);
}

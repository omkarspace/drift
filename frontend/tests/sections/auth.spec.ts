import { test, expect } from '@playwright/test';
import { AuthPage } from '../pages/AuthPage';
import { TEST_USER } from '../fixtures/auth';

test.describe('Authentication', () => {
  let authPage: AuthPage;

  test.beforeEach(async ({ page }) => {
    authPage = new AuthPage(page);
  });

  test('login form renders with all fields', async ({ page }) => {
    await authPage.goto('/login');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('login shows validation on empty fields', async ({ page }) => {
    await authPage.goto('/login');
    await page.click('button[type="submit"]');
    await expect(page.locator('[data-testid="auth-error"]')).toBeVisible();
  });

  test('login with invalid email shows error', async ({ page }) => {
    await authPage.goto('/login');
    await page.fill('input[type="email"]', 'not-an-email');
    await page.fill('input[type="password"]', 'short');
    await page.click('button[type="submit"]');
    await expect(page.locator('[data-testid="auth-error"]')).toBeVisible();
  });

  test('login with valid credentials redirects to dashboard', async ({ page }) => {
    await authPage.login(TEST_USER.email, TEST_USER.password);
    await expect(page).toHaveURL(/dashboard/);
  });

  test('signup form renders with all fields', async ({ page }) => {
    await authPage.goto('/signup');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('signup with valid data creates account', async ({ page }) => {
    const testEmail = `e2e-${Date.now()}@darpan-test.io`;
    await authPage.signup(testEmail, 'TestPassword123!', 'E2E User');
    await expect(page).toHaveURL(/dashboard|onboarding/);
  });

  test('Clerk sign-in catch-all route renders', async ({ page }) => {
    await page.goto('/sign-in');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('Clerk sign-up catch-all route renders', async ({ page }) => {
    await page.goto('/sign-up');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('forgot password page renders and submits', async ({ page }) => {
    await authPage.goto('/forgot-password');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await page.fill('input[type="email"]', TEST_USER.email);
    await page.click('button[type="submit"]');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('text=Check your email')).toBeVisible();
  });

  test('reset password page renders', async ({ page }) => {
    await authPage.goto('/reset-password');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  test('auth callback page renders', async ({ page }) => {
    await authPage.goto('/auth/callback');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toBeVisible();
  });

  const protectedRoutes = ['/dashboard', '/models', '/settings', '/admin', '/audit'];
  for (const route of protectedRoutes) {
    test(`unauthenticated user redirected from ${route}`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      const currentUrl = page.url();
      expect(
        currentUrl.includes('/login') ||
        currentUrl.includes('/sign-in') ||
        currentUrl.includes('redirect_url')
      ).toBeTruthy();
    });
  }
});

test.describe.serial('Authenticated session', () => {
  let authPage: AuthPage;

  test.beforeEach(async ({ page }) => {
    authPage = new AuthPage(page);
  });

  test('login with valid credentials', async ({ page }) => {
    await authPage.login(TEST_USER.email, TEST_USER.password);
    await expect(authPage.isLoggedIn()).resolves.toBeTruthy();
  });

  test('logout clears session and redirects', async ({ page }) => {
    await authPage.login(TEST_USER.email, TEST_USER.password);
    await authPage.logout();
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');
    expect(page.url()).not.toContain('/dashboard');
  });
});

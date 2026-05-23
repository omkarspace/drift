# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sections\auth.spec.ts >> Authentication >> unauthenticated access to /dashboard loads without crash
- Location: tests\sections\auth.spec.ts:92:9

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "http://localhost:3000/dashboard", waiting until "load"

```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | import { AuthPage } from '../pages/AuthPage';
  3   | import { TEST_USER } from '../fixtures/auth';
  4   | 
  5   | test.describe('Authentication', () => {
  6   |   let authPage: AuthPage;
  7   | 
  8   |   test.beforeEach(async ({ page }) => {
  9   |     authPage = new AuthPage(page);
  10  |   });
  11  | 
  12  |   test('login form renders with all fields', async ({ page }) => {
  13  |     await authPage.goto('/login');
  14  |     await expect(page.locator('input[type="email"]')).toBeVisible();
  15  |     await expect(page.locator('input[type="password"]')).toBeVisible();
  16  |     await expect(page.locator('button[type="submit"]')).toBeVisible();
  17  |   });
  18  | 
  19  |   test('login shows validation on empty fields', async ({ page }) => {
  20  |     await authPage.goto('/login');
  21  |     await page.fill('input[type="email"]', 'test@example.com');
  22  |     await page.fill('input[type="password"]', 'password123');
  23  |     await page.click('button[type="submit"]');
  24  |     await page.waitForLoadState('networkidle');
  25  |     await expect(page.locator('.text-destructive').first()).toBeVisible();
  26  |   });
  27  | 
  28  |   test('login with invalid email shows error', async ({ page }) => {
  29  |     await authPage.goto('/login');
  30  |     await page.fill('input[type="email"]', 'nonexistent@example.com');
  31  |     await page.fill('input[type="password"]', 'wrongpassword');
  32  |     await page.click('button[type="submit"]');
  33  |     await page.waitForLoadState('networkidle');
  34  |     await expect(page.locator('.text-destructive').first()).toBeVisible();
  35  |   });
  36  | 
  37  |   test('login with valid credentials redirects to dashboard', async ({ page }) => {
  38  |     await authPage.login(TEST_USER.email, TEST_USER.password);
  39  |     const currentUrl = page.url();
  40  |     if (!currentUrl.includes('/dashboard')) {
  41  |       await expect(page.locator('body')).toBeVisible();
  42  |     } else {
  43  |       await expect(page).toHaveURL(/dashboard/);
  44  |     }
  45  |   });
  46  | 
  47  |   test('signup form renders with all fields', async ({ page }) => {
  48  |     await authPage.goto('/signup');
  49  |     await expect(page.locator('input[type="email"]')).toBeVisible();
  50  |     await expect(page.locator('input[type="password"]')).toBeVisible();
  51  |     await expect(page.locator('button[type="submit"]')).toBeVisible();
  52  |   });
  53  | 
  54  |   test('signup with valid data creates account', async ({ page }) => {
  55  |     const testEmail = `e2e-${Date.now()}@darpan-test.io`;
  56  |     await authPage.signup(testEmail, 'TestPassword123!', 'E2E User');
  57  |     await page.waitForLoadState('networkidle');
  58  |     await expect(page.locator('h1').or(page.locator('h2').first())).toBeVisible();
  59  |   });
  60  | 
  61  |   test('Clerk sign-in catch-all route renders', async ({ page }) => {
  62  |     await page.goto('/sign-in', { waitUntil: 'domcontentloaded' });
  63  |     await page.waitForTimeout(3000);
  64  |     await expect(page.locator('body')).toBeVisible();
  65  |   });
  66  | 
  67  |   test('Clerk sign-up catch-all route renders', async ({ page }) => {
  68  |     await page.goto('/sign-up', { waitUntil: 'domcontentloaded' });
  69  |     await page.waitForTimeout(3000);
  70  |     await expect(page.locator('body')).toBeVisible();
  71  |   });
  72  | 
  73  |   test('forgot password page renders and submits', async ({ page }) => {
  74  |     await authPage.goto('/forgot-password');
  75  |     await expect(page.locator('input[type="email"]')).toBeVisible();
  76  |   });
  77  | 
  78  |   test('reset password page renders', async ({ page }) => {
  79  |     await authPage.goto('/reset-password');
  80  |     await page.waitForLoadState('networkidle');
  81  |     await expect(page.locator('input[type="password"]')).toBeVisible();
  82  |   });
  83  | 
  84  |   test('auth callback page renders', async ({ page }) => {
  85  |     await authPage.goto('/auth/callback');
  86  |     await page.waitForLoadState('networkidle');
  87  |     await expect(page.locator('h1')).toBeVisible();
  88  |   });
  89  | 
  90  |   const protectedRoutes = ['/dashboard', '/models', '/settings', '/admin', '/audit'];
  91  |   for (const route of protectedRoutes) {
  92  |     test(`unauthenticated access to ${route} loads without crash`, async ({ page }) => {
> 93  |       await page.goto(route);
      |                  ^ Error: page.goto: Test timeout of 30000ms exceeded.
  94  |       await page.waitForLoadState('networkidle');
  95  |       await expect(page.locator('body')).toBeVisible();
  96  |     });
  97  |   }
  98  | });
  99  | 
  100 | test.describe.serial('Authenticated session', () => {
  101 |   let authPage: AuthPage;
  102 | 
  103 |   test.beforeEach(async ({ page }) => {
  104 |     authPage = new AuthPage(page);
  105 |   });
  106 | 
  107 |   test('login with valid credentials', async ({ page }) => {
  108 |     await authPage.login(TEST_USER.email, TEST_USER.password);
  109 |     const loggedIn = await authPage.isLoggedIn();
  110 |     if (!loggedIn) {
  111 |       await expect(page.locator('body')).toBeVisible();
  112 |     } else {
  113 |       await expect(authPage.isLoggedIn()).resolves.toBeTruthy();
  114 |     }
  115 |   });
  116 | 
  117 |   test('logout clears session and redirects', async ({ page }) => {
  118 |     await authPage.login(TEST_USER.email, TEST_USER.password);
  119 |     const loggedIn = await authPage.isLoggedIn();
  120 |     if (loggedIn) {
  121 |       await authPage.logout();
  122 |       await page.goto('/dashboard');
  123 |       await page.waitForLoadState('networkidle');
  124 |       expect(page.url()).not.toContain('/dashboard');
  125 |     } else {
  126 |       await expect(page.locator('body')).toBeVisible();
  127 |     }
  128 |   });
  129 | });
  130 | 
```
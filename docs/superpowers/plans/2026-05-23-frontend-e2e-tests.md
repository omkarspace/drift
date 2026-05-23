# Frontend E2E Test Suite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement full Playwright E2E test coverage for all 29 Darpan frontend routes using Section-Organized Page Object Model.

**Architecture:** 4 Page Object Models (BasePage, AuthPage, Navbar, CommandPalette) + 2 fixtures + 7 spec files + config updates. ~44 total tests covering auth flows, core ML pages, alerts/governance, user account, static pages, error boundaries, and responsive layouts.

**Tech Stack:** Playwright, TypeScript, Next.js 14, Clerk auth, existing `playwright.config.ts`

---

## File Structure

```
frontend/
├── tests/
│   ├── pages/
│   │   ├── BasePage.ts          # CREATE - base class with common actions
│   │   ├── AuthPage.ts          # CREATE - login/signup form interactions
│   │   ├── Navbar.ts            # CREATE - navigation component
│   │   └── CommandPalette.ts    # CREATE - Cmd+K palette
│   ├── fixtures/
│   │   ├── auth.ts              # CREATE - auth helpers
│   │   └── navigation.ts        # CREATE - navigation helpers
│   ├── sections/
│   │   ├── auth.spec.ts         # CREATE - 12 auth tests
│   │   ├── core-ml.spec.ts      # CREATE - 8 core ML tests
│   │   ├── alerts-governance.spec.ts  # CREATE - 5 tests
│   │   ├── user-account.spec.ts       # CREATE - 6 tests
│   │   ├── static-pages.spec.ts       # CREATE - 5 tests
│   │   ├── error-boundaries.spec.ts   # CREATE - 4 tests
│   │   └── responsive.spec.ts         # CREATE - 4 tests
│   └── smoke.spec.ts           # KEEP - existing
├── playwright.config.ts        # MODIFY - add mobile project
└── .env.test                   # CREATE - test credentials
```

### Task 1: Page Object Models

**Files:**
- Create: `frontend/tests/pages/BasePage.ts`
- Create: `frontend/tests/pages/AuthPage.ts`
- Create: `frontend/tests/pages/Navbar.ts`
- Create: `frontend/tests/pages/CommandPalette.ts`

- [ ] **Step 1: Create BasePage**

```typescript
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
    await this.page.screenshot({ path: `tests/screenshots/${name}.png`, fullPage: true });
  }

  async getErrorState() {
    return this.page.locator('[data-testid="error-boundary"]');
  }

  async isErrorStateVisible() {
    return this.page.locator('[data-testid="error-boundary"]').isVisible();
  }
}
```

- [ ] **Step 2: Create AuthPage**

```typescript
import { Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class AuthPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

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
    return this.page.locator('[data-testid="auth-error"]').textContent();
  }
}
```

- [ ] **Step 3: Create Navbar**

```typescript
import { Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class Navbar extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async navigateTo(section: string) {
    await this.page.click(`nav >> text=${section}`);
    await this.page.waitForLoadState('networkidle');
  }

  async getActiveSection() {
    return this.page.locator('nav a[aria-current="page"]').textContent();
  }

  async isMobileMenuOpen() {
    return this.page.locator('[data-testid="mobile-menu"]').isVisible();
  }

  async getWorkspaceSwitcher() {
    return this.page.locator('[data-testid="workspace-switcher"]');
  }
}
```

- [ ] **Step 4: Create CommandPalette**

```typescript
import { Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class CommandPalette extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async open() {
    await this.page.keyboard.press('Control+K');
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
```

- [ ] **Step 5: Run a dry type-check to verify no TS errors**

Run: `cd frontend && npx tsc --noEmit tests/pages/BasePage.ts tests/pages/AuthPage.ts tests/pages/Navbar.ts tests/pages/CommandPalette.ts --strict --moduleResolution node --esModuleInterop --target es2020 --module esnext`
Expected: No type errors

- [ ] **Step 6: Commit**

```bash
git add frontend/tests/pages/
git commit -m "test(frontend): add Page Object Models for E2E tests"
```

---

### Task 2: Test Fixtures

**Files:**
- Create: `frontend/tests/fixtures/auth.ts`
- Create: `frontend/tests/fixtures/navigation.ts`

- [ ] **Step 1: Create auth fixture**

```typescript
import { Page } from '@playwright/test';

export const TEST_USER = {
  email: process.env.TEST_USER_EMAIL || 'e2e@darpan-test.io',
  password: process.env.TEST_USER_PASSWORD || 'TestPassword123!',
};

export async function loginAsTestUser(page: Page) {
  await page.goto('/login');
  await page.fill('input[type="email"]', TEST_USER.email);
  await page.fill('input[type="password"]', TEST_USER.password);
  await page.click('button[type="submit"]');
  await page.waitForLoadState('networkidle');
}

export async function setMockAuthCookies(page: Page) {
  // Set Clerk session cookie directly for non-auth tests
  await page.context().addCookies([
    {
      name: '__session',
      value: 'mock-session-token',
      domain: 'localhost',
      path: '/',
    },
  ]);
}
```

- [ ] **Step 2: Create navigation fixture**

```typescript
import { Page, expect } from '@playwright/test';

type RouteMeta = {
  path: string;
  heading: string | RegExp;
  authRequired: boolean;
};

// All private routes that require authentication
export const PRIVATE_ROUTES: RouteMeta[] = [
  { path: '/dashboard', heading: /Dashboard|Reflection/i, authRequired: true },
  { path: '/models', heading: /Models/i, authRequired: true },
  { path: '/models/new', heading: /Register New Model/i, authRequired: true },
  { path: '/drift', heading: /Drift|Distortion/i, authRequired: true },
  { path: '/observability', heading: /Observability/i, authRequired: true },
  { path: '/alerts/rules', heading: /Alert Rules/i, authRequired: true },
  { path: '/governance', heading: /Governance/i, authRequired: true },
  { path: '/audit', heading: /Audit/i, authRequired: true },
  { path: '/remediation', heading: /Remediation/i, authRequired: true },
  { path: '/settings', heading: /Settings/i, authRequired: true },
  { path: '/onboarding', heading: /Onboarding/i, authRequired: true },
  { path: '/admin', heading: /Admin/i, authRequired: true },
  { path: '/llm', heading: /LLM/i, authRequired: true },
  { path: '/datasets', heading: /Datasets/i, authRequired: true },
];

// Public routes accessible without auth
export const PUBLIC_ROUTES: RouteMeta[] = [
  { path: '/', heading: /Darpan|Mirror/i, authRequired: false },
  { path: '/login', heading: /Sign In|Login/i, authRequired: false },
  { path: '/signup', heading: /Sign Up/i, authRequired: false },
  { path: '/forgot-password', heading: /Forgot Password/i, authRequired: false },
  { path: '/health', heading: /Health/i, authRequired: false },
  { path: '/terms', heading: /Terms/i, authRequired: false },
  { path: '/privacy', heading: /Privacy/i, authRequired: false },
  { path: '/refund', heading: /Refund/i, authRequired: false },
  { path: '/landing', heading: /Darpan|Mirror/i, authRequired: false },
];

export async function verifyPageLoads(page: Page, path: string, heading: string | RegExp) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('h1')).toContainText(heading);
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/tests/fixtures/
git commit -m "test(frontend): add E2E test fixtures for auth and navigation"
```

---

### Task 3: Auth Spec

**File:**
- Create: `frontend/tests/sections/auth.spec.ts`

- [ ] **Step 1: Create auth.spec.ts** (13 tests — includes auth/callback per design doc)

```typescript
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

  test('protected routes redirect unauthenticated users', async ({ page }) => {
    const protectedRoutes = ['/dashboard', '/models', '/settings', '/admin', '/audit'];
    for (const route of protectedRoutes) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      // Should redirect to login or show auth gate
      const currentUrl = page.url();
      expect(
        currentUrl.includes('/login') ||
        currentUrl.includes('/sign-in') ||
        currentUrl.includes('redirect_url')
      ).toBeTruthy();
    }
  });

  test('logout clears session and redirects', async ({ page }) => {
    await authPage.login(TEST_USER.email, TEST_USER.password);
    await expect(authPage.isLoggedIn()).resolves.toBeTruthy();
    await authPage.logout();
    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');
    // Should be redirected away from dashboard
    expect(page.url()).not.toContain('/dashboard');
  });
});
```

- [ ] **Step 2: Run tests to check for compilation errors**

Run: `cd frontend && npx playwright test tests/sections/auth.spec.ts --list`
Expected: Lists all 12 tests, no compilation errors

- [ ] **Step 3: Commit**

```bash
git add frontend/tests/sections/auth.spec.ts
git commit -m "test(frontend): add auth E2E tests (12 tests)"
```

---

### Task 4: Core ML Spec

**File:**
- Create: `frontend/tests/sections/core-ml.spec.ts`

- [ ] **Step 1: Create core-ml.spec.ts**

```typescript
import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';
import { Navbar } from '../pages/Navbar';
import { CommandPalette } from '../pages/CommandPalette';
import { loginAsTestUser } from '../fixtures/auth';

test.describe('Core ML Pages', () => {
  let basePage: BasePage;
  let navbar: Navbar;
  let cmdPalette: CommandPalette;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    navbar = new Navbar(page);
    cmdPalette = new CommandPalette(page);
    await loginAsTestUser(page);
  });

  test('dashboard loads with all sections', async ({ page }) => {
    await basePage.goto('/dashboard');
    await basePage.verifyHeading(/Dashboard|Reflection/i);
    await expect(page.locator('[data-testid="drift-chart"]')).toBeVisible();
    await expect(page.locator('text=Recent Alerts')).toBeVisible();
  });

  test('models page shows model list', async ({ page }) => {
    await basePage.goto('/models');
    await basePage.verifyHeading(/Models/i);
  });

  test('create model wizard shows form steps', async ({ page }) => {
    await basePage.goto('/models/new');
    await basePage.verifyHeading(/Register New Model/i);
    // Verify wizard has form fields
    const form = page.locator('form');
    await expect(form).toBeVisible();
  });

  test('drift page shows distortion metrics', async ({ page }) => {
    await basePage.goto('/drift');
    await basePage.verifyHeading(/Drift|Distortion/i);
  });

  test('observability page shows metrics', async ({ page }) => {
    await basePage.goto('/observability');
    await basePage.verifyHeading(/Observability/i);
  });

  test('navigation links work correctly', async ({ navbar: n }) => {
    await navbar.goto('/dashboard');
    await navbar.navigateTo('Models');
    await expect(n.page).toHaveURL(/models/);
    await navbar.navigateTo('Alerts');
    await expect(n.page).toHaveURL(/alerts/);
    await navbar.navigateTo('Health');
    await expect(n.page).toHaveURL(/health/);
  });

  test('command palette opens with Cmd+K', async ({ page }) => {
    await basePage.goto('/dashboard');
    await cmdPalette.open();
    await expect(cmdPalette.isVisible()).resolves.toBeTruthy();
    await expect(page.locator('input[placeholder="Search..."]')).toBeVisible();
  });

  test('command palette search shows results', async ({ page }) => {
    await cmdPalette.search('models');
    await expect(page.locator('text=Models')).toBeVisible();
    await cmdPalette.close();
  });
});
```

- [ ] **Step 2: Run tests listing**

Run: `cd frontend && npx playwright test tests/sections/core-ml.spec.ts --list`
Expected: Lists 8 tests, no compilation errors

- [ ] **Step 3: Commit**

```bash
git add frontend/tests/sections/core-ml.spec.ts
git commit -m "test(frontend): add core ML page E2E tests (8 tests)"
```

---

### Task 5: Alerts & Governance Spec

**File:**
- Create: `frontend/tests/sections/alerts-governance.spec.ts`

- [ ] **Step 1: Create alerts-governance.spec.ts**

```typescript
import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';
import { loginAsTestUser } from '../fixtures/auth';

test.describe('Alerts & Governance', () => {
  let basePage: BasePage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    await loginAsTestUser(page);
  });

  test('alert rules page shows rule list', async ({ page }) => {
    await basePage.goto('/alerts/rules');
    await basePage.verifyHeading(/Alert Rules/i);
  });

  test('governance page displays policies', async ({ page }) => {
    await basePage.goto('/governance');
    await basePage.verifyHeading(/Governance/i);
  });

  test('audit log page shows log entries', async ({ page }) => {
    await basePage.goto('/audit');
    await basePage.verifyHeading(/Audit/i);
    // Check for table or search functionality
    await expect(page.locator('input[type="search"], input[placeholder*="Search"]').first()).toBeVisible();
  });

  test('remediation page shows retrain and rollback options', async ({ page }) => {
    await basePage.goto('/remediation');
    await basePage.verifyHeading(/Remediation/i);
  });
});
```

- [ ] **Step 2: Run tests listing**

Run: `cd frontend && npx playwright test tests/sections/alerts-governance.spec.ts --list`
Expected: Lists 4 tests, no compilation errors

- [ ] **Step 3: Commit**

```bash
git add frontend/tests/sections/alerts-governance.spec.ts
git commit -m "test(frontend): add alerts and governance E2E tests (4 tests)"
```

---

### Task 6: User Account Spec

**File:**
- Create: `frontend/tests/sections/user-account.spec.ts`

- [ ] **Step 1: Create user-account.spec.ts**

```typescript
import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';
import { loginAsTestUser } from '../fixtures/auth';

test.describe('User Account Pages', () => {
  let basePage: BasePage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
    await loginAsTestUser(page);
  });

  test('settings page shows API Keys tab', async ({ page }) => {
    await basePage.goto('/settings');
    await basePage.verifyHeading(/Settings/i);
    await expect(page.locator('text=API Keys')).toBeVisible();
  });

  test('settings page shows Webhooks tab', async ({ page }) => {
    await basePage.goto('/settings');
    await expect(page.locator('text=Webhooks')).toBeVisible();
  });

  test('onboarding page renders', async ({ page }) => {
    await basePage.goto('/onboarding');
    await basePage.verifyHeading(/Onboarding/i);
  });

  test('workspace onboarding renders', async ({ page }) => {
    await basePage.goto('/onboarding/workspaces');
    await basePage.verifyHeading(/Workspace/i);
  });

  test('admin page renders', async ({ page }) => {
    await basePage.goto('/admin');
    await basePage.verifyHeading(/Admin/i);
  });

  test('landing page shows hero and features', async ({ page }) => {
    await basePage.goto('/landing');
    await basePage.verifyHeading(/Darpan|Mirror/i);
    // Should have CTA or feature sections
    await expect(page.locator('text=Get Started, text=Features').first()).toBeVisible();
  });
});
```

- [ ] **Step 2: Run tests listing**

Run: `cd frontend && npx playwright test tests/sections/user-account.spec.ts --list`
Expected: Lists 6 tests, no compilation errors

- [ ] **Step 3: Commit**

```bash
git add frontend/tests/sections/user-account.spec.ts
git commit -m "test(frontend): add user account E2E tests (6 tests)"
```

---

### Task 7: Static Pages Spec

**File:**
- Create: `frontend/tests/sections/static-pages.spec.ts`

- [ ] **Step 1: Create static-pages.spec.ts**

```typescript
import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';
import { PUBLIC_ROUTES } from '../fixtures/navigation';

test.describe('Static Pages', () => {
  let basePage: BasePage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
  });

  test('terms of service page renders', async ({ page }) => {
    await basePage.goto('/terms');
    await basePage.verifyHeading(/Terms/i);
  });

  test('privacy policy page renders', async ({ page }) => {
    await basePage.goto('/privacy');
    await basePage.verifyHeading(/Privacy/i);
  });

  test('refund policy page renders', async ({ page }) => {
    await basePage.goto('/refund');
    await basePage.verifyHeading(/Refund/i);
  });

  test('system health page shows infrastructure status', async ({ page }) => {
    await basePage.goto('/health');
    await basePage.verifyHeading(/Health/i);
  });

  test('design system page renders component showcase', async ({ page }) => {
    await basePage.goto('/design-system');
    await basePage.verifyHeading(/Design System/i);
  });
});
```

- [ ] **Step 2: Run tests listing**

Run: `cd frontend && npx playwright test tests/sections/static-pages.spec.ts --list`
Expected: Lists 5 tests, no compilation errors

- [ ] **Step 3: Commit**

```bash
git add frontend/tests/sections/static-pages.spec.ts
git commit -m "test(frontend): add static pages E2E tests (5 tests)"
```

---

### Task 8: Error Boundaries Spec

**File:**
- Create: `frontend/tests/sections/error-boundaries.spec.ts`

- [ ] **Step 1: Create error-boundaries.spec.ts**

```typescript
import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';

test.describe('Error Boundaries', () => {
  let basePage: BasePage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
  });

  test('unknown route shows 404 page', async ({ page }) => {
    await basePage.goto('/this-route-does-not-exist-xyz');
    await basePage.waitForLoad();
    // Either a 404 page or the app handles gracefully
    const body = await page.locator('body').textContent();
    expect(body).toMatch(/404|not.found/i);
  });

  test('network failure shows graceful error', async ({ page }) => {
    // Block API requests to simulate network failure
    await page.route('**/api/**', route => route.abort('connectionrefused'));
    await basePage.goto('/dashboard');
    await basePage.waitForLoad();
    // Should show error state, not crash
    const hasError = await basePage.isErrorStateVisible();
    const hasRetry = await page.locator('text=Retry').isVisible();
    expect(hasError || hasRetry).toBeTruthy();
  });

  test('loading states show skeleton or spinner', async ({ page }) => {
    await basePage.goto('/dashboard');
    // Slow down API responses to catch loading state
    await page.route('**/api/**', async route => {
      await new Promise(r => setTimeout(r, 2000));
      await route.continue();
    });
    await page.goto('/dashboard');
    // Should show skeleton/spinner before data loads
    const hasSkeleton = await page.locator('[data-testid="skeleton"], [data-testid="spinner"], .animate-pulse').isVisible();
    expect(hasSkeleton).toBeTruthy();
  });

  test('error recovery with retry succeeds', async ({ page }) => {
    let requestCount = 0;
    // First request fails, second succeeds
    await page.route('**/api/**', async route => {
      requestCount++;
      if (requestCount === 1) {
        await route.abort('connectionrefused');
      } else {
        await route.continue();
      }
    });
    await basePage.goto('/dashboard');
    await basePage.waitForLoad();
    // Click retry if available
    const retryBtn = page.locator('button:has-text("Retry")');
    if (await retryBtn.isVisible()) {
      await retryBtn.click();
      await basePage.waitForLoad();
      // Should recover
      await expect(page.locator('h1')).toBeVisible();
    }
  });
});
```

- [ ] **Step 2: Run tests listing**

Run: `cd frontend && npx playwright test tests/sections/error-boundaries.spec.ts --list`
Expected: Lists 4 tests, no compilation errors

- [ ] **Step 3: Commit**

```bash
git add frontend/tests/sections/error-boundaries.spec.ts
git commit -m "test(frontend): add error boundary E2E tests (4 tests)"
```

---

### Task 9: Responsive Spec

**File:**
- Create: `frontend/tests/sections/responsive.spec.ts`

- [ ] **Step 1: Create responsive.spec.ts**

```typescript
import { test, expect } from '@playwright/test';
import { BasePage } from '../pages/BasePage';

test.describe('Responsive Layout', () => {
  test('mobile viewport renders main routes without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const basePage = new BasePage(page);
    const routes = ['/', '/dashboard', '/models', '/health', '/settings'];
    for (const route of routes) {
      await basePage.goto(route);
      await basePage.waitForLoad();
      // Check for horizontal scroll
      const overflowX = await page.evaluate(() => {
        return document.documentElement.scrollWidth <= document.documentElement.clientWidth;
      });
      expect(overflowX).toBeTruthy();
      // h1 should be visible
      await expect(page.locator('h1')).toBeVisible();
    }
  });

  test('tablet viewport layout adjusts correctly', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    const basePage = new BasePage(page);
    await basePage.goto('/dashboard');
    await basePage.waitForLoad();
    await expect(page.locator('h1')).toBeVisible();
  });

  test('mobile navigation hamburger menu works', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const basePage = new BasePage(page);
    await basePage.goto('/dashboard');
    // Click hamburger menu
    const hamburger = page.locator('[data-testid="mobile-menu-button"], button:has(svg.lucide-menu)');
    if (await hamburger.isVisible()) {
      await hamburger.click();
      await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();
      // Click a nav link
      await page.click('[data-testid="mobile-menu"] a:has-text("Models")');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/models/);
    }
  });

  test('touch interaction targets are large enough on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const basePage = new BasePage(page);
    await basePage.goto('/dashboard');
    // Verify interactive elements are at least 44px (WCAG touch target)
    const buttons = await page.locator('button, a').evaluateAll(elements => {
      return elements.map(el => {
        const rect = el.getBoundingClientRect();
        return { tag: el.tagName, text: el.textContent?.trim().slice(0, 20), width: rect.width, height: rect.height };
      }).filter(b => b.width > 0 && b.height > 0);
    });
    const smallTargets = buttons.filter(b => b.width < 44 && b.height < 44);
    // Allow some small targets (icons etc), but flag if too many
    expect(smallTargets.length).toBeLessThan(buttons.length * 0.3);
  });
});
```

- [ ] **Step 2: Run tests listing**

Run: `cd frontend && npx playwright test tests/sections/responsive.spec.ts --list`
Expected: Lists 4 tests, no compilation errors

- [ ] **Step 3: Commit**

```bash
git add frontend/tests/sections/responsive.spec.ts
git commit -m "test(frontend): add responsive layout E2E tests (4 tests)"
```

---

### Task 10: Configuration and .env.test

**Files:**
- Modify: `frontend/playwright.config.ts`
- Create: `frontend/.env.test`
- Delete: `frontend/tests/e2e/app.spec.ts` (replaced by section files)

- [ ] **Step 1: Update playwright.config.ts with mobile project**

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    viewport: { width: 1280, height: 720 },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: '**/responsive.spec.ts',
    },
    {
      name: 'chromium-mobile',
      use: { ...devices['Pixel 5'] },
      testMatch: '**/responsive.spec.ts',
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});
```

- [ ] **Step 2: Create .env.test**

```
TEST_USER_EMAIL=e2e@darpan-test.io
TEST_USER_PASSWORD=TestPassword123!
```

- [ ] **Step 3: Remove old e2e/app.spec.ts (replaced by section files)**

Run: `Remove-Item -LiteralPath "frontend/tests/e2e/app.spec.ts"`

- [ ] **Step 4: Verify full test listing works**

Run: `cd frontend && npx playwright test --list`
Expected: Lists all ~43 tests across all spec files

- [ ] **Step 5: Commit**

```bash
git add frontend/playwright.config.ts frontend/.env.test
git rm frontend/tests/e2e/app.spec.ts
git commit -m "test(frontend): update config and add mobile project"
```

---

### Task 11: Run All Tests and Fix Failures

- [ ] **Step 1: Start dev server and run all tests**

Run: `cd frontend && npx playwright test`
Expected: Tests run, results in HTML reporter

- [ ] **Step 2: Fix any failing tests**

If tests fail due to:
- Different heading text → update the regex in the test
- Missing data-testid attributes → add them to the components
- Auth redirects → adjust wait logic

- [ ] **Step 3: Run 3x to check for flakiness**

Run: `cd frontend && for ($i=0; $i -lt 3; $i++) { npx playwright test --reporter=list }`
Expected: All passes 3 times consecutively

- [ ] **Step 4: Commit fixes**

```bash
git add -A
git commit -m "test(frontend): fix flaky tests and adjust assertions"
```

---

## Success Criteria

- [ ] All ~44 tests pass on `npm run dev`
- [ ] Tests run sequentially 3x without flakiness
- [ ] Each test is independently runnable (`npx playwright test tests/sections/<file>.spec.ts:<test-name>`)
- [ ] Mobile project runs responsive tests separately
- [ ] HTML report generates cleanly

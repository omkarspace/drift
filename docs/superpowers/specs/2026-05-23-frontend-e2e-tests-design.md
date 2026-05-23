# Frontend E2E Test Suite — Darpan

## Overview

Full Playwright E2E test coverage for all 29 frontend routes across Darpan, following a **Section-Organized Page Object Model (POM)** pattern. Targets Tier 3 coverage: all routes + static pages + responsive + error boundaries + offline.

## Approach

**Section-Organized POM** — test files grouped by route category, shared Page Object Models for reusable patterns. ~40 total tests across 7 spec files.

## Directory Structure

```
tests/
├── fixtures/
│   ├── auth.ts              # Auth helpers (login, signup, mock states)
│   └── navigation.ts        # Nav helpers (navigate, verify route)
├── pages/
│   ├── BasePage.ts          # Base class: goto, waitForLoad, verifyHeading
│   ├── AuthPage.ts          # Login/signup form interactions
│   ├── Navbar.ts            # Navigation bar component
│   └── CommandPalette.ts    # Cmd+K open/search/select
├── sections/
│   ├── auth.spec.ts                    # ~12 tests
│   ├── core-ml.spec.ts                 # ~8 tests
│   ├── alerts-governance.spec.ts       # ~5 tests
│   ├── user-account.spec.ts            # ~6 tests
│   ├── static-pages.spec.ts            # ~5 tests
│   ├── error-boundaries.spec.ts        # ~4 tests
│   └── responsive.spec.ts              # ~4 tests
└── smoke.spec.ts                        # Keep existing (2 tests)
```

## Page Object Models

### BasePage
- `goto(path)` — navigate + wait for network idle
- `waitForLoad()` — wait for loading state to resolve
- `verifyHeading(text)` — assert h1 contains text
- `verifyElement(testId)` — assert data-testid visible
- `takeScreenshot(name)` — capture for debugging
- `getErrorState()` — check for error boundary

### AuthPage
- `login(email, password)`
- `signup(email, password, name)`
- `logout()`
- `isLoggedIn()` — check session state
- `getErrorMessage()` — form validation errors

### Navbar
- `navigateTo(section)` — click nav link
- `getActiveSection()` — identify current nav item
- `isMobileMenuOpen()`
- `getWorkspaceSwitcher()`

### CommandPalette
- `open()` — Cmd+K / Ctrl+K
- `close()` — Escape
- `search(query)`
- `selectResult(index)`
- `isVisible()`

## Test Plan by Section

### 1. `auth.spec.ts` (12 tests)
| Test | Description |
|------|-------------|
| Login form renders | Email + password fields, submit button |
| Login validation | Empty fields, invalid email, wrong password |
| Login success | Valid creds → redirect to dashboard |
| Signup form renders | All fields, password requirements |
| Signup success | Creates account, redirects |
| Clerk catch-all routes | `/sign-in/*`, `/sign-up/*` render |
| Forgot password | Email input, submit, confirmation message |
| Reset password | Token validation, new password, confirm |
| Auth callback | OAuth callback page renders |
| Protected routes | Unauthenticated → redirected to login |
| Middleware enforcement | All private routes blocked without session |
| Logout | Clears session, redirects to public page |

### 2. `core-ml.spec.ts` (8 tests)
| Test | Description |
|------|-------------|
| Dashboard loads | H1, drift chart (`[data-testid="drift-chart"]`), metric cards, recent alerts |
| Models list | Table/data grid, heading, column headers |
| Create model wizard | Form fields, validation, success flow |
| Drift page | Feature drift stats, charts, time range selector |
| Observability | Metrics dashboard, filters, refresh |
| Navigation | Nav links work, URL updates correctly |
| Command palette opens | Cmd+K, search input visible |
| Command palette search | Type query → see results → select |

### 3. `alerts-governance.spec.ts` (5 tests)
| Test | Description |
|------|-------------|
| Alert rules list | Heading, rule table, create button |
| Governance page | Policy display, compliance status |
| Audit log | Log entries table, search input, pagination, export |
| Remediation page | Retrain trigger, rollback display, status indicators |
| Navigation breadcrumbs | Breadcrumbs match current route |

### 4. `user-account.spec.ts` (6 tests)
| Test | Description |
|------|-------------|
| Settings tabs | API Keys tab, Webhooks tab render with content |
| Onboarding flow | Steps render, progression works |
| Workspace onboarding | Create workspace form, invite members |
| Admin panel | User list, workspace management controls |
| Landing page | Hero, feature sections, CTA button |
| Workspace switcher | Dropdown, switch workspace, UI updates |

### 5. `static-pages.spec.ts` (5 tests)
| Test | Description |
|------|-------------|
| Terms of service | Content renders, no 404 |
| Privacy policy | Content renders |
| Refund policy | Content renders |
| System health | Infrastructure status, model health, latency metrics |
| Design system | Component showcase renders without errors |

### 6. `error-boundaries.spec.ts` (4 tests)
| Test | Description |
|------|-------------|
| 404 page | Unknown route shows error UI |
| Network failure | API down → graceful error message |
| Loading states | Skeleton/spinner visible during data fetch |
| Error recovery | Error → retry → success flow |

### 7. `responsive.spec.ts` (4 tests)
| Test | Description |
|------|-------------|
| Mobile layout | 375px viewport — all main routes usable |
| Tablet layout | 768px viewport — layout adjusts |
| Mobile nav | Hamburger menu, drawer opens/closes |
| Touch interactions | Tap targets work on mobile viewport |

## Test Configuration

Leverage existing `playwright.config.ts`:
- Base URL: `http://localhost:3000`
- Chromium only (project config exists)
- Parallel execution per test file
- Trace on first retry
- `webServer` auto-starts `npm run dev`

Add custom project entries for mobile:
```ts
{
  name: 'chromium-mobile',
  use: { ...devices['Pixel 5'] },
  testMatch: '**/responsive.spec.ts'
}
```

## Implementation Order

1. **Page Objects first** — `BasePage`, `AuthPage`, `Navbar`, `CommandPalette`
2. **Fixtures** — `auth.ts`, `navigation.ts`
3. **Per-section spec files** — auth → core-ml → alerts-governance → user-account → static → error-boundaries → responsive
4. **CI integration** — verify parallel execution, HTML reporter

## Auth Strategy

Since Clerk requires real authentication, tests will:
1. **Auth tests** — Use Playwright to interact with Clerk's hosted UI (test credentials from `.env.test`)
2. **Non-auth tests** — Mock auth state by setting Clerk session cookies directly via Playwright's `page.context().addCookies()`
3. **Clerk catch-all** — Verify Clerk's sign-in/sign-up UI renders and accepts input

Test credentials stored in `frontend/.env.test` (not committed):
```
TEST_USER_EMAIL=e2e@darpan-test.io
TEST_USER_PASSWORD=TestPassword123!
```

## Success Criteria

- All ~44 tests pass on fresh `npm run dev`
- Each test independently runnable and idempotent
- No flaky tests (5 consecutive runs all green)
- Tests block CI on failure

import { Page, expect } from '@playwright/test';

type RouteMeta = {
  path: string;
  heading: string | RegExp;
  authRequired: boolean;
};

export const PRIVATE_ROUTES: RouteMeta[] = [
  { path: '/dashboard', heading: /AI Insights|System Health/i, authRequired: true },
  { path: '/models', heading: /Models/i, authRequired: true },
  { path: '/models/new', heading: /Register New Model/i, authRequired: true },
  { path: '/drift', heading: /Drift by Surface/i, authRequired: true },
  { path: '/observability', heading: /Reflection Hub/i, authRequired: true },
  { path: '/alerts/rules', heading: /Alert Rules/i, authRequired: true },
  { path: '/governance', heading: /Governance/i, authRequired: true },
  { path: '/audit', heading: /Audit Log/i, authRequired: true },
  { path: '/remediation', heading: /Remediation Center/i, authRequired: true },
  { path: '/settings', heading: /Settings/i, authRequired: true },
  { path: '/onboarding', heading: /Choose your workspace|Connection|Reference Data/i, authRequired: true },
  { path: '/admin', heading: /Admin Dashboard/i, authRequired: true },
  { path: '/llm', heading: /Linguistic Fidelity Mirror/i, authRequired: true },
  { path: '/datasets', heading: /Datasets/i, authRequired: true },
];

export const PUBLIC_ROUTES: RouteMeta[] = [
  { path: '/', heading: /See your models|in real-time/i, authRequired: false },
  { path: '/login', heading: /Drift/i, authRequired: false },
  { path: '/signup', heading: /Create Account/i, authRequired: false },
  { path: '/forgot-password', heading: /Reset Password/i, authRequired: false },
  { path: '/health', heading: /System Health/i, authRequired: false },
  { path: '/terms', heading: /Terms of Service/i, authRequired: false },
  { path: '/privacy', heading: /Privacy Policy/i, authRequired: false },
  { path: '/refund', heading: /Refund Policy/i, authRequired: false },
  { path: '/landing', heading: /understand them/i, authRequired: false },
];

export async function verifyPageLoads(page: Page, path: string, heading: string | RegExp) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('h1')).toContainText(heading);
}

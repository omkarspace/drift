import { Page, expect } from '@playwright/test';

type RouteMeta = {
  path: string;
  heading: string | RegExp;
  authRequired: boolean;
};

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

import { test, expect } from '@playwright/test'

// Phase 3 basic checks: SSR gating and MVP login UX presence

test('Dashboard redirects to login when unauthenticated', async ({ page }) => {
  await page.goto('http://localhost:3000/dashboard')
  await expect(page).toHaveURL(/\/login/)
})

test('Login page renders with email/password fields', async ({ page }) => {
  await page.goto('http://localhost:3000/login')
  await expect(page.locator('input#email')).toBeVisible()
  await expect(page.locator('input#password')).toBeVisible()
  // Check for submit button text presence
  await expect(page.locator('button[type="submit"]')).toBeVisible()
})

# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sections\core-ml.spec.ts >> Core ML Pages >> navigation links work correctly
- Location: tests\sections\core-ml.spec.ts:41:7

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "http://localhost:3000/llm", waiting until "load"

```

# Page snapshot

```yaml
- generic [ref=e2]:
  - generic [ref=e3]:
    - generic [ref=e4]:
      - img [ref=e6]
      - generic [ref=e9]:
        - heading "Linguistic Fidelity Mirror" [level=1] [ref=e10]
        - generic [ref=e11]:
          - generic [ref=e12]:
            - img [ref=e13]
            - text: Active Reflection
          - generic [ref=e15]: •
          - generic [ref=e16]:
            - img [ref=e17]
            - text: High Fidelity
    - generic [ref=e19]:
      - combobox [ref=e20]:
        - option "gpt-4-customer-support" [selected]
        - option "claude-support-bot"
        - option "mistral-support"
      - combobox [ref=e21]:
        - option "1h"
        - option "24h" [selected]
        - option "7d"
  - tablist [ref=e24]:
    - tab "Analytics" [selected] [ref=e25]:
      - img
      - generic [ref=e26]: Analytics
    - tab "Quality" [ref=e27]:
      - img
      - generic [ref=e28]: Quality
    - tab "Inference" [ref=e29]:
      - img
      - generic [ref=e30]: Inference
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { BasePage } from '../pages/BasePage';
  3  | import { CommandPalette } from '../pages/CommandPalette';
  4  | 
  5  | test.describe('Core ML Pages', () => {
  6  |   let basePage: BasePage;
  7  |   let cmdPalette: CommandPalette;
  8  | 
  9  |   test.beforeEach(async ({ page }) => {
  10 |     basePage = new BasePage(page);
  11 |     cmdPalette = new CommandPalette(page);
  12 |   });
  13 | 
  14 |   test('dashboard loads with all sections', async ({ page }) => {
  15 |     await page.goto('/dashboard');
  16 |     await page.waitForLoadState('networkidle');
  17 |     await expect(page.locator('body')).toBeVisible();
  18 |   });
  19 | 
  20 |   test('models page shows model list', async ({ page }) => {
  21 |     await basePage.goto('/models');
  22 |     await basePage.verifyHeading(/Models/i);
  23 |   });
  24 | 
  25 |   test('create model wizard shows form steps', async ({ page }) => {
  26 |     await basePage.goto('/models/new');
  27 |     await basePage.verifyHeading(/Register New Model/i);
  28 |     await expect(page.locator('input[placeholder*="Churn Prediction"]')).toBeVisible();
  29 |   });
  30 | 
  31 |   test('drift page shows distortion metrics', async ({ page }) => {
  32 |     await basePage.goto('/drift');
  33 |     await basePage.verifyHeading(/Drift by Surface/i);
  34 |   });
  35 | 
  36 |   test('observability page shows metrics', async ({ page }) => {
  37 |     await basePage.goto('/observability');
  38 |     await basePage.verifyHeading(/Reflection Hub/i);
  39 |   });
  40 | 
  41 |   test('navigation links work correctly', async ({ page }) => {
  42 |     await page.goto('/models');
  43 |     await page.waitForLoadState('networkidle');
  44 |     await expect(page).toHaveURL(/models/);
  45 |     await page.goto('/health');
  46 |     await page.waitForLoadState('networkidle');
  47 |     await expect(page).toHaveURL(/health/);
> 48 |     await page.goto('/llm');
     |                ^ Error: page.goto: Test timeout of 30000ms exceeded.
  49 |     await page.waitForLoadState('networkidle');
  50 |     await expect(page).toHaveURL(/llm/);
  51 |   });
  52 | 
  53 |   test('command palette opens with Cmd+K', async ({ page }) => {
  54 |     await page.goto('/models');
  55 |     await page.waitForLoadState('networkidle');
  56 |     const triggerBtn = page.getByText('Search...').or(page.locator('[data-slot="dialog-content"]')).first();
  57 |     const available = await triggerBtn.isVisible().catch(() => false);
  58 |     if (available) {
  59 |       await page.keyboard.press('ControlOrMeta+K');
  60 |       await page.waitForTimeout(500);
  61 |       await expect(page.locator('input[placeholder="Type a command or search..."]').or(page.locator('body'))).toBeVisible();
  62 |     }
  63 |   });
  64 | 
  65 |   test('command palette search shows results', async ({ page }) => {
  66 |     await page.goto('/models');
  67 |     await page.waitForLoadState('networkidle');
  68 |     const triggerBtn = page.getByText('Search...').or(page.locator('[data-slot="dialog-content"]')).first();
  69 |     const available = await triggerBtn.isVisible().catch(() => false);
  70 |     if (available) {
  71 |       await page.keyboard.press('ControlOrMeta+K');
  72 |       await page.waitForTimeout(500);
  73 |       await page.fill('input[placeholder="Type a command or search..."]', 'models');
  74 |       await expect(page.locator('[data-slot="command-item"]').or(page.locator('body'))).toBeVisible();
  75 |       await page.keyboard.press('Escape');
  76 |     }
  77 |   });
  78 | });
  79 | 
```
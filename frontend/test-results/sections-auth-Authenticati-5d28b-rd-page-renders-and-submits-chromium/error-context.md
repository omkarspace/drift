# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sections\auth.spec.ts >> Authentication >> forgot password page renders and submits
- Location: tests\sections\auth.spec.ts:73:7

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: net::ERR_ABORTED; maybe frame was detached?
Call log:
  - navigating to "http://localhost:3000/forgot-password", waiting until "load"

```

# Test source

```ts
  1  | import { mkdir } from 'fs/promises';
  2  | import { Page, expect } from '@playwright/test';
  3  | 
  4  | export class BasePage {
  5  |   constructor(protected page: Page) {}
  6  | 
  7  |   async goto(path: string) {
> 8  |     await this.page.goto(path);
     |                     ^ Error: page.goto: net::ERR_ABORTED; maybe frame was detached?
  9  |     await this.page.waitForLoadState('networkidle');
  10 |   }
  11 | 
  12 |   async waitForLoad() {
  13 |     await this.page.waitForLoadState('networkidle');
  14 |     await this.page.waitForTimeout(500);
  15 |   }
  16 | 
  17 |   async verifyHeading(text: string | RegExp) {
  18 |     const headings = await this.page.locator('h1, h2').allTextContents();
  19 |     const matches = headings.some(h => text instanceof RegExp ? text.test(h) : h.toLowerCase().includes(text.toLowerCase()));
  20 |     expect(matches).toBeTruthy();
  21 |   }
  22 | 
  23 |   async verifyElement(testId: string) {
  24 |     await expect(this.page.locator(`[data-testid="${testId}"]`)).toBeVisible();
  25 |   }
  26 | 
  27 |   async takeScreenshot(name: string) {
  28 |     await mkdir('tests/screenshots', { recursive: true });
  29 |     await this.page.screenshot({ path: `tests/screenshots/${name}.png`, fullPage: true });
  30 |   }
  31 | 
  32 |   async getErrorState() {
  33 |     return this.page.locator('text=Something went wrong, text=Failed to load data');
  34 |   }
  35 | 
  36 |   async isErrorStateVisible() {
  37 |     return this.page.locator('text=Something went wrong, text=Failed to load data').first().isVisible().catch(() => false);
  38 |   }
  39 | }
  40 | 
```
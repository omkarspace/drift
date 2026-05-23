# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sections\user-account.spec.ts >> User Account Pages >> landing page shows hero and features
- Location: tests\sections\user-account.spec.ts:39:7

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "http://localhost:3000/landing", waiting until "load"

```

# Page snapshot

```yaml
- generic [ref=e2]:
  - navigation [ref=e3]:
    - generic [ref=e4]:
      - generic [ref=e7]: Darpan
      - generic [ref=e8]:
        - link "Features" [ref=e9] [cursor=pointer]:
          - /url: "#features"
        - link "Pricing" [ref=e10] [cursor=pointer]:
          - /url: "#pricing"
        - link "Docs" [ref=e11] [cursor=pointer]:
          - /url: "#docs"
      - generic [ref=e12]:
        - link "Login" [ref=e13] [cursor=pointer]:
          - /url: /login
        - link "Get Started" [ref=e14] [cursor=pointer]:
          - /url: /signup
  - generic [ref=e18]:
    - generic [ref=e19]:
      - generic [ref=e20]: v1.0 Now Available
      - heading "Don't just monitor your models. Understand them." [level=1] [ref=e24]
      - paragraph [ref=e25]: High-fidelity observability for production AI. Detect drift, debug issues, and automate remediation — all in one platform.
      - generic [ref=e26]:
        - link "Start Free" [ref=e27] [cursor=pointer]:
          - /url: /signup
          - text: Start Free
          - img [ref=e28]
        - link "View Demo" [ref=e30] [cursor=pointer]:
          - /url: "#demo"
      - generic [ref=e31]:
        - generic [ref=e32]:
          - img [ref=e33]
          - generic [ref=e36]: Open Source SDK
        - generic [ref=e37]: SOC2 Compliant
        - generic [ref=e38]: Enterprise Ready
    - generic [ref=e39]:
      - generic [ref=e40]:
        - generic [ref=e45]: bash
        - generic [ref=e46]:
          - paragraph [ref=e47]: $ pip install darpan-sdk
          - paragraph [ref=e48]: Installing darpan-sdk...
          - paragraph [ref=e49]: $ python -c "import darpan; darpan.init()"
          - paragraph [ref=e50]: ✓ Darpan initialized
          - paragraph [ref=e51]: $ python app.py
          - paragraph [ref=e53]: Monitoring models...
      - generic [ref=e54]:
        - generic [ref=e55]:
          - generic [ref=e56]: Live Metrics
          - generic [ref=e61]: Healthy
        - generic [ref=e62]:
          - generic [ref=e63]:
            - generic [ref=e64]: "12"
            - generic [ref=e65]: Active Models
          - generic [ref=e66]:
            - generic [ref=e67]: "0.02"
            - generic [ref=e68]: Avg Drift
          - generic [ref=e69]:
            - generic [ref=e70]: 45ms
            - generic [ref=e71]: Latency (p95)
          - generic [ref=e72]:
            - generic [ref=e73]: "0"
            - generic [ref=e74]: Alerts
  - generic [ref=e76]:
    - generic [ref=e77]:
      - heading "Everything you need for ML observability" [level=2] [ref=e78]
      - paragraph [ref=e79]: From drift detection to automated remediation — Darpan provides enterprise-grade observability without the enterprise complexity.
    - generic [ref=e80]:
      - generic [ref=e81]:
        - img [ref=e83]
        - heading "Real-time Drift Detection" [level=3] [ref=e85]
        - paragraph [ref=e86]: Monitor data distribution changes with PSI, KL divergence, and KS tests. Get alerts before issues impact production.
      - generic [ref=e87]:
        - img [ref=e89]
        - heading "LLM Quality Monitoring" [level=3] [ref=e99]
        - paragraph [ref=e100]: Track cost, latency, and quality with LLM-as-judge. Monitor RAG systems and multi-agent architectures.
      - generic [ref=e101]:
        - img [ref=e103]
        - heading "Automated Remediation" [level=3] [ref=e105]
        - paragraph [ref=e106]: Closed-loop platform that triggers GitHub Actions or Kubernetes rollbacks when drift is detected.
      - generic [ref=e107]:
        - img [ref=e109]
        - heading "Edge PII Scrubbing" [level=3] [ref=e111]
        - paragraph [ref=e112]: SOC2 & GDPR compliant. All PII is filtered locally in the SDK before data leaves your infrastructure.
      - generic [ref=e113]:
        - img [ref=e115]
        - heading "Zero-Config SDK" [level=3] [ref=e117]
        - paragraph [ref=e118]: One-line init() automatically instruments sklearn, PyTorch, and OpenAI. No code changes required.
      - generic [ref=e119]:
        - img [ref=e121]
        - heading "OpenTelemetry Native" [level=3] [ref=e123]
        - paragraph [ref=e124]: Full OTel integration with semantic conventions. No vendor lock-in — works with any OTel backend.
  - generic [ref=e126]:
    - heading "Ready to observability?" [level=2] [ref=e127]
    - paragraph [ref=e128]: Start free, scale as you grow. No credit card required.
    - generic [ref=e129]:
      - link "Get Started Free" [ref=e130] [cursor=pointer]:
        - /url: /signup
        - text: Get Started Free
        - img [ref=e131]
      - link "Talk to Sales" [ref=e133] [cursor=pointer]:
        - /url: "#contact"
  - contentinfo [ref=e134]:
    - generic [ref=e136]:
      - generic [ref=e139]: Darpan
      - paragraph [ref=e140]: © 2024 Darpan. Open source under MIT license.
      - generic [ref=e141]:
        - link "Privacy" [ref=e142] [cursor=pointer]:
          - /url: "#"
        - link "Terms" [ref=e143] [cursor=pointer]:
          - /url: "#"
        - link "Status" [ref=e144] [cursor=pointer]:
          - /url: "#"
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
     |                     ^ Error: page.goto: Test timeout of 30000ms exceeded.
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
# Darpan Landing Page Redesign - Design Spec

**Date:** 2026-05-30
**Status:** Approved
**Author:** OpenCode

---

## Overview

Complete redesign of the Darpan landing page (`/`) from scratch. Replaces the current inline implementation with a modern, glassmorphic design using a monochrome + neon mint accent color system.

## Design System

### Color Palette

| Role | Color | Value | Usage |
|------|-------|-------|-------|
| Background | Zinc 950 | `#09090b` | Page background |
| Surface | White 5% | `rgba(255,255,255,0.05)` | Glass panels |
| Border | White 10% | `rgba(255,255,255,0.1)` | Glass borders |
| Text Primary | Zinc 50 | `#fafafa` | Headlines |
| Text Secondary | Zinc 400 | `#a1a1aa` | Body copy |
| Accent | Emerald 400 | `#34d399` | CTAs, highlights, status |
| Accent Glow | Emerald 400 @15% | `rgba(52,211,153,0.15)` | Glow effects |

### Typography

- **Headings:** Inter (700 weight, tight tracking)
- **Body:** Inter (400 weight, normal tracking)
- **Code:** Geist Mono

### Glass Effects

- `backdrop-blur-xl` (24px blur)
- `bg-white/5` (semi-transparent white)
- `border border-white/10` (subtle white borders)
- Gradient orbs: Large blurred circles at 5-10% opacity

### Animations

- **Framework:** Framer Motion
- **Scroll reveals:** Fade-in + slide-up on viewport entry
- **Hover effects:** Subtle lift (`translateY(-2px)`) + glow
- **Staggered entries:** 30-50ms delay between items
- **Count-up numbers:** Animated stats on scroll

---

## Page Structure

### Navigation (Sticky Header)

- Glassmorphic header (`backdrop-blur-xl bg-white/5`)
- Logo (left) + nav links (center) + CTA button (right)
- Anchor links to each section
- CTA: `bg-emerald-400 text-black` (high contrast)

### Section 1: Hero

**Content:**
- Headline: "Catch drift before it catches you" (64px, bold, white)
- Subheadline: "Darpan monitors your ML models in real-time, detecting anomalies before they impact your business." (18px, zinc-400)
- CTAs: "Start Free Trial" (primary) + "View Demo" (ghost)

**Visual:**
- Two gradient orbs (mint + white) with `blur-[120px]`
- Glassmorphic dashboard preview card with 3 static metric cards (mock data, not live)
- Framer Motion fade-in + slide-up on load

### Section 2: Logo Cloud

**Content:**
- Label: "Trusted by teams building the future of AI" (14px, uppercase, tracking-widest)
- Logos: Stripe, OpenAI, Anthropic, Vercel, LangChain, Databricks, Weights & Biases, Cohere

**Visual:**
- CSS animation: infinite horizontal scroll (30s loop, linear timing)
- Grayscale logos at 40% opacity, hover to 70%
- Subtle gradient dividers

### Section 3: Features Grid

**Content:**
- Title: "Everything you need to monitor ML models"
- 6 features:
  1. Drift Detection - "Catch data before it breaks your models"
  2. Real-Time Alerts - "Get notified instantly when models degrade"
  3. Auto-Remediation - "Fix issues before they impact your users"
  4. Model Health - "Track model performance over time"
  5. What-If Sandbox - "Test scenarios without risk"
  6. Governance & Audit - "Complete audit trail for compliance"

**Visual:**
- 3x2 grid (responsive: 1 col mobile, 2 col tablet, 3 col desktop)
- Each card: Glassmorphic (`bg-white/5 backdrop-blur-xl border border-white/10`)
- Icon: 48px, mint accent
- Hover: `translateY(-2px)` + glow effect
- Staggered Framer Motion reveal

### Section 4: How It Works

**Content:**
- Title: "Get started in 3 steps"
- Steps:
  1. Connect Your Models - "pip install darpan-sdk and pass your predictions"
  2. Configure Thresholds - "Set mirror limits for drift scores and alert channels"
  3. Monitor & Alert - "Watch your models in real-time"

**Visual:**
- 3-step horizontal flow with connecting dashed line (mint accent)
- Number circles (mint bg) + title + description
- Glassmorphic terminal with copyable code below
- Code: Geist Mono, Python syntax (pip install + darpan commands)
- Steps reveal sequentially on scroll

### Section 5: Live Demo Preview

**Content:**
- Title: "See Darpan in action"
- CTA: "Try Live Demo →" (links to sandbox page)

**Visual:**
- Fake browser chrome with 3 dots (red/yellow/green)
- Dashboard mockup with 3 model cards + mini chart
- Model cards show status indicators (green/yellow/red dots)
- Chart: Animated line with mint accent
- Parallax: Dashboard tilts slightly on mouse move (subtle 3D)

### Section 6: Pricing

**Content:**
- Title: "Simple, transparent pricing"
- 3 tiers:
  1. Open Source - $0 forever - 3 models, basic drift, community support
  2. Pro (Most Popular) - $49/mo per model - Unlimited, advanced alerts, priority support
  3. Enterprise - Custom pricing - Unlimited, custom rules, SLA, dedicated support

**Visual:**
- 3 pricing cards
- Pro card: Slightly larger, mint border glow, "Most Popular" badge
- Each card: Glassmorphic background
- Price: Large (48px), bold
- Features: Checkmark list with mint accents
- CTA: Primary (mint) for Pro, Secondary (ghost) for others

### Section 7: Testimonials

**Content:**
- Title: "Loved by ML teams worldwide"
- 3 testimonials:
  1. "Darpan caught a drift that our old tool missed." - Sarah Chen, Stripe
  2. "We caught drift 3 weeks before it hit prod. Saved us $2M." - James Park, Anthropic
  3. "The best ML observability tool I've used." - Priya Singh, W&B

**Visual:**
- 3 testimonial cards in a row
- Quote: 16px, italic, text-zinc-300
- Author: Avatar circle (initials) + name + company
- Cards: Glassmorphic with subtle left border (mint)
- Star rating: 5 mint stars above quote
- Responsive: Stack vertically on mobile

### Section 8: Integrations

**Content:**
- Title: "Works with your stack"
- 12 integrations: Prometheus, Grafana, Slack, PagerDuty, AWS, GCP, Azure, MLflow, W&B, Databricks, Hugging Face, Custom API
- Link: "+20 more integrations →"

**Visual:**
- 4x3 grid of integration cards
- Each card: Logo + name, glassmorphic background
- Cards: Small (80x80), centered content
- Hover: Scale up slightly, show border glow
- Monochrome logos, mint accent on hover

### Section 9: Stats/Numbers

**Content:**
- 10K+ Models Monitored
- 2.5M Predictions Analyzed
- 99.9% Uptime Guaranteed

**Visual:**
- 3 stat cards in a row
- Number: Large (56px), bold, mint accent
- Label: 14px, text-zinc-400
- Animation: Count-up effect on scroll into view
- Cards: Minimal glass effect, clean

### Section 10: Final CTA

**Content:**
- Headline: "Ready to catch drift before it catches you?"
- Subheadline: "Start monitoring your models in minutes. No credit card required."
- CTA: "Start Free Trial →"

**Visual:**
- Centered layout, max-width 600px
- Headline: 36px, font-bold, white
- Subheadline: 16px, text-zinc-400
- CTA: Large mint button, arrow icon
- Background: Two gradient orbs (mint + white)

### Section 11: Footer

**Content:**
- Logo + tagline: "ML observability that mirrors your model's true state."
- 4 link columns: Product, Company, Legal, Connect
- Copyright: "© 2026 Darpan. Built with 🪞 in India."

**Visual:**
- 4-column layout (responsive: stack on mobile)
- Logo + tagline on left
- Link columns with hover (mint accent)
- Divider line (white/10)
- Minimal glass effect

---

## Responsive Breakpoints

| Breakpoint | Width | Layout Changes |
|------------|-------|----------------|
| Mobile | < 640px | Single column, stacked sections |
| Tablet | 640-1024px | 2-column grids, condensed spacing |
| Desktop | > 1024px | Full 3-column grids, side-by-side layouts |

## Accessibility

- All interactive elements have focus rings
- Color contrast meets WCAG AA (4.5:1 for text)
- Keyboard navigation support
- Screen reader labels for icons
- Reduced motion support via `prefers-reduced-motion`

## Files to Create/Modify

### New Components (`components/landing/`)

1. `header.tsx` - Sticky glassmorphic navigation
2. `hero.tsx` - Hero section with gradient orbs
3. `logo-cloud.tsx` - Infinite scroll logo marquee
4. `features.tsx` - 3x2 feature grid
5. `how-it-works.tsx` - 3-step process
6. `live-demo.tsx` - Browser mockup with dashboard
7. `pricing.tsx` - 3-tier pricing cards
8. `testimonials.tsx` - 3-card testimonial grid
9. `integrations.tsx` - 4x3 integration grid
10. `stats.tsx` - Animated counter stats
11. `final-cta.tsx` - Bottom call-to-action
12. `footer.tsx` - 4-column footer

### Modified Files

1. `app/page.tsx` - Replace inline implementation with component imports
2. `app/globals.css` - Add glassmorphic utilities, gradient orb styles
3. `tailwind.config.ts` - Add custom animations (if needed)

### Deleted Files

- `app/landing/page.tsx` - Remove duplicate landing page
- `components/landing/*.tsx` (existing) - Remove orphaned components

---

## Success Metrics

- [ ] All 11 sections render correctly
- [ ] Responsive on mobile (375px), tablet (768px), desktop (1440px)
- [ ] Glassmorphic effects work (backdrop-blur, transparency)
- [ ] Gradient orbs render with proper blur
- [ ] Framer Motion animations trigger on scroll
- [ ] CTA buttons have proper hover states
- [ ] Dark mode works correctly
- [ ] Accessibility: keyboard nav, focus rings, screen reader labels
- [ ] Page loads in < 3s on 3G
- [ ] No layout shift (CLS < 0.1)

# Darpan Landing Page CRO Redesign — Design Spec

**Date:** 2026-05-31
**Status:** Approved
**Author:** OpenCode

---

## Overview

Conversion rate optimization overhaul of the Darpan landing page (`/`). Applies CRO best practices (7 strategies from 1,500+ landing page analysis, 5 pillars of premium pages, UI/UX principles) to the existing glassmorphic design system.

## Core Strategies Applied

| Strategy | How Applied |
|----------|------------|
| 5-Second Rule (Above the Fold) | Benefit headline + USP subheadline + social proof strip above fold + FUD reduction under CTA |
| Emotional Copy (Problem-Agitate-Solve) | All copy rewritten with PAS framework — pain point → agitation → solution |
| Structured Long Page | 9 sections (reduced from 11), logical sales flow: hook → proof → problem → solution → how → pricing → close |
| Scannability | Headlines tell the full story, bullet points, bold problem statements, short paragraphs |
| Verifiable Social Proof | Wall of Love with quotes + photos + verifiable source badges |
| Visual Hierarchy | Single CTA per section, contrast in font size/weight/color, scannable headings |
| Simplicity Over Creativity | Standard web layout patterns, Jacob's Law, no unconventional structures |

## Design Changes from Previous Version

| Element | Previous | New |
|---------|----------|-----|
| Sections | 11 | 9 (removed Live Demo, Integrations as standalone) |
| Hero headline | "Catch drift before it catches you" | "Stop chasing model drift. Start predicting it." |
| Hero social proof | None | Logo strip with names above headline |
| FUD reduction | None | "Free forever tier · No credit card · 5-min setup" under CTAs |
| Logo Cloud | Infinite scroll, no context | 3×2 grid with quote snippets |
| Features | Feature-name + description | Problem-Agitate-Solve framework per card |
| Testimonials | Cards with initials + stars | Wall of Love, all visible, verifiable source badges |
| Pricing | No annual savings shown | Annual pricing highlighted (+ save 20%) |
| Emojis | 🪞 in footer | Removed all emojis |
| Typography | Default Inter spacing | Letter-spacing -2%, line-height 110-120%, Rule of 8s |

## Page Structure

```
[Sticky Glass Header] — Logo | Features | Pricing | Docs | Start Free Trial

1. HERO
   - Logo strip: "Trusted by Stripe · Anthropic · W&B" (above headline)
   - Headline: "Stop chasing model drift. Start predicting it."
   - PAS subheadline: "Every minute you spend firefighting..."
   - CTAs: "Start Free Trial" (primary) + "View Demo" (ghost)
   - FUD: "Free forever tier · No credit card · 5-min setup"
   - Dashboard preview: glass card with 3 metric boxes

2. LOGO CLOUD (Social Proof)
   - Headline: "Trusted by teams shipping ML at scale"
   - 6 logo cards in 3×2 grid with company + quote snippet + author

3. FEATURES (Problem → Solution)
   - Headline: "You shouldn't have to chase every broken model"
   - 6 cards in 3×2 grid
   - Each card: Lucide icon → Problem (italic, top) → Agitate (muted, middle) → Solve (mint, bottom)

4. HOW IT WORKS
   - Headline: "From signup to insight in 5 minutes"
   - 3 step cards connected by dashed mint line
   - Step 1: Connect (pip install darpan-sdk)
   - Step 2: Set limits (one-click thresholds, alert channels)
   - Step 3: Ship confidently (real-time Reflection Score)
   - Bottom: "5 minutes total" tagline

5. TESTIMONIALS (Wall of Love)
   - Headline: "Loved by ML teams shipping at scale"
   - 3 cards always visible (no carousel)
   - Each: avatar initials → quote → name + title + company → stars → "Verified" source badge

6. PRICING
   - Headline: "Simple, transparent pricing"
   - 3 tiers: Open Source ($0), Pro ($49/mo + $470/yr, save 20%), Enterprise (Custom)
   - Pro card elevated with mint border glow + "Most Popular" badge
   - Annual savings highlighted inline

7. STATS
   - 10,000+ Models Monitored / 2.5M Predictions/Day / 99.9% Uptime SLA
   - Count-up animation on scroll, meaningful subtext below each

8. FINAL CTA
   - Headline: "Don't let drift catch you off guard"
   - PAS emotional hook: opportunity cost framing
   - CTA: "Start Free Trial →" with FUD reduction below
   - Two gradient orbs behind

9. FOOTER
   - 4 columns: Product, Company, Legal, Connect
   - Copyright: "© 2026 Darpan. All rights reserved."
   - No emojis
```

## Removed Sections

- **Live Demo**: Dashboard preview moved into hero section (more impact above the fold)
- **Integrations**: Low standalone conversion value; logos already shown in hero + logo cloud

## Copywriting Framework (PAS)

Every piece of copy follows Problem-Agitate-Solve:

| Element | Problem | Agitate | Solve |
|---------|---------|---------|-------|
| Hero subheadline | "Every minute you spend firefighting..." | "...is a minute your competitors are shipping." | "Darpan catches anomalies before they cost you." |
| Features (each card) | "Drift happens silently" | "By the time you notice, your users already felt it." | "Darpan detects drift before it hits production." |
| Final CTA | "How much longer can you afford to fly blind?" | (implied urgency) | "Start Free Trial →" |

## Visual Changes

### Typography
- Heading font-size max: 56px (was 64px)
- Body: 18px
- Letter-spacing: -2% on headings
- Line-height: 110% headings, 120% body
- Font scale capped at 6 sizes max

### Color Palette (unchanged from previous spec)
- Background: #09090b (zinc-950)
- Surface glass: rgba(255,255,255,0.05)
- Border: rgba(255,255,255,0.1)
- Text primary: #fafafa (zinc-50)
- Text secondary: #a1a1aa (zinc-400)
- Accent: #34d399 (emerald-400)
- Accent glow: rgba(52,211,153,0.15)

### Spacing
- All spacing in increments of 8px (Rule of 8s)
- Section padding: 96px (py-24)
- Card padding: 24px (p-6)
- Grid gaps: 24px (gap-6)

### Icons
- Lucide React SVG icons throughout
- No emojis as icons anywhere
- Consistent stroke width

### Buttons
- Primary CTA: bg-emerald-400, text-black, padding width 2x height
- Secondary/ghost: border border-white/20, text-white, hover:bg-white/5
- States: default, hover, active/pressed, disabled

### Testimonials
- Verifiable source badge ("Verified" or "G2 Review")
- Person photo area (initials avatar) + name + title + company
- All 3 visible — no carousel

## Files to Modify

### Components (`components/landing/`)
1. `hero.tsx` — Add logo strip, rewrite headline/subheadline with PAS, add FUD reduction
2. `logo-cloud.tsx` — Replace marquee with grid + quote snippets
3. `features.tsx` — Rewrite with PAS framework per card
4. `how-it-works.tsx` — Rewrite copy, remove code terminal visual
5. `testimonials.tsx` — Wall of Love layout, add source badges
6. `pricing.tsx` — Add annual pricing, enhanced Pro card
7. `stats.tsx` — Minimal changes (add context subtext)
8. `final-cta.tsx` — Rewrite copy with PAS framework
9. `footer.tsx` — Remove emojis, clean copy

### Layout
10. `app/page.tsx` — Remove LiveDemo and Integrations imports

### No Changes Needed
- `globals.css` — Glass utilities already exist
- `header.tsx` — No structural changes

## Success Metrics

- [ ] Hero communicates dream outcome in under 5 seconds
- [ ] Social proof visible above the fold (logo strip)
- [ ] FUD reduction below CTA visible on load
- [ ] All copy follows Problem-Agitate-Solve framework
- [ ] No emojis used as icons anywhere
- [ ] Typography tightened (letter-spacing -2%, line-height 110-120%)
- [ ] Spacing follows Rule of 8s
- [ ] Testimonials: all 3 visible, verifiable source badges
- [ ] Pricing shows annual savings
- [ ] Build passes (0 errors)
- [ ] Lint passes (0 warnings)

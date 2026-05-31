# LLM Workflow Pages Redesign - Design Spec

**Date:** 2026-05-31
**Status:** Draft
**Author:** OpenCode

---

## Overview

Redesign three LLM workflow pages (`/llm`, `/eval`, `/prompts`) to use the glassmorphic design system and sidebar layout. All three are feature-complete on the old design system. Move them into the existing `(dashboard-pages)` route group.

## Route Restructure

Move into existing `(dashboard-pages)` route group. URLs unchanged.

| Current | New Location |
|---|---|
| `app/llm/page.tsx` | `app/(dashboard-pages)/llm/page.tsx` |
| `app/eval/page.tsx` | `app/(dashboard-pages)/eval/page.tsx` |
| `app/prompts/page.tsx` | `app/(dashboard-pages)/prompts/page.tsx` |

## Design System

Same as established: zinc-950 background, `glass` utility, emerald-400 accent, border-white/10, skeleton loaders, status colors (emerald/amber/rose).

## Page Designs

### 1. `/llm` — LLM Monitoring

**Current:** 279 lines, old design, uses shadcn Tabs + MetricCard. Has model selector, time window, cost/latency/tokens MetricCards, quality scores, log table.

**Changes needed:**
- Replace shadcn Tabs with glass pill-style tab bar
- Replace old MetricCard usage — the component is already shared, just verify glass styling
- Replace old header with glass hero + MirrorRing score
- Replace old select dropdowns with glass-styled selects
- Replace log table with glass cards
- Add loading skeletons
- Replace spinner with glass skeleton pattern

### 2. `/eval` — Evaluation Runner

**Current:** 311 lines, old design, uses shadcn Tabs + Card + Button + Textarea + Input. Has evaluation runner form, metrics display, dataset management.

**Changes needed:**
- Replace shadcn components with glass equivalents
- Glass card for the eval form
- Glass tabs for navigation
- Glass-styled inputs and textareas
- Glass-styled buttons (emerald CTA, ghost variants)
- Results displayed in glass panels
- Loading skeletons

### 3. `/prompts` — Prompt Registry

**Current:** 369 lines, old design, uses shadcn Tabs + Card + Badge + Button + Input + Textarea. Full CRUD with versioning, diff viewer.

**Changes needed:**
- Replace shadcn components with glass equivalents
- Glass card for the prompt list sidebar
- Glass card for prompt detail view
- Glass tabs for versions/diff/editor
- Glass-styled inputs and textareas
- Badge styling with glass/status colors
- Loading skeletons

## Shared Patterns

All three pages follow the same migration pattern:
1. Replace shadcn `Card` → glass div with `glass rounded-xl p-6`
2. Replace shadcn `Button` → native button with glass/emerald styles
3. Replace shadcn `Input` / `Textarea` → native input with glass border styles
4. Replace shadcn `Badge` → span with status color classes
5. Replace shadcn `Tabs` → custom tab state or reuse `DashboardTabs` if applicable
6. Replace old spinner → glass skeleton pattern
7. Keep all business logic unchanged (state, effects, API calls)

## Files

```
CREATE:
app/(dashboard-pages)/llm/page.tsx       — rewritten LLM page
app/(dashboard-pages)/eval/page.tsx      — rewritten eval page
app/(dashboard-pages)/prompts/page.tsx   — rewritten prompts page

REMOVE:
app/llm/page.tsx
app/eval/page.tsx
app/prompts/page.tsx
```

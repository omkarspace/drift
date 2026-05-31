# Darpan Dashboard Redesign - Design Spec

**Date:** 2026-05-30
**Status:** Approved
**Author:** OpenCode

---

## Overview

Complete redesign of the Darpan dashboard (`/dashboard`) from scratch. Replaces the current fragmented implementation with a cohesive, glassmorphic dashboard that follows the design system established in the landing page redesign.

## Design Principles

1. **Anticipation over information** - Don't just show data; tell the user what it means and what to do next
2. **Unique metrics** - Proprietary composite scores (Reflection Score, Mirror Differential) create emotional investment
3. **Sidebar as spine** - Persistent navigation with logical grouping and active state indicators
4. **"Would I screenshot this?"** - Every view must pass the gut check before shipping
5. **Mobile-first data storytelling** - Responsive grids, touch-friendly targets, shareable insights
6. **AI integration** - Natural language query layer alongside data ("Why did this spike?")
7. **Micro-interactions** - Optimistic UI, subtle animations, meaningful motion

## Design System

### Color Palette (inherited from landing page)

| Role | Value | Usage |
|------|-------|-------|
| Background | `#09090b` (zinc-950) | Dashboard background |
| Surface Glass | `rgba(255,255,255,0.05)` | Cards, panels |
| Glass Border | `rgba(255,255,255,0.1)` | Card borders |
| Text Primary | `#fafafa` (zinc-50) | Headlines, values |
| Text Secondary | `#a1a1aa` (zinc-400) | Labels, descriptions |
| Accent Healthy | `#34d399` (emerald-400) | Good status, primary CTA |
| Accent Warning | `#fbbf24` (amber-400) | Warning, attention needed |
| Accent Critical | `#f43f5e` (rose-500) | Critical alerts, errors |

### Typography

- **Values/Numbers**: Inter 700 (tabular figures for alignment)
- **Labels**: Inter 400, 13-14px
- **Titles**: Inter 600, 16-20px
- **Code/Metrics**: Geist Mono

### Glass Effects

- `@utility glass` from globals.css (backdrop-blur-xl, semi-transparent)
- Status-colored left borders on cards (emerald/amber/rose)
- Gradient orbs behind hero elements (subtle, 3-5% opacity)

---

## Page Structure

### Layout

```
┌──────────────────────────────────────────────────────┐
│ ┌────────┐ ┌───────────────────────────────────────┐ │
│ │        │ │  Mirror Pulse (hero card)             │ │
│ │ SIDE-  │ ├───────────────────────────────────────┤ │
│ │ BAR    │ │  KPI Grid (3-column)                  │ │
│ │        │ ├───────────────────────────────────────┤ │
│ │        │ │  Pill Tabs [Overview] [Drift] ...     │ │
│ │        │ ├───────────────────────────────────────┤ │
│ │        │ │  Tab Content Area                     │ │
│ │        │ │                                       │ │
│ │        │ │                                       │ │
│ └────────┘ └───────────────────────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

### Sidebar

**Structure:**
- Collapsible: 64px (icon-only) / 240px (full)
- Fixed position, full viewport height
- Glass background: `bg-zinc-950/60 backdrop-blur-xl`

**Sections (top to bottom):**
1. Darpan logo + "Darpan" text (collapsed: logo only)
2. Active model dropdown selector
3. Navigation groups:
   - **Monitor**: Dashboard, Drift, Health
   - **Analyze**: Models, LLM, Eval, Prompts
   - **Manage**: Alerts, Governance, Settings
4. Workspace switcher
5. User avatar + name

**Navigation:**
- Each item: icon (24px) + label (full mode only)
- Active state: emerald left border bar + brighter text
- Hover: subtle glass lift
- Collapse toggle button at bottom

### Mirror Pulse (Hero Card)

**Purpose:** The "would I screenshot this?" moment. Single card that tells the user everything they need to know at a glance.

**Layout:**
```
┌────────────────────────────────────────────────────────┐
│  Mirror Pulse                                  12:30  │
│  ──────────────────────────────────────────────────    │
│                                                        │
│  ┌──────────┐  Your models are healthy.               │
│  │  🪞      │  No drift detected across               │
│  │  ╭─────╮ │  all 12 active models.                  │
│  │  │ 88  │ │                                          │
│  │  ╰─────╯ │  ● 12 models monitored                  │
│  │Reflection│  ● 0 distortions active                 │
│  │  Score   │  ● Last check: 2 min ago                │
│  └──────────┘                                          │
│                                                        │
│  ┌────────────────────────────────────────────────┐    │
│  │  Ask AI about your models...                   │    │
│  └────────────────────────────────────────────────┘    │
└────────────────────────────────────────────────────────┘
```

**Components:**
- Mirror Ring: SVG ring (0-100) with gradient stroke, color varies by score range
- Score: Large bold number (48px) next to ring
- Status label: Dynamic text based on score range (healthy/warning/critical)
- Anticipatory message: Natural language summary of what's happening
- Stats row: 3 small stat pills below the message
- AI input: Text input that opens inline chat panel

**Score ranges:**
- 80-100: Emerald (healthy) - "Your models are healthy"
- 50-79: Amber (warning) - "Some models need attention"  
- 0-49: Rose (critical) - "Action required"

### KPI Grid

**Purpose:** Key metrics at a glance with trend context.

**Layout:**
```
┌──────────────────┐ ┌──────────────────┐ ┌──────────────┐
│ Mirror           │ │ Distortion       │ │ Auto-        │
│ Differential     │ │ Alerts           │ │ Remediations │
│                  │ │                  │ │              │
│ 0.023            │ │ 3 active         │ │ 12 this week │
│ ━━━━━━━━━        │ │ ⚠ 1 critical    │ │ ✓ 100% rate  │
│ within limit     │ │ 2 warnings       │ │              │
│                  │ │                  │ │              │
│ ● -2% yesterday  │ │ ● +1 yesterday   │ │ ● +3 yes-   │
│                  │ │                  │ │   terday     │
└──────────────────┘ └──────────────────┘ └──────────────┘
```

**Components:**
- 3 glass cards in responsive grid (1 col mobile, 2 col tablet, 3 col desktop)
- Each card: Metric name (small, muted), Primary value (large, bold), Status indicator bar, Trend context (delta + direction)
- Left border colored by status (emerald/amber/rose)
- Sparkline on hover (optional - small chart overlay, can be deferred)
- Count-up animation on mount

**Metrics displayed:**
1. **Mirror Differential** - Composite drift score (0-1 scale, lower is better)
2. **Distortion Alerts** - Count of active alerts by severity
3. **Auto-Remediations** - Number of automated fixes this period + success rate

### Tab System

**Purpose:** Deep-dive into specific areas without leaving the dashboard.

**Tabs (pill-style, glass background):**
1. **Overview** - Model cards with mini Mirror Rings, Reflection Timeline
2. **Drift** - Drift score timeline, per-feature breakdown, alert history
3. **Performance** - Latency/throughput graphs, confusion matrix, feature attribution
4. **Data Quality** - Missing values, distribution shifts, slice dashboard
5. **Governance** - Audit log table (searchable, sortable, filterable)

**Tab behavior:**
- Sticky below the KPI grid when scrolling
- Active tab: emerald underline + bolder text
- Click switches content panel below
- Each tab has AI insight summary at top ("3 models showed drift in the last hour")

### Overview Tab Content

**Layout:**
- 4 model cards in a 2x2 grid
- Each card: Model name, mini Mirror Ring, status indicator, last checked timestamp
- Below cards: Reflection Timeline (line chart, 7-day default)
- Action Queue panel (right side, scrollable)

### Interaction Elements

**Popovers:** For display settings, model selection, time range picker (non-blocking)
**Modals:** For creating alert rules, configuring thresholds (complex tasks)
**Toasts:** For confirmations, success/error notifications (auto-dismiss 3-5s)
**AI Chat:** Slide-in panel from right, maintains conversation context, "Ask AI about your models..."

---

## Data Layer

### Current Problem

4 conflicting data sources:
1. Direct Prometheus fetches in page.tsx
2. Raw fetch() to localhost:8000 in components
3. APIClient class (lib/api.ts) - well-structured but underused
4. Hardcoded mock data

### Solution: Unified Hooks Layer

**Architecture:**
```
Dashboard Page
  └─ useReflectionScore() ────┐
  └─ useModelHealth() ────────┤
  └─ useMirrorDifferential() ─┤── APIClient (lib/api.ts) ── FastAPI Backend
  └─ useActionQueue() ────────┘
  └─ useRecentAlerts() ───────┘
```

**Hook contract:**
```typescript
interface UseDataResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  refetch: () => void;
}
```

**Data patterns:**
- Auto-refetch intervals: 15-60s depending on metric volatility
- Loading state: Skeleton shimmer (not blank)
- Error state: Inline retry button + "Failed to load" message
- Empty state: Helpful message with action ("Connect your first model")

### Components to Replace

| Old Component | New Component | Change |
|---------------|---------------|--------|
| DashboardTabs (passes `metrics={{}}`) | DashboardTabs (receives data from hooks) | Fix empty metrics bug |
| MetricCard (bg-card) | MetricCard (glass + status borders) | Style + data binding |
| AnimatedMetricCard | Merged into MetricCard | Consolidation |
| PremiumCard | PremiumCard (glass + gradient, works without "premium" label) | Style + rename |
| MirrorRing + ModelHealthRing + inline SVG | Single MirrorRing component | Consolidation |
| AINarrator (fake) | AINarrator (real API + fallback mock) | Data integration |
| WeeklyRecapCard (stale copy) | WeeklyRecapCard (dynamic data, fresh copy) | Data + content |
| TimeRangePicker (unused) | TimeRangePicker (wired to data hooks) | Activate |
| DashboardTOC (unused) | DashboardTOC (wired to sections) | Activate |
| TabNavigation (unused) | Integrated into DashboardTabs | Consolidation |

---

## Responsive Behavior

| Breakpoint | Layout |
|------------|--------|
| < 768px | Sidebar collapsed (icon-only), single column KPIs, stacked tabs |
| 768-1024px | Sidebar collapsed, 2-column KPIs, scrollable tabs |
| > 1024px | Sidebar full, 3-column KPIs, pill tabs |

---

## Micro-Interactions

1. **Page load**: Mirror Ring animates from 0 to score (1s ease-out), KPIs count up
2. **Tab switch**: Content crossfades (200ms), active tab underline slides
3. **Sidebar collapse**: Smooth width transition (300ms), icons shift
4. **Hover on cards**: Subtle lift (translateY(-2px)) + border glow (0.3s ease)
5. **Optimistic UI**: Action queue items dismiss instantly, toast shows "Undo" option
6. **AI chat**: Panel slides in from right (300ms ease-out), subtle backdrop blur behind
7. **Refresh indicator**: Gentle pulse on Mirror Ring when data refreshes

---

## Files to Create/Modify

### New Files
- `components/dashboard/layout.tsx` - Dashboard shell (sidebar + content area)
- `components/dashboard/sidebar.tsx` - Collapsible glass sidebar
- `components/dashboard/mirror-pulse.tsx` - Hero card with Mirror Ring
- `components/dashboard/kpi-grid.tsx` - 3-column KPI cards
- `components/dashboard/ai-chat.tsx` - AI insight slide-in panel
- `components/dashboard/data-overview.tsx` - Overview tab content
- `components/dashboard/data-drift.tsx` - Drift tab content
- `components/dashboard/data-performance.tsx` - Performance tab content
- `components/dashboard/data-quality.tsx` - Data quality tab content
- `components/dashboard/data-governance.tsx` - Governance tab content
- `hooks/use-reflection-score.ts` - Data hook
- `hooks/use-model-health.ts` - Data hook
- `hooks/use-mirror-differential.ts` - Data hook
- `hooks/use-action-queue.ts` - Data hook
- `hooks/use-recent-alerts.ts` - Data hook

### Modified Files
- `app/dashboard/page.tsx` - New dashboard page
- `app/dashboard/layout.tsx` - Dashboard layout with sidebar
- `components/dashboard/MirrorRing.tsx` - Consolidated single ring component
- `components/dashboard/MetricCard.tsx` - Glass style + data binding
- `components/dashboard/DashboardTabs.tsx` - Fix empty metrics bug
- `components/dashboard/WeeklyRecapCard.tsx` - Dynamic data
- `components/dashboard/TimeRangePicker.tsx` - Wire to hooks
- `components/dashboard/DashboardTOC.tsx` - Wire to sections
- `components/dashboard/AINarrator.tsx` - Real API integration
- `lib/api.ts` - Add dashboard-specific methods

### Deleted Files
- `components/dashboard/AnimatedMetricCard.tsx` (merged into MetricCard)
- `components/dashboard/PremiumCard.tsx` (replaced by styled MetricCard)
- `components/dashboard/ModelHealthScore.tsx` (duplicate SVG ring)
- `components/dashboard/ModelHealthRing.tsx` (duplicate SVG ring)
- `components/dashboard/TabNavigation.tsx` (consolidated into DashboardTabs)

---

## Success Metrics

- [ ] Dashboard loads with real data (no empty metrics)
- [ ] All components use `@utility glass` consistently
- [ ] Sidebar collapses/expands smoothly
- [ ] Mirror Pulse shows Reflection Score with animated ring
- [ ] KPI grid shows 3 metrics with trends
- [ ] Tabs switch with crossfade animation
- [ ] AI chat panel opens/closes smoothly
- [ ] Loading skeleton shows during data fetch
- [ ] Error states show inline retry buttons
- [ ] Responsive on mobile, tablet, desktop
- [ ] No orphaned or duplicate components

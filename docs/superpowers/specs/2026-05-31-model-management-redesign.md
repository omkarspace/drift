# Model Management Pages Redesign - Design Spec

**Date:** 2026-05-31
**Status:** Approved
**Author:** OpenCode

---

## Overview

Redesign the three model management pages (`/models`, `/drift`, `/health`) to use the glassmorphic design system, sidebar layout, and data-driven patterns established in the dashboard redesign. All three are currently on the old design system and lack the DashboardLayout sidebar.

## Route Restructure

Use a Next.js route group `(dashboard-pages)` at `app/(dashboard-pages)/` to share a single layout without changing any URLs. Sidebar links (currently `/models`, `/drift`, `/health`) stay unchanged.

| Current Location | New Location | URL |
|---|---|---|
| `app/models/page.tsx` | `app/(dashboard-pages)/models/page.tsx` | `/models` (unchanged) |
| `app/models/new/page.tsx` | `app/(dashboard-pages)/models/new/page.tsx` | `/models/new` (unchanged) |
| `app/drift/page.tsx` | `app/(dashboard-pages)/drift/page.tsx` | `/drift` (unchanged) |
| `app/health/page.tsx` | `app/(dashboard-pages)/health/page.tsx` | `/health` (unchanged) |

The route group's `layout.tsx` wraps all pages with `DashboardLayout` (sidebar + content shell). No redirects needed. No sidebar link updates needed.

**Note:** `/drift` is a standalone page under this group — it does not conflict with the `DriftTab` component in `components/dashboard/tab-content-drift.tsx`, which is a slim panel within the dashboard overview. Both coexist.

## Design System

Inherits exactly from the dashboard redesign:

- **Background:** `#09090b` (zinc-950)
- **Surface:** `glass` utility (backdrop-blur-xl, rgba white 5%)
- **Borders:** `border-white/10`
- **Accent:** `#34d399` (emerald-400) — healthy/primary
- **Warning:** `#fbbf24` (amber-400)
- **Critical:** `#f43f5e` (rose-500)
- **Typography:** Inter, with tabular-nums for values
- **Loading:** Skeleton pulse animations matching existing pattern

## Page Designs

### 1. `/dashboard/models` — Model Registry List

**Purpose:** Browse, search, filter, and manage registered ML models.

**Layout:**
- Header row: "Models" title + description + "Register Model" CTA button
- Search bar with glass backdrop
- Grid of model cards (responsive: 1 col mobile, 2 col tablet, 3 col desktop)

**Model Card:**
- Glass card with left status border (emerald for active, amber for drift, rose for unhealthy, gray for inactive)
- Framework icon in a 12x12 glass box
- Model name (semibold) + type/framework (secondary text)
- Status badge (colored dot + label)
- Drift score badge (if applicable) — color-coded
- Last updated timestamp
- Action buttons (Edit, Settings, Delete) — visible on hover
- "View details" link at bottom

**Empty State:**
- Centered glass card with Brain icon
- "No models registered" headline
- "Register your first model to start monitoring" subtext
- Register Model CTA

**States:** Loading (skeleton cards), loaded, empty, error (retry banner)

### 2. `/dashboard/drift` — Drift Viewer

**Purpose:** Visualize drift across all models and features in one place.

**Layout:**
- Header: "Drift" title + description + time range picker (24h / 7d / 30d)
- Summary bar: Overall drift status (healthy/warning/critical) with Reflection Score gauge (reuse MirrorRing)
- Two-panel layout:
  - **Feature Drift panel:** Glass card with per-feature drift scores as horizontal bars (emerald → amber → rose gradient based on severity)
  - **Model Drift panel:** Glass card listing each model with its drift score trend (mini sparkline or up/down indicator) and last drift event timestamp
- Bottom section: Drift timeline — scrollable list of recent drift events (model name, feature, old value → new value, timestamp, severity badge)

**States:** Loading (skeleton), loaded, empty ("No drift detected — your models are stable"), error

### 3. `/dashboard/health` — System Health

**Purpose:** Monitor model and infrastructure health at a glance.

**Layout:**
- Header: "System Health" title + overall status orb (large MirrorRing with overall score) + Refresh button
- **Infrastructure panel:** 4 glass mini-cards (API, Database, Cache, Background Jobs) with status dot + message
- **Model Health section:** Collapsible glass card per model
  - Header: status icon + model name + key metrics (latency, error rate, uptime)
  - Expanded: grid of sub-component health (Accuracy, Latency, Drift) each with status + value
- **Summary row:** "X models monitored — Y healthy — Z degraded — W unhealthy"

**States:** Loading (skeleton), loaded, error (retry), empty

### 4. `/dashboard/models/[id]` — Model Detail Page (NEW)

**Purpose:** Deep dive into a single model's metrics, health, drift, and configuration.

**Layout:**
- Header: Back arrow + model name + status badge + framework badge
- **Hero section:** Glass card with large MirrorRing (Reflection Score) + key vitals row (latency, throughput, error rate, uptime)
- **Tabbed content** (reuse DashboardTabs component):
  - **Overview:** Performance metrics over time, recent predictions, health trend
  - **Drift:** Per-feature drift breakdown, drift timeline, drift history chart
  - **Health:** Component-level health, latency/error breakdown, uptime chart
  - **Configuration:** Model version, framework, hyperparameters, deployment info
- **Action bar:** Edit, Deactivate, Delete, View predictions

**Note:** The tabs reuse the existing `DashboardTabs` component pattern. No router-level tabs needed — use client-side tab state.

## Data & Hooks

All pages use the existing `APIClient` from `@/lib/api`:

| Page | Method(s) | Hook |
|---|---|---|
| Models list | `api.listModels()` | `useModels()` — new |
| Model detail | `api.getModelDetails(id)` | `useModelDetail(id)` — new |
| Drift | `api.getModelHealth()` + `api.getModelHealthScore(id)` | `useDriftData()` — new |
| Health | `api.getHealth()` + `api.getModelHealth()` | reuse `useModelHealth()` if suitable |

New hooks go in `frontend/hooks/`. Pattern: loading/error/data return, refetch capability, skeleton states.

## Component Sharing

| Reused Component | Where |
|---|---|
| `DashboardLayout` (sidebar) | All 4 pages via /dashboard/ route group |
| `MirrorPulse` or `MirrorRing` | Health page hero, Model detail hero, Drift summary |
| `MetricCard` | Health page infrastructure cards, Model detail vitals |
| `DashboardTabs` | Model detail page |
| `glass` utility | All cards and panels |
| Skeleton loaders | All loading states |
| Status color classes | Badges, icons, borders across all pages |

## Files to Create

```
frontend/app/(dashboard-pages)/layout.tsx           — shared layout (wraps with DashboardLayout)
frontend/app/(dashboard-pages)/models/page.tsx       — model list (rewritten with glass design)
frontend/app/(dashboard-pages)/models/new/page.tsx   — register model (rewritten)
frontend/app/(dashboard-pages)/models/[id]/page.tsx  — model detail (NEW)
frontend/app/(dashboard-pages)/drift/page.tsx        — drift viewer (rewritten from placeholder)
frontend/app/(dashboard-pages)/health/page.tsx       — system health (rewritten with glass design)
frontend/hooks/use-models.ts                         — models list hook
frontend/hooks/use-model-detail.ts                   — model detail hook
frontend/hooks/use-drift-data.ts                     — drift data hook
```

## Files to Remove (old locations, replaced by route group versions)

```
frontend/app/models/page.tsx
frontend/app/models/new/page.tsx
frontend/app/drift/page.tsx
frontend/app/health/page.tsx
```

## Out of Scope

- `/models/[id]/edit` — inline editing within detail page is sufficient for now
- `/models/compare` — cross-model comparison is a future feature
- Real API integration — use existing mock data patterns, API client methods are ready

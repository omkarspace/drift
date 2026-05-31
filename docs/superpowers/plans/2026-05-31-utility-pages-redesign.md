# Utility Pages Redesign — Implementation Plan

**Goal:** Redesign /sandbox, /observability, /audit, /datasets, /onboarding with glass design.

**Note:** /onboarding is a pre-dashboard wizard — it stays outside the route group (no sidebar). All others move into `(dashboard-pages)`.

---

### Task 1: Sandbox page

**Files:**
- Create: `frontend/app/(dashboard-pages)/sandbox/page.tsx`
- Remove: `frontend/app/sandbox/page.tsx`

- [ ] **Rewrite sandbox page** (299 lines, file upload + analysis + threshold slider)

Read existing file. Replace shadcn:
- `Button` → native emerald/glass buttons
- `Card` → `glass rounded-xl p-6`
- `Badge` → status spans
- `Slider` → `<input type="range">` with glass styling
- `Skeleton` → `animate-pulse bg-white/5 rounded`
- File upload area → glass card with dashed border
- Results → glass panels with value displays
- Keep all API calls, file handling, analysis logic

### Task 2: Observability page

**Files:**
- Create: `frontend/app/(dashboard-pages)/observability/page.tsx`
- Remove: `frontend/app/observability/page.tsx`

- [ ] **Rewrite observability page** (186 lines, metrics dashboard + quick links)

Read existing file. Replace:
- `Card` → `glass rounded-xl p-5`
- `RoleGuard` → can keep as-is (auth logic)
- `Chart` → can keep as-is (chart component)
- old styling → glass cards, emerald accents
- Metric cards → glass with colored left border
- Quick links → glass cards with hover effect
- Search bar → glass-styled input
- Action buttons → emerald/glass buttons

### Task 3: Audit page

**Files:**
- Create: `frontend/app/(dashboard-pages)/audit/page.tsx`
- Remove: `frontend/app/audit/page.tsx`

- [ ] **Rewrite audit page** (202 lines, audit log table)

Replace:
- Table → glass card list (each audit entry is a glass card with action icon + timestamp + details)
- Search → glass-styled input  
- Filter/sort → glass pill buttons
- Action badges → status-colored spans
- Download button → glass button
- Keep all mock data, search/filter logic

### Task 4: Datasets page

**Files:**
- Create: `frontend/app/(dashboard-pages)/datasets/page.tsx`
- Remove: `frontend/app/datasets/page.tsx`

- [ ] **Rewrite datasets page** (153 lines, dataset list with detail drawer)

Replace:
- `Card` → `glass rounded-xl p-5`
- `Chart` → keep as-is
- `DataTable` → glass card list (each dataset is a glass card row)
- Detail drawer → glass sidebar overlay: `fixed inset-0 bg-black/50 backdrop-blur-sm z-50` with `glass rounded-2xl p-6 ml-auto w-full max-w-lg`
- Drawer close → emerald button
- Inline styles → glass utility classes
- Keep all mock data, row generation, drawer logic

### Task 5: Onboarding page

**Files:**
- Modify: `frontend/app/onboarding/page.tsx`

- [ ] **Rewrite onboarding page** (113 lines, setup wizard)

This page stays at its current URL (no sidebar). Replace:
- `AppHeader` → keep (it's the pre-dashboard header)
- `Loader2` spinner → glass skeleton
- Card containers → `glass rounded-2xl p-8`
- Buttons → emerald primary / glass ghost
- Keep all step logic, API calls, component imports for `OnboardingProgress`, `ConnectionStep`, `ReferenceDataStep`, `CompletionStep`

Also check `components/onboarding/` — if those sub-components use old design, update them to glass too.

### Task 6: Verify build

- [ ] **Build + lint**

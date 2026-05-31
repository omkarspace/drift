# Config & Admin Pages Redesign — Implementation Plan

**Goal:** Redesign /settings, /alerts/rules, /governance, /admin with glass design.

---

### Task 1: Settings page

**Files:**
- Create: `frontend/app/(dashboard-pages)/settings/page.tsx`
- Remove: `frontend/app/settings/page.tsx`

- [ ] **Rewrite settings page**

Read `frontend/app/settings/page.tsx` (327 lines, API keys + webhooks with tab interface).

Replace:
- Tab headers (currently simple button groups) → glass pill tabs
- API key cards → glass cards with code-style key display
- Webhook cards → glass cards with toggle switch
- Table-like layouts → glass card grid
- Keep all CRUD logic, clipboard copy, modal state

- [ ] **Remove old file**

### Task 2: Alerts rules page

**Files:**
- Create: `frontend/app/(dashboard-pages)/alerts/rules/page.tsx`
- Remove: `frontend/app/alerts/rules/page.tsx`

- [ ] **Rewrite alerts rules page**

Read `frontend/app/alerts/rules/page.tsx` (265 lines, rule CRUD with table + modal).

Replace:
- Table → glass card list (each rule is a glass card with left status border by severity)
- Modal → glass overlay with glass inner card
- Severity badges → colored status spans
- Form inputs → glass-styled inputs
- Keep all CRUD logic, form state, channel selection

- [ ] **Remove old file**

### Task 3: Governance page

**Files:**
- Create: `frontend/app/(dashboard-pages)/governance/page.tsx`
- Remove: `frontend/app/governance/page.tsx`

- [ ] **Rewrite governance page**

The current page (66 lines) has inline styles. Rewrite completely with glass design:
- Header: "Governance & RBAC" in glass hero
- Role selector: glass-styled select
- Role list: glass card rows with permission badges
- Create role form: glass input + emerald button
- `DataTable` import is unused — remove it

- [ ] **Remove old file**

### Task 4: Admin page

**Files:**
- Create: `frontend/app/(dashboard-pages)/admin/page.tsx`
- Remove: `frontend/app/admin/page.tsx`

- [ ] **Rewrite admin page**

Read `frontend/app/admin/page.tsx` (236 lines, admin dashboard with stats + system health).

Replace:
- `border rounded-xl p-4 bg-card` → `glass rounded-xl p-5`
- Stat cards → glass cards with icon + value + trend
- System status list → glass cards with colored status dots
- Status indicators (`bg-green-500` etc) → emerald/amber/rose status classes
- Keep all stat data, trend logic, status mapping

- [ ] **Remove old file**

### Task 5: Verify build

- [ ] **Build + lint**

```bash
cd frontend; npm run build 2>&1
cd frontend; npx eslint "app/(dashboard-pages)/**/*.tsx" --max-warnings=0
```

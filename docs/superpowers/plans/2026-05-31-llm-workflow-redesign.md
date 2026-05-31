# LLM Workflow Pages Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Redesign /llm, /eval, /prompts with glassmorphic design system and sidebar layout.

**Architecture:** Move pages into existing `(dashboard-pages)` route group. Each page keeps its logic but replaces shadcn UI components with glass equivalents.

**Tech Stack:** Next.js 14 App Router, Tailwind CSS v4, glass utility, existing APIClient.

---

### Task 1: LLM monitoring page

**Files:**
- Create: `frontend/app/(dashboard-pages)/llm/page.tsx`
- Remove: `frontend/app/llm/page.tsx`

- [ ] **Rewrite the LLM page with glass design**

The existing LLM page at `frontend/app/llm/page.tsx` is 279 lines with the following structure:
- Header with model selector + time window + "Linguistic Fidelity Mirror" branding
- shadcn Tabs (Analytics, Quality, Inference)
- MetricCards (Cost, Latency, Total Tokens, Total Calls)
- Quality section (Thumbs up/down, avg score, AlertTriangle for violations)
- Logs table

**Rewrite rules:**
1. Read the existing file first to copy all logic (state, effects, API calls, formatters)
2. Keep all business logic EXACTLY as-is
3. Replace these UI patterns:
   - `bg-card border rounded-3xl p-6` → `glass rounded-2xl p-6`
   - `bg-secondary text-foreground border border-border` icons → `bg-white/5 text-zinc-400`
   - shadcn `Tabs` + `TabsList` + `TabsTrigger` + `TabsContent` → simple tab state (useState) with glass pill-style buttons
   - shadcn `Badge` → `<span className="px-2 py-0.5 rounded-full text-xs font-medium border bg-COLOR/20 text-COLOR border-COLOR/30">`
   - Spinner div → `animate-pulse bg-white/5 rounded` skeletons
   - Log table → glass card rows with `border-b border-white/5` dividers
   - Select dropdowns → `bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white`
4. Add `"use client"` at top (already there)
5. The page will inherit the sidebar layout from `(dashboard-pages)/layout.tsx`
6. Remove the outer `max-w-[1600px] mx-auto py-4 sm:py-6 space-y-6` wrapper since the layout already has max-w-7xl

- [ ] **Verify syntax**

- [ ] **Remove old file** `frontend/app/llm/page.tsx`

---

### Task 2: Evaluation page

**Files:**
- Create: `frontend/app/(dashboard-pages)/eval/page.tsx`
- Remove: `frontend/app/eval/page.tsx`

- [ ] **Rewrite the eval page with glass design**

The existing eval page at `frontend/app/eval/page.tsx` is ~311 lines with:
- shadcn Tabs (Run, Metrics, Datasets)
- Run tab: evaluator checkbox selection, cases JSON textarea, threshold input, suite name, Run button → results display
- Metrics tab: metric cards (total runs, pass rate, avg score, datasets)
- Datasets tab: list of saved datasets + create dataset form

**Rewrite rules:**
1. Read the existing file first, copy all logic as-is
2. Replace shadcn:
   - `Card` → `glass rounded-xl p-6`
   - `Button` → `<button className="px-4 py-2 bg-emerald-400 text-zinc-950 rounded-xl font-medium hover:bg-emerald-300 transition-colors disabled:opacity-50">`
   - Ghost buttons → `<button className="px-4 py-2 glass rounded-xl text-sm text-zinc-400 hover:text-white transition-colors">`
   - `Input` → `<input className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50">`
   - `Textarea` → `<textarea className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-emerald-400/50 font-mono text-sm">`
   - `Badge` → `span` with status color classes
   - shadcn `Tabs` → glass pill-style tab buttons with useState
   - `Checkbox` → `<input type="checkbox" className="rounded border-white/20 bg-white/5">`
3. Remove data-[state=active] patterns
4. Keep all state/effect/callback logic identical

- [ ] **Verify syntax**

- [ ] **Remove old file** `frontend/app/eval/page.tsx`

---

### Task 3: Prompts page

**Files:**
- Create: `frontend/app/(dashboard-pages)/prompts/page.tsx`
- Remove: `frontend/app/prompts/page.tsx`

- [ ] **Rewrite the prompts page with glass design**

The existing prompts page at `frontend/app/prompts/page.tsx` is ~369 lines with:
- Two-panel layout: prompt list (left) + detail view (right)
- List: searchable prompt cards with name, version count, created date
- Detail: Tabs (Versions, Diff, New Version)
- Versions tab: version list with template content
- Diff tab: select from/to versions, show diff
- New Version tab: template textarea, commit message input, create button
- Create prompt form (modal/inline)

**Rewrite rules:**
1. Read the existing file first, copy all logic as-is
2. Same replacement rules as Task 2 for shadcn components
3. Two-panel layout: use `<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">` with list on left and detail on right
4. Detail panel: `<div className="lg:col-span-2">`
5. Glass card for each prompt in list with left status border
6. Selected prompt gets `border-emerald-400/50 bg-emerald-400/10` highlight
7. Diff display: `pre` tag with `font-mono text-sm glass rounded-xl p-4` styling
8. Keep all prompt CRUD, versioning, diff logic identical

- [ ] **Verify syntax**

- [ ] **Remove old file** `frontend/app/prompts/page.tsx`

---

### Task 4: Verify build

- [ ] **Run build**

```bash
cd frontend; npm run build 2>&1
```

Expected: ✓ Compiled successfully, no errors

- [ ] **Run lint**

```bash
cd frontend; npm run lint 2>&1
```

Expected: no warnings/errors

# Config & Admin Pages Redesign - Design Spec

**Date:** 2026-05-31
**Status:** Draft
**Author:** OpenCode

---

## Overview

Redesign four config/admin pages (`/settings`, `/alerts/rules`, `/governance`, `/admin`) into the glassmorphic design system with sidebar layout.

| Current | New Location |
|---|---|
| `app/settings/page.tsx` | `app/(dashboard-pages)/settings/page.tsx` |
| `app/alerts/rules/page.tsx` | `app/(dashboard-pages)/alerts/rules/page.tsx` |
| `app/governance/page.tsx` | `app/(dashboard-pages)/governance/page.tsx` |
| `app/admin/page.tsx` | `app/(dashboard-pages)/admin/page.tsx` |

## Page Summaries

### /settings (327 lines)
API key management + webhook config. Tabbed interface. Replace shadcn styling with glass, keep inline tab state.

### /alerts/rules (265 lines)
Alert rule CRUD. Table of rules + create/edit modal. Replace table with glass card list, modal with glass overlay.

### /governance (66 lines)
Simple RBAC. Currently has inline styles (`style={{padding:16}}`). Full rewrite — glass card forms, select dropdowns.

### /admin (236 lines)
System admin dashboard. Stats grid + service health list. Replace old Card with glass cards, old status indicators with glass status colors.

## Design

Same established system: glass utility, zinc-950, emerald-400 accent, skeleton loaders.

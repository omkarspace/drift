UI/UX Specification — Drift SaaS MVP (Phase 0 Foundations)

Executive summary
- Objective: deliver a cohesive design system and MVP UI for Observability Hub, Datasets/Profiling, Drift, Remediation, and Governance.
- Target: engineers, data scientists, governance/compliance, and executives.

Scope (Phase 0)
- Design system foundations (tokens, components, theming)
- Next.js app skeleton with App Router and Tailwind integration
- Global layout: header, left navigation, content, right context rail
- Observability Hub MVP page as landing surface
- Datasets page with dataset cards and privacy profiling surface (dataset explorer MVP)
- RBAC groundwork: gating in backend and UI skeleton to reflect RBAC surfaces

Design tokens (baseline)
- Colors: primary, secondary, surface, background, text, border, success, warn, danger
- Typography: font-family, sizes, line-height
- Spacing: scale 0-12
- Radii and shadows: card radius, elevation shadows

UI primitives (starter set)
- Button, Input, Card, Table, Modal, Drawer, Tabs, Tooltip, Avatar, Badge
- Card grid, KPI tiles, search, filters
- Chart wrappers for drift/profiling visuals (with accessible legends)

Layout and patterns
- Header with workspace switcher and user menu
- Left navigation with sections: Observability, Datasets, Drift, Remediation, Governance
- Right context rail for quick actions and status
- Skeleton loading states for data fetches

Accessibility and i18n
- WCAG-aligned components; keyboard focus management; ARIA labels
- Prepare for i18n scaffolding (future locale support)

Roadmap (high level)
- Phase 0: Foundations (2–4 weeks) – design tokens, skeleton UI, Observability Hub MVP
- Phase 1: Observability Hub MVP (4–8 weeks) – dataset explorer, drift view, remediation center, audit
- Phase 2: Governance & Remediation UI – RBAC admin, data lineage, audit exports
- Phase 3: Enterprise & GitOps – Kubernetes/GitOps, multi-workspace governance, SSO hooks

UI Gating Plan
- Phase 1: Start gating in the UI to reflect backend RBAC roles. Display role indicators and enable/disable actions based on known roles. Avoid hiding critical UI until backend gating is verified.
- Phase 2: Introduce explicit UI-level role-based feature toggles, accessible state indicators, and role-aware navigation hints. Ensure screen reader announcements when access is denied.
- Phase 3: Full UI RBAC parities across all modules (Observability, Datasets, Drift, Remediation, Governance).

Deliverables
- Design system: tokens, components, and patterns
- UI skeleton: Observability Hub, Datasets, Drift, Remediation, Governance
- Accessibility baseline and skeleton i18n plan
- Rollout plan and PRD-style specs for MVPs

Notes
- I can generate wireframes (Figma-ready) and a PRD-style spec next, or we can proceed directly to code patches for MVP pages.

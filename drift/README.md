Phase 3: Production Hardening & Governance

- Goals:
  - Harden authentication/session management (move to server-controlled HttpOnly cookies)
  - Establish workspace-based tenancy (RBAC + RLS) with migrations skeleton
  - Strengthen security posture (CSP, security headers, CSRF considerations)
  - Introduce basic end-to-end testing hooks and CI/CD refinements

- What’s implemented now:
  - Cookie-based SSR gating in Next.js middleware, with backend token verification
  - API route to set server-side session cookie after login/signup
  - Lightweight workspace context on the client and workspace switcher UI
  - Skeleton tenancy migration file to bootstrap workspaces and memberships (no migrations run by default)
  - CI/CD pipeline scaffolding with lint/build + Playwright E2E in CI

- Next steps (phased):
  - Phase 3.1: fully migrate to HttpOnly cookies for sessions with a robust SSR session store
  - Phase 3.2: finalize tenancy RBAC/RLS policies and DB migrations; implement workspace provisioning
  - Phase 3.3: harden security (CSP, CSRF, HSTS), replace dev patterns with prod-ready ones
  - Phase 3.4: add end-to-end tests for login, workspace switch, and multi-tenant data isolation

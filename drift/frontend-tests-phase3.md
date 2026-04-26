Phase 3: Security & Governance - Quick Plan
- Implement SSR session cookie path (drift_auth_token) via API /api/auth/set-session
- Migrate UI to remove client-side token storage as primary session source
- Add workspace provisioning flow (UI first, backend migrations later)
- Add CSP and security headers to middleware
- Add minimal Playwright test to verify login -> dashboard with cookies (stubbing tokens if needed)
- CI: ensure lint/build + Playwright tests pass in CI; add secure secrets management

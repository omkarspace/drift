Production Readiness Backlog
- Goal: Move from MVP to a robust, maintainable production stack using Docker Compose baseline with a clear path to Kubernetes later.
- Assumptions: Docker Compose remains the primary deployment model for the next 4–8 weeks; secrets and TLS should be managed securely; CI/CD automates tests and builds; observability is essential (logs, metrics, traces).

Recommended approach (default path):
- Phase 0 (quick wins): production-style Dockerfiles and a starter CI to validate builds, linting, and tests. This sets a reliable base without imposing a Kubernetes-first mindset.
- Phase 1 (compose production hardening): ensure non-root runtimes across MCP, monitoring, model_api; add a proper frontend Dockerfile (done); wire a basic secrets strategy; implement a basic production CI.
- Phase 2 (observability and reliability): add structured logging, basic OpenTelemetry traces, health/readiness probes, migrations and backups, and security hardening.
- Phase 3 (Kubernetes readiness): design manifests, a Helm chart or Kustomize, and a migration plan to move to Kubernetes if desired.

Top-priority backlog (entering Phase 1):
1) Production-ready runtimes: ensure MCP and monitoring run as non-root users; validate ownership and permissions. Add non-root User to MCP and Monitoring Dockerfiles.
2) Frontend container: add a production-grade Next.js Dockerfile (added in repo as frontend/Dockerfile).
3) Secrets strategy: create a secrets placeholder and a plan to migrate to Vault/AWS Secrets Manager; avoid committing real secrets; switch docker-compose.prod.yml to load from a secrets store in prod.
4) CI basics: implement a GitHub Actions workflow to lint, build, and test frontend and backend; add a Python test step and a Node lint/build step.
5) Health/readiness: add readiness checks for all services; ensure model_api health remains a baseline; MCP/monitoring get basic health endpoints if feasible.
6) Documentation/runbooks: provide a production-readiness guide with deployment steps, rollback, and incident playbooks.

What I’ve done so far (summary):
- Added frontend/Dockerfile (production-ready multi-stage build).
- Updated MCP and monitoring Dockerfiles to run as non-root users.
- Created a production-oriented patch plan; ready for your confirmation to proceed with code changes or CI.

Questions to align on (please pick an option):
- Do you want to keep Docker Compose as the production baseline for the near term, or should I start introducing Kubernetes manifests now as a parallel track?
- Which secret strategy do you prefer long-term: Vault (centralized) or a cloud secret manager (eg, AWS Secrets Manager) for a start? I can implement Vault as the default path unless you prefer a cloud secret store.
- What is your target production environment (cloud provider, region, CI/CD platform, and container registry)? This helps tailor the CI/CD and deployment artifacts.
- Should I proceed with implementing the top priorities now (non-root runtimes, secrets plan, and a basic CI), or would you prefer a more detailed, phased spec before touching code?

Next steps (if you approve):
- Implement a basic GitHub Actions workflow that runs lint and tests for frontend and backend, and builds Docker images.
- Add a secrets/ENV example and reference the production secrets flow in the docs.
- Enhance readiness and health checks across services.
- Create runbooks for deployment, rollback, and incident response.

This plan is designed to be pragmatic: minimal but effective changes now, with a clear, testable path to a production-grade stack.

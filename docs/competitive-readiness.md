# Competitive Readiness — Current State vs Gaps

This document inventories what the current SaaS app provides, and outlines what remains to reach parity or exceed competitors in ML observability, drift monitoring, governance, and deployment scalability. It maps existing capabilities to a practical, phased roadmap with concrete metrics, owners, and rollout steps.

Note: This plan aligns with the repository's current capabilities (privacy-preserving data profiling, drift signals, RBAC governance, audit trails, Grafana dashboards, and a Docker Compose baseline) and targets a transition toward Kubernetes/GitOps and enterprise-grade governance.

## 1) What the app has today (current capabilities)
- Data Profiling
  - Privacy-preserving data profiling via the data-profile endpoints (synthetic profiling when no dataset is found, privacy_profile for dataset privacy surface).
- Drift Analytics
  - Drift signals exposed through Prometheus metrics such as local drift score (darpan_data_drift) and mirror differential signals (darpan_mirror_differential).
- Governance & RBAC
  - Role-based access control (RBAC) gated by the X-User-Role header, with support for multiple roles in a header.
- Auditing & Observability
  - Structured audit logging (log_action, read_audit_logs) and governance-related events.
  - Grafana dashboards wired for drift/health data: ml-observability-dashboard.json and related provisioning.
- Data Lineage & Ingestion
  - Data lineage endpoint to log lineage events and list lineage records.
  - Prediction ingestion endpoints with PII redaction and tenant-scoped filtering; batch logging supported.
- Remediation & Retraining
  - Remediation endpoint to trigger a retraining pipeline (simulated pipeline_id) with role checks.
- Frontend Logs
  - Ingest frontend logs to a dedicated sink, with file-backed logging and JSON lines.
- Health Endpoints
  - Health and readiness checks, including model loading status and basic readiness checks.
- Observability & Deployment
  - Non-root container posture goals; Vault-based secrets (pilot) and a Docker Compose baseline; OpenTelemetry instrumentation available.
- Documentation & Runbooks
  - Phase-based roadmap and governance artifacts exist; Grafana plan docs in place.
- Testing
  - Grafana panel tests and RBAC tests exist to verify the governance surface works as intended.

## 2) Gaps to close (to compete on par or beat rivals)
- Unstructured Data Drift & Advanced Profiling
  - Extend drift analytics to unstructured data (NLP embeddings, CV signals) and richer profiling metrics.
- Kubernetes/GitOps Readiness
  - Complete Kubernetes deployment strategy (Helm or Kustomize) and GitOps pipeline for automated rollout, secret management, and upgrades.
- Data Residency & Multi-Cloud
  - Robust data residency controls and multi-cloud deployment patterns; end-to-end data governance across environments.
- Enterprise RBAC Granularity
  - Per-endpoint fine-grained access control policies beyond the current broad mappings; role definitions aligned with enterprise needs.
- Audit & Compliance
  - SOC 2 / ISO 27001 alignment, formal audit reporting, exportable governance reports, and lifecycle management of RBAC policies.
- Security & Secrets
  - Stronger secrets management and rotation strategies; hardened TLS/secret handling; more thorough threat modeling.
- Observability & Reliability
  - End-to-end tracing, service-level objectives (SLOs), alerting policies, and centralized log aggregation (future: Loki/Elasticsearch integration).
- UI/UX & Governance UX
  - Enterprise-grade UI for governance, dashboards, and auditability; multi-tenant UI views and onboarding flows.
- Pricing, Packaging & GTM
  - Pricing model, packaging tiers, trials, and ROI-focused marketing assets.
- Documentation & Runbooks
  - Developer docs, incident response runbooks, deployment guides, and customer-facing docs.
- Testing & Quality
  - Comprehensive end-to-end tests and performance tests; CI/CD test coverage expansion.
- Data Safety & Privacy Controls
  - Stronger privacy automatic checks and configurable masking/pseudonymization in logs and profiling outputs.

## 3) Prioritized backlog (owner mapping is suggested; feel free to customize)
1. RBAC hardening and per-endpoint mappings — Owner: Security / Platform
2. End-to-end RBAC tests for all gated endpoints — Owner: QA / SRE
3. Unstructured data drift pilot (NLP, CV) — Owner: Data Science / R&D
4. Kubernetes/GitOps rollout plan (Helm + Flux / Argo CD) — Owner: Platform Eng
5. Data residency and multi-cloud blueprint — Owner: Platform / Security
6. Audit reporting and export capabilities — Owner: Governance
7. SOC 2/ISO 27001 alignment groundwork — Owner: Compliance / Security
8. Secrets lifecycle (Vault enhancements) — Owner: Security / SRE
9. Observability: tracing, SLOs, alerting — Owner: Observability / SRE
10. Governance UI enhancements for multi-tenant admin views — Owner: Product / UI
11. Documentation runbooks (deploy, incident response) — Owner: Documentation
12. Pricing, packaging, GTM material — Owner: Product / BizDev

## 4) Roadmap & milestones (high level)
- Phase 0 (0–3 months): Harden baseline to production
  - Non-root runtimes; Vault pilot; RBAC skeleton; Docker Compose deployment
  - CI/CD scaffolding, linting, unit tests, security checks
  - Basic audit logs and governance scaffolding
- Phase 1 (3–6 months): Governance, Data Profiling & Remediation
  - Data profiling module end-to-end; governance dashboards; policy guardrails; extended RBAC enforcement in UI
  - Instrumentation with OpenTelemetry; initial end-to-end tests
- Phase 2 (6–12 months): Unstructured Data Drift, Automation & Compliance
  - Unstructured drift metrics; policy engine for retraining; data residency patterns
- Phase 3 (12–24 months): Enterprise Readiness & Kubernetes/GitOps
  - Kubernetes deployment parity; GitOps pipelines; SOC2/ISO alignment; enterprise-ready dashboards and reports

## 5) Metrics & success criteria (top-line)
- Drift detection latency and remediation lead time (target: < X minutes in 90% of cases)
- Number of automated remediation runs and retraining cycles
- Audit coverage: % admin/actions audited; exportable governance reports
- RBAC policy coverage across endpoints (no unprotected sensitive endpoints)
- Data profiling coverage (number of datasets profiled; privacy-preserving surface depth)
- Deployment velocity: time to roll out a change from PR to prod
- Data residency compliance across pilot environments
- Customer-facing metrics: time-to-value, onboarding time, and SLA attainment

## 6) Risks & mitigations
- Vault complexity vs cloud secrets: start with a minimal Vault path and document a migration path
- Data residency challenges: start with hybrid deployment blueprints and clear data flow boundaries
- Adoption risk: targeted pilots with measurable success metrics; ROI narratives and onboarding
- Security risk: ongoing threat modeling, code reviews, and security tests in CI

## 7) Quick-start checklist for the team
- [ ] Finalize per-endpoint RBAC mappings (admin, ops, ml_engineer, data_scientist)
- [ ] Add multi-role header tests for critical endpoints
- [ ] Implement Kubernetes deployment manifests and GitOps repo
- [ ] Extend unstructured drift pilot (NLP/CV) concepts and tests
- [ ] Implement data residency policy and cross-environment data controls
- [ ] Build enterprise-ready governance UI components and dashboards
- [ ] Create SOC 2/ISO alignment documentation plan
- [ ] Finalize pricing, packaging, and GTM material
- [ ] Update or create runbooks: deployment, incident response, on-call procedures

## 8) Appendix
- Architecture overview and data flows (summarized in internal docs)
- Sample user stories, dashboards, and artifacts (already present in improve_app.md and repo)
- API contracts and endpoint list (for governance mapping)

If you’d like, I can convert this document into a PR-ready markdown file and attach a compact rollout plan with owners and acceptance criteria for Patch C-3. I can also tailor the content to your internal templates (PRD, RFC, backlog) and generate a lightweight backlog export (CSV/JSON) for your tracker.

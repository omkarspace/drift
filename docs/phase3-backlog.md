# Phase 3 Backlog (Tracking-ready)

This backlog captures Phase 3 work items in a format suitable for issue trackers (e.g., Jira, Linear, GitHub Projects). Each item includes owner, priority, status, dependencies, and acceptance criteria.

- ID: P3-01
  Title: Extend RBAC to ingestion endpoints (predict/log, predict/log/batch, predictions/list)
  Description: Gate ingestion endpoints with RBAC and log admin actions. Ensure tenant isolation respects RBAC for per-tenant data.
  Owner: @<owner>
  Priority: high
  Status: in_progress
  Dependencies: None
  Acceptance Criteria:
  - All ingestion endpoints require roles: admin, ml_engineer, ops, data_scientist as appropriate.
  - Admin actions are logged to audit trail.
  - Unauthorized calls return 403 or 401 as appropriate.

- ID: P3-02
  Title: UI Dashboards for Audit Logs and Health (Grafana integration plan)
  Description: Provide a UX for viewing audit logs and service health; first iteration is a Next.js page; later plan Grafana integration.
  Owner: @<owner>
  Priority: medium
  Status: in_progress
  Dependencies: P3-01
  Acceptance Criteria:
  - A frontend page exists to fetch /audit/logs and /health endpoints with RBAC headers.
  - The UI renders logs in a readable format with role-based access.

- ID: P3-03
  Title: Phase 3: Phase 3.1 Phase 2 integration for metrics/audit
  Description: Tighten governance integration by adding audit hooks to metrics endpoints as well as model endpoints.
  Owner: @<owner>
  Priority: medium
  Status: pending
  Dependencies: P3-01
  Acceptance Criteria:
  - All metrics endpoints log actions to the audit trail with role context.
  - Endpoints are secured and audited consistently with model endpoints.

- ID: P3-04
  Title: Phase 3: OpenTelemetry instrumentation across services
  Description: Ensure tracing is available across model_api, monitoring, MCP, and frontend for end-to-end traces.
  Owner: @<owner>
  Priority: high
  Status: pending
  Dependencies: P3-01
  Acceptance Criteria:
  - All services emit traces to a collector endpoint (Tempo/Jaeger preferred).
  - Traces include trace IDs across service boundaries.

- ID: P3-05
  Title: Data profiling: privacy-preserving data profiling integration
  Description: Move from synthetic profiling to a privacy-preserving data profiling library (WhyLogs-like) with a stored profile per dataset.
  Owner: @<owner>
  Priority: high
  Status: pending
  Dependencies: P3-01
  Acceptance Criteria:
  - Data profiles expose privacy-preserving statistics (no raw data exposure).
  - UI shows a data profile widget with changes over time.

- ID: P3-06
  Title: Data residency and multi-cloud blueprint (Phase 3)
  Description: Define and validate deployment strategies for data residency in private clouds and across cloud providers.
  Owner: @<owner>
  Priority: medium
  Status: pending
  Dependencies: P3-01
  Acceptance Criteria:
  - A documented set of deployment patterns (on-prem/private cloud and multi-cloud).
  - Runbooks with data boundary rules per environment.

- ID: P3-07
  Title: Phase 3: Retraining guardrails (policy engine plan)
  Description: Plan and implement a policy engine to translate drift signals into retraining or governance actions.
  Owner: @<owner>
  Priority: high
  Status: pending
  Dependencies: P3-01
  Acceptance Criteria:
  - Threshold-to-action mapping exists and is testable.
  - Integration points for GitHub Actions/Kubeflow are documented.

- ID: P3-08
  Title: Phase 3: RBAC expansion (RBAC for all admin-facing endpoints)
  Description: Extend RBAC to remaining admin-facing endpoints to ensure complete governance coverage.
  Owner: @<owner>
  Priority: medium
  Status: pending
  Dependencies: P3-01
  Acceptance Criteria:
  - All admin-relevant endpoints protected with RBAC.
  - Audit logs capture admin actions consistently.

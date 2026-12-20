Production Deployment Blueprint — AWS EKS + RDS + ElastiCache + Argo CD

Overview
- Goal: Deploy Drift as a reliable, scalable production system on AWS using EKS, managed Postgres (RDS) and Redis (ElastiCache), with TLS via cert-manager and GitOps via Argo CD.
- Scope: Model API (FastAPI), Frontend (Next.js), Monitoring (Prometheus, Grafana, Alertmanager, Pushgateway), and data plane connectivity to RDS/Redis.

Assumptions and prerequisites
- AWS account with IAM permissions to create EKS cluster, VPCs, RDS, ElastiCache, and IAM roles.
- Production-ready container images for model_api and frontend published to a registry accessible from the cluster.
- DNS setup for public endpoints (e.g., drift.example.com, dashboard.drift.example.com).
- cert-manager installed in the cluster for TLS certificates.
- Argo CD installed in the cluster for GitOps-based deployments.
- External dependencies: RDS PostgreSQL and ElastiCache Redis configured and accessible from the cluster.

Target architecture
- Kubernetes namespace: drift-prod
- Model API: drift-model-api Deployment + Service
- Frontend: drift-frontend Deployment + Service
- Monitoring: Prometheus, Grafana, Alertmanager, Pushgateway, Evidently job (as in repo)
- TLS: cert-manager with Let’s Encrypt or a private CA
- GitOps: Argo CD managing manifests from a repo (production/ paths)
- Secrets: Kubernetes Secrets or external Vault for DB/Redis credentials and TLS secrets

GitOps and CI/CD approach
- Branching: main for production, with a protected release branch if desired.
- Manifests live under a dedicated path in the config repo (e.g., production/...).
- Argo CD Applications:
  - drift-model-api (model API deployment)
  - drift-frontend (UI deployment)
  - drift-monitoring (Prometheus/Grafana/Alertmanager) deployments and config
- Image strategy: semantic version tags (e.g., model_api:v1.2.3) and immutable references in manifests.
- Rollout: canary/blue-green via Argo Rollouts (optional) or simple rolling updates with health checks.

Secrets and configuration
- Use Kubernetes Secrets or Vault for DB_URL, REDIS_URL, API keys, TLS secrets.
- Expose configuration via ConfigMaps where appropriate (non-secret values).
- Enable secret rotation workflows and automatic health checks.

Networking and TLS
- Ingress with TLS termination; ALB Ingress Controller or Nginx-based Ingress depending on preference.
- TLS certificates managed by cert-manager; automatic renewal.
- Network policies to limit pod-to-service access (optional but recommended).

Observability and SRE posture
- Prometheus scrapes metrics exposed by Model API and monitoring components.
- Grafana dashboards pre-provisioned in repo; Alertmanager routes to Slack/Email.
- Logging via Kubernetes logs; optional centralized logging stack (Loki/ELK) if needed in the future.
- Backups: RDS PostgreSQL backups and Redis persistence (if in-cluster); define RPO/RTO.

Rollout plan (high level)
- Phase 1: Prepare environment (VPC, IAM roles, EKS cluster, cert-manager, Argo CD).
- Phase 2: Deploy core services (model-api, frontend) with canary testing capability.
- Phase 3: Attach managed DB/Cache, verify access controls, TLS, and observability.
- Phase 4: Full load testing, SLA verification, and handover to SRE.

Deliverables and milestones
- Production-ready Kubernetes manifests for all services.
- Argo CD application definitions and bootstrap manifest.
- TLS certificates and secret management plan.
- Monitoring dashboards and alert rules.
- Runbooks for day-2 operations and on-call procedures.

Notes
- If you prefer Flux CD instead of Argo CD, the blueprint can be adapted with minimal changes.
- This blueprint intentionally keeps a clean separation between infrastructure (AWS resources) and application manifests.

Next steps
- Confirm region(s) and whether multi-region DR is required from day one.
- Provide access/limits for the EKS cluster, VPC, and IAM roles.
- I can generate concrete manifests and Argo CD app definitions tailored to your AWS account and domain names.

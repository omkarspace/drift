# Darpan Mirror Security & Compliance

Darpan दर्पण is an enterprise-grade ML monitoring and reflexive observation platform. This document outlines the security architecture and compliance measures implemented across the platform.

## 🛡️ Security Architecture

### 1. Linguistic Fidelity Guardrails
All LLM interactions processed by Darpan undergo real-time distortion detection:
- **PII Redaction**: Automatic identification and masking of Emails, Phone Numbers, SSNs, Credit Cards, and API Keys.
- **Toxicity & Hallucination**: Background detection of harmful content and AI refusal patterns (e.g., "As an AI language model").
- **Cost Protection**: Rate limiting is enforced per model reflector to prevent analytical overflow and cost spikes.

### 2. Multi-Tenant Isolation
Darpan is designed for strict data isolation in SaaS environments:
- **PostgreSQL RLS**: Row-Level Security ensures that tenant data is never leaked across boundaries at the database layer.
- **Redis Namespacing**: Cache keys are prepended with `darpan:tenant:{id}` to ensure isolation of transient inference data.
- **Identity Context**: The `TenantContextMiddleware` extracts and validates the `tenant_id` from every request, injecting it into the query context.

### 3. Infrastructure Hardening
- **Secrets Management**: Integration with **HashiCorp Vault** for sensitive credentials (API Keys, DB URLs).
- **Kubernetes Isolation**: Pods are configured with restricted security contexts (non-root, read-only root filesystems) and dedicated resource limits.
- **API Security**: Dual-mode authentication via JWT (User Portal) and API Keys (Inference Logging).

## ♿ Accessibility (WCAG 2.2)
The Darpan "Reflexive Mirror" dashboard is designed for inclusivity:
- **ARIA Compliance**: All analytical cards, distortion badges, and charts include descriptive ARIA labels for screen readers.
- **Semantic HTML**: Proper heading hierarchies and landmarks ensure efficient navigation.
- **Contrast**: The Cyber Cyan to Neon Indigo palette is tuned for high readability in dark modes.

## ⚖️ Compliance & Governance
- **Data Sovereignty**: Darpan supports multi-region deployments to comply with local data residency laws (GDPR/CCPA).
- **Audit Trails**: Every model reflection is logged with a persistent `request_id` and timestamp for forensic analysis.

---
*For security vulnerabilities, please contact the Darpan Security Team at security@darpan-mirror.ai*

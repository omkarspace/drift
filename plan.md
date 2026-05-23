# Darpan Documentation Plan

## Overview

Comprehensive documentation roadmap for the Darpan (Drift) ML Observability Platform. Darpan acts as a "Mirror" for production models, capturing every "Reflection" (prediction) with absolute transparency.

---

## 1. Core Monitoring Engine

### 1.1 Evidently AI + Prometheus Integration
- Architecture: Stateless to Stateful pipeline
- Evidently generates statistical snapshots
- Prometheus stores metrics over time for trend visualization
- SDK computes local snapshots before sending to API (reduces latency & egress costs)

### 1.2 Drift Detection Methods
- **Population Stability Index (PSI)** - Population shift detection
- **Kullback-Leibler (KL) Divergence** - Distribution drift
- **Kolmogorov-Smirnov (KS) Test** - Feature-level drift
- **Chi-Squared Test** - Categorical drift

### 1.3 Grafana Integration
- Dashboard provisioning in production
- Data sources configuration
- Refresh cadence settings
- Alert threshold visualization

---

## 2. Multi-tenant Architecture

### 2.1 PostgreSQL Row Level Security (RLS)
- Data isolation foundation
- Workspace-based tenancy
- RBAC policy enforcement

### 2.2 Redis Namespacing
- Format: `tenant_id:ratelimit:key`
- Prevents resource exhaustion across tenants
- Cache isolation per workspace

### 2.3 Schema Strategy
- Default: Shared schema with RLS
- Enterprise: Schema-per-tenant option for compliance

---

## 3. LLM Monitoring (Premium Features)

### 3.1 PII Scrubbing
- Implemented in SDK layer before data leaves user environment
- GDPR/SOC2 compliance simplification
- Configurable scrubbing rules

### 3.2 Quality Metrics
- **LLM-as-a-judge** - Automated quality scoring
- **RAG Triad Metrics** - Retrieval, Accuracy, Generation
- Cost and latency tracking (standard)
- Quality tracking (premium differentiator)

---

## 4. Technical Refinements

### 4.1 SDK Enhancements
- `async log_event()` - Non-blocking inference
- `@darpan.monitor()` - Python decorator for auto-capture
- Mirror Wrappers for frameworks (Sklearn, XGBoost, PyTorch, HuggingFace)

### 4.2 Authentication
- Scoped API Keys: `prod_...` vs `test_...` environment separation
- X-User-Role header: admin, data_scientist, ml_engineer, ops, viewer

### 4.3 Frontend Visualization
- Framer Motion for glassmorphism transitions
- Tailwind CSS v4 theming
- Obsidian-themed dark dashboard

---

## 5. Next Steps Development

### 5.1 SDK Decorators
- `@monitor()` - Automatic input/output capture
- Automatic FastAPI endpoint integration

### 5.2 Alerting Logic
- "Critical Drift" threshold definitions
- Webhook triggers for model retraining pipeline
- Grace period: 3-run transient distortion before alerts

### 5.3 Retraining Pipeline Integration
- Automated webhook to trigger retraining
- Recommendation system for breach remediation

---

## Documentation File Structure

```
docs/
├── architecture/
│   ├── core-monitoring.md       # Evidently AI + Prometheus
│   ├── multi-tenant.md          # RLS, Redis, workspaces
│   └── tech-stack.md            # FastAPI, Next.js, Grafana
├── sdk/
│   ├── quick-start.md           # Installation & basic usage
│   ├── advanced.md              # Decorators, wrappers, async
│   ├── llm-monitoring.md        # PII scrubbing, quality metrics
│   └── configuration.md         # Environment variables
├── guides/
│   ├── drift-detection.md       # PSI, KL, KS, Chi-Squared
│   ├── alerting.md              # Webhooks, thresholds
│   └── deployment.md            # EKS, Docker, production
└── api/
    ├── endpoints.md             # API reference
    └── authentication.md        # API keys, roles
```

---

## Implementation Status

| Section | Status | Priority |
|---------|--------|----------|
| Core Monitoring Engine | ✅ Done | High |
| Multi-tenant Architecture | ✅ Done | High |
| LLM Monitoring | ✅ Done | High |
| Technical Refinements | ✅ Done | Medium |
| Next Steps | ✅ Done | Medium |
| Premium UI/UX | ✅ Done | High |

## 6. Premium UI/UX

### 6.1 Obsidian Aesthetic
- Glassmorphism theme with deep blacks and neon accents
- Custom CSS variables for obsidian palette

### 6.2 Native Visualizations
- Tremor integration for dashboard components
- Visx for custom scientific visualizations
- Recharts (current) for standard charts

### 6.3 Command Palette
- Cmd+K global interface
- Natural language querying
- Instant navigation

---

## 7. High-Throughput Infrastructure

### 7.1 Decoupled Ingestion
- Kafka/Redpanda for buffering
- Non-blocking SDK producers
- Topic partitioning by model_id

### 7.2 OLAP Storage
- ClickHouse for metrics (vs PostgreSQL)
- Billions of rows handling
- 10x compression, <1s queries

### 7.3 Stateless to Stateful
- Async batch processing for drift
- Hourly CronJob calculations
- Cost reduction: $500/mo → $300/mo

---

## 8. Agentic Reasoning (The Brain)

### 8.1 Automated Root Cause Analysis (RCA)
- LLM agent analyzes drifted slices
- Human-readable explanations vs raw charts
- Segment-level analysis with recommendations

### 8.2 MCP Server
- Model Context Protocol implementation
- AI agents can query Darpan for model health
- Tools: darpan_list_reflectors, darpan_get_fidelity_report, darpan_trigger_reflection, darpan_get_reflection_history, darpan_get_model_health, darpan_get_alerts, darpan_trigger_retraining

### 8.3 Actionable Insights
- Move from passive monitoring to remediation
- Specific fixes: "Retrain on Segment X"
- Auto-remediation for critical drift

---

## 9. The Input (The "Magic" SDK)

### 9.1 Zero-Config Instrumentation
- `darpan.init()` auto-patches libraries
- sklearn, PyTorch, OpenAI, XGBoost, LangChain
- Monkey-patching for seamless monitoring

### 9.2 Edge PII Scrubbing
- Filter sensitive data locally in SDK
- Patterns: email, SSN, credit card, phone
- GDPR/SOC2/HIPAA compliance

### 9.3 OpenTelemetry Standards
- OTel semantic conventions
- OTLP export to any backend
- Vendor-neutral, enterprise-ready

---

## 10. The Pitch (Market Strategy)

### 10.1 Active Remediation
- Closed-loop platform positioning
- GitHub Actions integration for auto-retraining
- Kubernetes auto-rollback for critical drift

### 10.2 Premium Positioning
- Target Agentic Era (LLM + multi-agent monitoring)
- LLM-as-a-judge quality metrics
- Market segments: AI Startups, Mid-Market, Enterprise

### 10.3 Roadmap to Scale
- Phase Alpha (current) → Beta (6mo) → GA (12mo) → Enterprise (18mo)
- Load test target: 1M reflections/minute
- Investment: $500K → $2M → $5M → $10M phases

---

## 11. What-If Sandbox

### 11.1 Proactive Drift Prediction
- Upload proposed dataset before deployment
- Predict: "Drift will trigger in 48 hours"

### 11.2 CI/CD Integration
- Pre-deploy check in GitHub Actions
- Block deployment if drift predicted

---

## 12. Landing Page & Positioning

### 12.1 Hero Design
- Animated terminal (left) + live metrics card (right)
- No stock photos - real UI, real code
- Dark mode exclusively (Obsidian theme)

### 12.2 Tagline
- "Don't just monitor your models. Understand them."
- Action-oriented positioning

### 12.3 Components
- Problem/Solution comparison
- 3-column features
- Code example (3 lines)
- Social proof, pricing preview

---

*Last Updated: 2026-05-05*
*Version: 1.0.0*
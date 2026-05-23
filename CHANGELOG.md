# Changelog

All notable changes to Darpan will be documented in this file.

## [1.0.0] - 2024-01-20

### Added
- **SDK**: Full Python SDK with zero-config init
- **PII Scrubbing**: Built-in SOC2-compliant PII detection (12 patterns)
- **OpenTelemetry**: Native OTEL integration
- **LLM-as-Judge**: LLM quality evaluation for predictions
- **RAG Metrics**: Faithfulness, precision, relevance for RAG pipelines
- **What-If Sandbox**: Pre-deployment drift prediction
- **API Keys**: Full API key management with rotation
- **Webhooks**: Event webhooks with HMAC signing
- **Notifications**: Real-time notification system
- **Audit Log**: SOC2-compliant audit trail with export
- **Model Health**: System and model health monitoring
- **MCP Server**: 7 AI agent tools
- **Command Palette**: Cmd+K navigation
- **Frontend Pages**: Dashboard, Models, Settings, Alerts, Audit, Health, Landing

### Infrastructure
- Docker Compose (dev + prod)
- Kubernetes manifests
- CI/CD workflow (GitHub Actions)
- Prometheus metrics

### Documentation
- Specification
- Comparison with competitors
- CLI reference
- SDK examples

### Testing
- Unit tests
- Integration tests
- Performance tests
- E2E tests (Playwright)

## [0.9.0] - 2024-01-10

### Added
- Initial drift detection
- Basic reflection logging
- Alert system
- PostgreSQL backend

## [0.1.0] - 2023-12-01

### Added
- Project inception
- Alpha release
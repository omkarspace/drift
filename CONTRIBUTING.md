# Contributing to Darpan

Thank you for your interest in contributing!

## Quick Start

```bash
# Clone the repo
git clone https://github.com/darpan-ai/darpan.git
cd darpan

# Install dev dependencies
pip install -r model_api/requirements-dev.txt
cd frontend && npm install

# Start dev environment
make dev
```

## Code Style

### Python
- Format with `black`
- Lint with `ruff`
- Type check with `mypy`
- Max line length: 88 (Black default)

### TypeScript/React
- Format with Prettier
- Lint with ESLint
- Use functional components with hooks
- Follow existing patterns in codebase

## Project Structure

```
darpan/
├── model_api/          # FastAPI backend
│   ├── app/
│   │   ├── routers/   # API endpoints
│   │   ├── models/    # Pydantic models
│   │   └── services/  # Business logic
│   └── tests/          # Backend tests
├── sdk/               # Python SDK
│   └── darpan_sdk/
├── frontend/          # Next.js frontend
│   ├── app/          # App router pages
│   ├── components/   # React components
│   └── tests/        # Frontend tests
└── kubernetes/       # K8s manifests
```

## Making Changes

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Make** your changes
4. **Test** with `make test`
5. **Lint** with `make lint`
6. **Commit** with clear messages
7. **Push** and create a PR

## Adding New Features

### Backend
1. Add router in `model_api/app/routers/`
2. Add tests in `model_api/tests/`
3. Update OpenAPI spec

### Frontend
1. Add page in `frontend/app/(app)/`
2. Add component in `frontend/components/`
3. Add tests in `frontend/tests/`

### SDK
1. Add module in `sdk/darpan_sdk/`
2. Add tests in `tests/`
3. Update docs

## Testing

```bash
# Backend tests
make test

# Frontend tests
cd frontend && npm run test

# E2E tests
cd frontend && npx playwright test

# Performance tests
pytest tests/test_performance.py -v -m performance
```

## Commit Messages

Use conventional commits:

```
feat: add new feature
fix: fix a bug
docs: update documentation
style: code style changes
refactor: code refactoring
test: add tests
chore: maintenance
```

## Code Review

- PRs require 1 approval
- All CI checks must pass
- No merge conflicts

## Getting Help

- Discord: https://discord.gg/darpan
- Issues: https://github.com/darpan-ai/darpan/issues
- Docs: https://docs.darpan.ai

## License

MIT - see LICENSE file
# Darpan ML & LLM Observability Platform — Development Commands

.PHONY: help install dev down test test-math lint typecheck format migrate seed clean

help:
	@echo "Darpan Platform Commands:"
	@echo "  make install      Install backend, SDK, and frontend dependencies"
	@echo "  make dev          Start full local stack with Docker Compose"
	@echo "  make down         Stop Docker Compose services"
	@echo "  make test         Run backend and SDK test suites"
	@echo "  make test-math    Run fast unit tests for drift & evaluation math"
	@echo "  make lint         Run Ruff (Python) and ESLint (TypeScript)"
	@echo "  make typecheck    Run MyPy (Python) and tsc (TypeScript)"
	@echo "  make format       Format Python (Black) and frontend (Prettier)"
	@echo "  make migrate      Run Alembic database migrations"
	@echo "  make seed         Seed local database with sample models & drift data"
	@echo "  make clean        Remove local build and cache artifacts"

install:
	pip install -r backend/requirements.txt
	pip install -e ./sdk
	cd frontend && npm install

dev:
	docker compose up -d --build

down:
	docker compose down

test:
	cd backend && pytest tests/ -v --cov=app
	pytest tests/test_sdk_integration.py -v

test-math:
	PYTHONPATH=backend python -m unittest backend/tests/test_drift_math.py -v

lint:
	ruff check backend/ sdk/ mcp-server/
	cd frontend && npm run lint

typecheck:
	mypy backend/app --ignore-missing-imports
	cd frontend && npm run typecheck

format:
	black backend/ sdk/ mcp-server/
	cd frontend && npm run format

migrate:
	cd backend && alembic upgrade head

seed:
	python scripts/seed_db.py

clean:
	find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
	find . -type d -name ".pytest_cache" -exec rm -rf {} + 2>/dev/null || true
	rm -rf frontend/.next

.DEFAULT_GOAL := help

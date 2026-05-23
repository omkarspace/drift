# Darpan Makefile
# Quick commands for development

.PHONY: help install dev test lint build docker-up docker-down deploy clean

help:
	@echo "Darpan ML Platform - Available Commands"
	@echo ""
	@echo "  make install      Install all dependencies"
	@echo "  make dev         Start development environment"
	@echo "  make test        Run all tests"
	@echo "  make lint        Run linters"
	@echo "  make build       Build Docker images"
	@echo "  make docker-up   Start Docker services"
	@echo "  make docker-down Stop Docker services"
	@echo "  make deploy      Deploy to production"
	@echo "  make clean       Clean up caches"
	@echo ""

install:
	@echo "Installing dependencies..."
	@echo "Installing Python..."
	@pip install -r model_api/requirements.txt
	@pip install -r sdk/requirements.txt
	@echo "Installing Node..."
	@cd frontend && npm install

dev:
	@echo "Starting development services..."
	@docker compose -f docker-compose.yml -f development/docker-compose.dev.yml up -d --build

test:
	@echo "Running tests..."
	@echo "Backend tests..."
	@cd model_api && pytest tests/ -v --cov=app
	@echo "SDK tests..."
	@cd sdk && python -m pytest ../tests/test_sdk_integration.py -v || true

test-unit:
	@cd model_api && pytest tests/ -v -m unit

test-integration:
	@cd model_api && pytest tests/ -v -m integration

lint:
	@echo "Running linters..."
	@ruff check model_api/ sdk/
	@cd frontend && npm run lint

typecheck:
	@echo "Running type checks..."
	@mypy model_api/app --ignore-missing-imports || true
	@cd frontend && npm run typecheck

format:
	@echo "Formatting code..."
	@black model_api/ sdk/
	@cd frontend && npm run format

build:
	@echo "Building Docker images..."
	@docker compose -f docker-compose.prod.yml build

docker-up:
	@echo "Starting Docker services..."
	@docker compose -f docker-compose.prod.yml up -d

docker-down:
	@echo "Stopping Docker services..."
	@docker compose -f docker-compose.prod.yml down

logs:
	@docker compose logs -f

logs-api:
	@docker compose logs -f api

logs-frontend:
	@docker compose logs -f frontend

migrate:
	@cd model_api && alembic upgrade head

migrate-create:
	@cd model_api && alembic revision --autogenerate -m "$(NAME)"

shell-api:
	@docker compose exec api /bin/bash

shell-db:
	@docker compose exec db psql -U postgres

deploy:
	@echo "Deploying to production..."
	@./scripts/deploy.sh

clean:
	@echo "Cleaning up..."
	@find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
	@find . -type f -name "*.pyc" -delete 2>/dev/null || true
	@find . -type d -name ".pytest_cache" -exec rm -rf {} + 2>/dev/null || true
	@cd frontend && rm -rf .next

# Kubernetes
k8s-deploy:
	@echo "Deploying to Kubernetes..."
	@kubectl apply -f kubernetes/

k8s-delete:
	@echo "Removing from Kubernetes..."
	@kubectl delete -f kubernetes/

k8s-logs:
	@echo "Getting Kubernetes logs..."
	@kubectl logs -l app=darpan -f

# CLI
cli:
	@python scripts/darpan_cli.py --help

# Database
db-reset:
	@echo "Resetting database..."
	@cd model_api && alembic downgrade base && alembic upgrade head

db-seed:
	@echo "Seeding database..."
	@python scripts/seed_db.py

# Development shortcuts
alias:
	@echo "Shell aliases for convenience:"
	@echo "  alias d='docker compose'"
	@echo "  alias d-logs='docker compose logs -f'"
	@echo "  alias k='kubectl'"
	@echo "  alias darpan='python scripts/darpan_cli.py'"

.DEFAULT_GOAL := help
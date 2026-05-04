.PHONY: help install test lint format run migrate DB-up DB-down docker-build docker-up docker-down clean

help:
	@echo "Darpan - ML Observability Platform"
	@echo ""
	@echo "Available commands:"
	@echo "  make install      - Install dependencies"
	@echo "  make test        - Run tests"
	@echo "  make lint        - Run linters"
	@echo "  make format      - Format code"
	@echo "  make run         - Run development server"
	@echo "  make migrate    - Run database migrations"
	@echo "  make DB-up      - Start PostgreSQL & Redis"
	@echo "  make DB-down   - Stop PostgreSQL & Redis"
	@echo "  make docker-build  - Build Docker image"
	@echo "  make docker-up  - Start all services"
	@echo "  make docker-down - Stop all services"
	@echo "  make clean     - Clean generated files"

# Installation
install:
	pip install -r model_api/requirements.txt
	pip install -r model_api/requirements-dev.txt

# Testing
test:
	pytest model_api/tests/ -v --cov=app --cov-report=html

# Linting
lint:
	ruff check model_api/app/
	black --check model_api/app/
	isort --check model_api/app/

# Formatting
format:
	black model_api/app/
	isort model_api/app/
	ruff check model_api/app/ --fix

# Development server
run:
	uvicorn app.main:app --reload --port 8000

# Database migrations
migrate:
	alembic upgrade head

# Local database
DB-up:
	docker-compose up -d postgres redis

DB-down:
	docker-compose down

# Docker
docker-build:
	docker build -t darpan/api:latest .

docker-up:
	docker-compose up -d

docker-down:
	docker-compose down -v

# Clean
clean:
	find . -type d -name "__pycache__" -exec rm -rf {} +
	find . -type f -name "*.pyc" -delete
	find . -type f -name "*.pyo" -delete
	rm -rf htmlcov/ .coverage .pytest_cache/
	rm -rf .ruff_cache/
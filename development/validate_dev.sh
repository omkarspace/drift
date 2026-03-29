#!/usr/bin/env bash
set -euo pipefail

echo "Validating local dev stack (Docker Compose)"

# Check if docker is available
if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is not installed. Please install Docker to run the development stack."; exit 1
fi

# Check containers status via docker-compose.dev.yml
echo "Checking services with docker-compose..."
docker compose -f drift/development/docker-compose.dev.yml ps

echo "Health checks (in-container):"
if curl -sS http://localhost:8000/health | head -n 1 >/dev/null 2>&1; then
  echo "- Model API health: UP"
else
  echo "- Model API health: DOWN or not reachable yet"
fi

if curl -sS http://localhost:3000/health | head -n 1 >/dev/null 2>&1; then
  echo "- Frontend health: UP (if it exposes health)"
else
  echo "- Frontend health: DOWN or not accessible yet"
fi

echo "Dev validation complete. Use the UI at http://localhost:3000 and API at http://localhost:8000."

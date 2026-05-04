# Darpan - ML Observability Platform
# Multi-stage build for production

# ========================
# Stage 1: Dependencies
# ========================
FROM python:3.11-slim AS dependencies

WORKDIR /app

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create虚拟 environment
RUN python -m venv /opt/venv
ENV VIRTUAL_ENV=/opt/venv
ENV PATH=/opt/venv/bin:$PATH

# Install Python dependencies
COPY model_api/requirements.txt model_api/requirements-dev.txt ./
RUN pip install --no-cache-dir -r model_api/requirements.txt


# ========================
# Stage 2: Builder
# ========================
FROM dependencies AS builder

# Pre-compile Python bytecode
RUN python -c "import compileall; compileall('/app')"


# ========================
# Stage 3: Production
# ========================
FROM python:3.11-slim AS production

WORKDIR /app

# Install runtime dependencies only
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd -m -u 1000 appuser

# Copy virtual environment from dependencies
COPY --from=dependencies /opt/venv /opt/venv
ENV VIRTUAL_ENV=/opt/venv
ENV PATH=/opt/venv/bin:$PATH

# Copy application
COPY --from=builder /app /app
COPY --chown=appuser:appuser model_api/ model_api/
COPY --chown=appuser:appuser data /app/data
COPY --chown=appuser:appuser logs /app/logs

WORKDIR /app

# Switch to non-root user
USER appuser

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# Run the application
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
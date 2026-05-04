# Darpan MCP Server Dockerfile (production-ready with non-root runtime)
FROM python:3.10-slim

# Create non-root runtime user and group
RUN groupadd -r appgroup && useradd -r -g appgroup -d /app -s /bin/bash appuser
RUN mkdir -p /app && chown -R appuser:appgroup /app

WORKDIR /app

# Install system dependencies if any
RUN apt-get update && apt-get install -y \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install (run as root to install dependencies)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy server code
COPY darpan_mcp.py .

# Environment variables (Defaults - should be overridden in K8s)
ENV DARPAN_API_URL="http://darpan-api:8000"
ENV DARPAN_API_KEY=""
ENV PORT=8001

# Expose port (for SSE transport)
EXPOSE 8001

# Switch to non-root user for runtime
USER appuser

# Run server
CMD ["python", "darpan_mcp.py"]

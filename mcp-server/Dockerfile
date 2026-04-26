# Darpan MCP Server Dockerfile
FROM python:3.10-slim

WORKDIR /app

# Install system dependencies if any
RUN apt-get update && apt-get install -y \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install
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

# Run server
# Note: Use mcp.run() with transport selection logic if added, 
# or default to stdio if used as a sidecar. 
# For independent deployment, we assume SSE transport logic is handled.
CMD ["python", "darpan_mcp.py"]

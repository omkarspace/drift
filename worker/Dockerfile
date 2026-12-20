# Monitoring worker Dockerfile (production-ready with non-root runtime)
FROM python:3.11-slim

RUN groupadd -r appgroup && useradd -r -g appgroup -d /app -s /bin/bash appuser
RUN mkdir -p /app && chown -R appuser:appgroup /app

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY evidently_job.py ./
COPY monitor_loop.py ./

USER appuser
CMD ["python", "monitor_loop.py"]

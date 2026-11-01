# ==============================================================================
# MUNASHI TOOLBOX — PRODUCTION BACKEND DOCKERFILE
# Multi-stage, GeoDjango/PostGIS compatible, secure non-root execution
# ==============================================================================

FROM python:3.14-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DEBIAN_FRONTEND=noninteractive

WORKDIR /app

# Install system dependencies for GeoDjango, PostGIS, and compilation
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    g++ \
    libpq-dev \
    postgresql-client \
    libgdal-dev \
    gdal-bin \
    libgeos-dev \
    libproj-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt gunicorn uvicorn[standard] psycopg[binary]

# Copy application source
COPY . .

# Create non-root user and media/static directories
RUN adduser --disabled-password --gecos "" munashi && \
    mkdir -p /app/media /app/static && \
    chown -R munashi:munashi /app

USER munashi

EXPOSE 8000

HEALTHCHECK --interval=10s --timeout=5s --start-period=15s --retries=3 \
    CMD curl -f http://127.0.0.1:8000/api/v1/health/ || exit 1

CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "4", "--timeout", "120"]

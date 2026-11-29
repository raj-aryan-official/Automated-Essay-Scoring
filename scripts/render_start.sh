#!/usr/bin/env bash
# ==============================================================================
# Render Production Startup Script
# Automatically seeds database, starts embedded scoring worker, and launches Uvicorn
# ==============================================================================
set -e

echo "=== Automated Essay Scoring — Render Production Startup ==="

# Ensure backend and inference directories are on PYTHONPATH
export PYTHONPATH="${PYTHONPATH}:$(pwd)/backend:$(pwd)/inference"
export INFERENCE_DEVICE="${INFERENCE_DEVICE:-cpu}"
export EMBEDDED_WORKER="true"
export LOW_MEMORY_MODE="true"

PORT="${PORT:-8000}"
echo "Launching FastAPI Uvicorn ASGI server on 0.0.0.0:${PORT}..."
exec python -m uvicorn app.main:app --host 0.0.0.0 --port "${PORT}" --app-dir backend

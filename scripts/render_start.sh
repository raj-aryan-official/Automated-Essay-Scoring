#!/usr/bin/env bash
# ==============================================================================
# Render Production Startup Script
# Automatically seeds database, starts background scoring worker, and launches Uvicorn
# ==============================================================================
set -e

echo "=== Automated Essay Scoring — Render Production Startup ==="

# Ensure backend and inference directories are on PYTHONPATH
export PYTHONPATH="${PYTHONPATH}:$(pwd)/backend:$(pwd)/inference"
export INFERENCE_DEVICE="${INFERENCE_DEVICE:-cpu}"

echo "Configuring database seeds..."
python -m app.scripts.seed_prompts || echo "Prompt seed completed or already present."
python -m app.scripts.seed_users || echo "User seed completed or already present."

echo "Starting async scoring worker in background..."
python inference/worker.py &
WORKER_PID=$!
echo "Scoring worker daemon started (PID: ${WORKER_PID})"

# Trap SIGTERM and SIGINT to cleanly terminate the background worker on container shutdown
cleanup() {
    echo "Stopping background worker process (PID: ${WORKER_PID})..."
    kill -TERM "${WORKER_PID}" 2>/dev/null || true
    wait "${WORKER_PID}" 2>/dev/null || true
    echo "Worker process stopped."
}
trap cleanup SIGTERM SIGINT

PORT="${PORT:-8000}"
echo "Launching FastAPI Uvicorn ASGI server on 0.0.0.0:${PORT}..."
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT}" --app-dir backend

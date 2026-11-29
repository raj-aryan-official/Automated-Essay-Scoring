"""Main FastAPI application entry point."""

from __future__ import annotations

import logging
import os
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from app.api.deps import get_async_db, get_db
from app.api.v1 import api_router
from app.core.config import settings

logger = logging.getLogger(__name__)

_startup_seeded = False


def _background_startup():
    """Background startup task to ensure fast port binding (<100ms) without blocking Render health check."""
    try:
        from app.core.database import init_db
        from app.scripts.seed_prompts import seed_prompts
        from app.scripts.seed_users import seed_users

        logger.info("Verifying database schema...")
        init_db()
        logger.info("Seeding prompts...")
        seed_prompts()
        logger.info("Seeding users...")
        seed_users()
        logger.info("All startup database initialization completed successfully.")
    except Exception as exc:
        logger.warning("Startup seeding skipped: %s", exc)

    enable_embedded = os.getenv("EMBEDDED_WORKER", "true").lower() in ("1", "true", "yes")
    if enable_embedded:
        try:
            from worker import run_worker_daemon
            worker_thread = threading.Thread(
                target=run_worker_daemon,
                kwargs={"poll_interval": 3.0},
                daemon=True,
                name="embedded-scoring-worker",
            )
            worker_thread.start()
            logger.info("Embedded scoring worker daemon thread started successfully.")
        except Exception as w_exc:
            logger.warning("Could not start embedded worker thread: %s", w_exc)


# WHY: Guarantees immediate (<100ms) port binding while running schema and seed checks asynchronously
@asynccontextmanager
async def lifespan(app: FastAPI):
    global _startup_seeded
    if not _startup_seeded:
        _startup_seeded = True
        init_thread = threading.Thread(
            target=_background_startup,
            daemon=True,
            name="startup-init-thread",
        )
        init_thread.start()

    logger.info("FastAPI application startup ready, serving requests immediately.")
    yield


# WHY: We use FastAPI as our ASGI framework for native async I/O, automatic Pydantic validation, and OpenAPI doc generation
app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Automated Essay Scoring REST API and Real-Time Assessment Engine",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# WHY: We enable CORS middleware with regex for all Vercel domains (*.vercel.app) to allow seamless cross-origin requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# WHY: We version-prefix all domain routes under /api/v1 and provide root aliases for backward compatibility
app.include_router(api_router, prefix=settings.API_V1_STR)
app.include_router(api_router)


@app.get("/", tags=["General"])
async def root():
    """Root entrypoint providing basic service discovery and links."""
    # WHY: We provide a lightweight discovery endpoint so load balancers and developers can immediately verify API availability and doc links
    return {
        "message": "Welcome to Automated Essay Scoring API",
        "docs": "/docs",
        "health": f"{settings.API_V1_STR}/health",
        "ready": f"{settings.API_V1_STR}/ready",
        "version": "1.0.0",
    }


@app.get(f"{settings.API_V1_STR}/docs", include_in_schema=False)
async def redirect_v1_docs():
    """Redirect legacy API v1 docs URL to canonical /docs."""
    # WHY: We redirect any legacy versioned docs requests directly to the canonical Swagger UI at /docs to prevent broken links
    return RedirectResponse(url="/docs")


# WHY: We re-export database dependency providers at the root module level for clean application-wide access
__all__ = ["app", "get_db", "get_async_db"]

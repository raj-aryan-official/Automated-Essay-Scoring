from __future__ import annotations

import json

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


# WHY: Centralized Pydantic BaseSettings configuration singleton loading typed environment variables from .env files or Docker environments.
class Settings(BaseSettings):
    # Base application metadata
    PROJECT_NAME: str = "Automated Essay Scoring"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    # Server configuration
    BACKEND_HOST: str = "0.0.0.0"  # nosec B104
    BACKEND_PORT: int = 8000

    # Authentication & Security
    JWT_SECRET: str = "replace_with_secure_random_secret_key"
    SECRET_KEY: str = "replace_with_secure_random_secret_key"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # Database URLs
    DATABASE_URL: str = (
        "postgresql+asyncpg://aes_user:aes_password@localhost:5432/aes_db"
    )
    DATABASE_SYNC_URL: str = "postgresql://aes_user:aes_password@localhost:5432/aes_db"

    # S3 / MinIO Object Storage
    S3_ENDPOINT: str = "http://localhost:9000"
    S3_ENDPOINT_URL: str = "http://localhost:9000"
    S3_BUCKET: str = "essay-documents"
    S3_BUCKET_NAME: str = "essay-documents"
    S3_ACCESS_KEY: str = "minioadmin"
    S3_SECRET_KEY: str = "minioadmin"
    S3_REGION: str = "us-east-1"

    # CORS & Frontend Origin configuration
    FRONTEND_ORIGIN: str = "https://newaes.vercel.app"
    BACKEND_CORS_ORIGINS: list[str] | str = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "https://newaes.vercel.app",
    ]

    # WHY: Pre-validator harmonizing alias environment variables (S3_ENDPOINT vs S3_ENDPOINT_URL, JWT_SECRET vs SECRET_KEY) and syncing sync/async DB connection strings.
    @model_validator(mode="before")
    @classmethod
    def assemble_settings(cls, data: dict):
        if not isinstance(data, dict):
            return data

        # Harmonize S3_ENDPOINT and S3_ENDPOINT_URL
        default_s3_ep = "http://localhost:9000"
        s3_ep = data.get("S3_ENDPOINT") or data.get("s3_endpoint")
        s3_ep_url = data.get("S3_ENDPOINT_URL") or data.get("s3_endpoint_url")
        if (
            s3_ep_url
            and s3_ep_url != default_s3_ep
            and (not s3_ep or s3_ep == default_s3_ep)
        ):
            s3_final_ep = s3_ep_url
        else:
            s3_final_ep = s3_ep or s3_ep_url
        if s3_final_ep:
            data["S3_ENDPOINT"] = s3_final_ep
            data["S3_ENDPOINT_URL"] = s3_final_ep

        # Harmonize S3_BUCKET and S3_BUCKET_NAME
        default_bucket = "essay-documents"
        s3_b = data.get("S3_BUCKET") or data.get("s3_bucket")
        s3_b_name = data.get("S3_BUCKET_NAME") or data.get("s3_bucket_name")
        if (
            s3_b_name
            and s3_b_name != default_bucket
            and (not s3_b or s3_b == default_bucket)
        ):
            s3_final_b = s3_b_name
        else:
            s3_final_b = s3_b or s3_b_name
        if s3_final_b:
            data["S3_BUCKET"] = s3_final_b
            data["S3_BUCKET_NAME"] = s3_final_b

        # Harmonize JWT_SECRET and SECRET_KEY
        default_secret = "replace_with_secure_random_secret_key"
        jwt_sec = data.get("JWT_SECRET") or data.get("jwt_secret")
        sec_key = data.get("SECRET_KEY") or data.get("secret_key")
        if (
            sec_key
            and sec_key != default_secret
            and (not jwt_sec or jwt_sec == default_secret)
        ):
            final_sec = sec_key
        else:
            final_sec = jwt_sec or sec_key
        if final_sec:
            data["JWT_SECRET"] = final_sec
            data["SECRET_KEY"] = final_sec

        # Harmonize and normalize DATABASE_URL (async) and DATABASE_SYNC_URL (sync)
        default_sync = "postgresql://aes_user:aes_password@localhost:5432/aes_db"
        default_async = (
            "postgresql+asyncpg://aes_user:aes_password@localhost:5432/aes_db"
        )
        raw_db_url = data.get("DATABASE_URL") or data.get("database_url") or default_async
        raw_sync_url = data.get("DATABASE_SYNC_URL") or data.get("database_sync_url")

        # If placeholder credentials from examples are detected, fallback to sqlite immediately to prevent 20s DNS blocking
        if (
            "@HOST" in raw_db_url
            or "USERNAME:PASSWORD" in raw_db_url
            or "HOST:5432" in raw_db_url
            or "@HOST" in (raw_sync_url or "")
            or "USERNAME:PASSWORD" in (raw_sync_url or "")
        ):
            raw_db_url = "sqlite:///./local_dev.db"
            raw_sync_url = "sqlite:///./local_dev.db"

        # Fix cloud provider formats (e.g. Render / Supabase 'postgres://')
        normalized_async = raw_db_url
        if normalized_async.startswith("postgres://"):
            normalized_async = normalized_async.replace("postgres://", "postgresql+asyncpg://", 1)
        elif normalized_async.startswith("postgresql://") and not normalized_async.startswith("postgresql+"):
            normalized_async = normalized_async.replace("postgresql://", "postgresql+asyncpg://", 1)
        
        # Auto-append external domain if internal hostname is used across regions
        if "@dpg-dc3i1nsipgvc738njchg-a" in normalized_async and "render.com" not in normalized_async:
            normalized_async = normalized_async.replace(
                "@dpg-dc3i1nsipgvc738njchg-a",
                "@dpg-dc3i1nsipgvc738njchg-a.singapore-postgres.render.com"
            )

        # Strip ssl/sslmode from asyncpg URL because asyncpg receives ssl via connect_args
        if "?" in normalized_async:
            base_url, query_str = normalized_async.split("?", 1)
            query_params = [
                p for p in query_str.split("&")
                if not (p.startswith("ssl=") or p.startswith("sslmode="))
            ]
            normalized_async = base_url + ("?" + "&".join(query_params) if query_params else "")
        data["DATABASE_URL"] = normalized_async

        if raw_db_url.startswith("sqlite"):
            data["DATABASE_SYNC_URL"] = "sqlite:///./local_dev.db"
        elif not raw_sync_url or raw_sync_url == "sqlite:///./local_dev.db" or (raw_sync_url == default_sync and raw_db_url != default_async):
            sync_derived = normalized_async.replace("+asyncpg", "").replace("asyncpg://", "postgresql://")
            if sync_derived.startswith("postgres://"):
                sync_derived = sync_derived.replace("postgres://", "postgresql://", 1)
            data["DATABASE_SYNC_URL"] = sync_derived
        elif raw_sync_url and raw_sync_url.startswith("postgres://"):
            data["DATABASE_SYNC_URL"] = raw_sync_url.replace("postgres://", "postgresql://", 1)
        elif raw_sync_url:
            data["DATABASE_SYNC_URL"] = raw_sync_url

        if data.get("DATABASE_SYNC_URL") and "@dpg-dc3i1nsipgvc738njchg-a" in data["DATABASE_SYNC_URL"] and "render.com" not in data["DATABASE_SYNC_URL"]:
            data["DATABASE_SYNC_URL"] = data["DATABASE_SYNC_URL"].replace(
                "@dpg-dc3i1nsipgvc738njchg-a",
                "@dpg-dc3i1nsipgvc738njchg-a.singapore-postgres.render.com"
            )

        # Parse BACKEND_CORS_ORIGINS if string
        cors = data.get("BACKEND_CORS_ORIGINS") or data.get("backend_cors_origins")
        if isinstance(cors, str):
            cors_str = cors.strip()
            if cors_str.startswith("[") and cors_str.endswith("]"):
                try:
                    data["BACKEND_CORS_ORIGINS"] = json.loads(cors_str)
                except Exception:
                    data["BACKEND_CORS_ORIGINS"] = [
                        item.strip().strip("'\"")
                        for item in cors_str.strip("[]").split(",")
                        if item.strip()
                    ]
            else:
                data["BACKEND_CORS_ORIGINS"] = [
                    item.strip().strip("'\"")
                    for item in cors_str.split(",")
                    if item.strip()
                ]

        return data

    # WHY: Dynamically computes normalized, unique CORS allowed origins without trailing slashes for Starlette/FastAPI middleware.
    @property
    def cors_origins(self) -> list[str]:
        """Returns normalized list of unique allowed CORS origins including FRONTEND_ORIGIN."""
        origins: list[str] = []
        if isinstance(self.BACKEND_CORS_ORIGINS, list):
            origins.extend(self.BACKEND_CORS_ORIGINS)
        elif isinstance(self.BACKEND_CORS_ORIGINS, str):
            origins.append(self.BACKEND_CORS_ORIGINS)

        if self.FRONTEND_ORIGIN and self.FRONTEND_ORIGIN not in origins:
            origins.append(self.FRONTEND_ORIGIN)

        # Normalize and remove trailing slashes for CORS matching
        normalized = []
        for origin in origins:
            cleaned = origin.rstrip("/")
            if cleaned and cleaned not in normalized:
                normalized.append(cleaned)
        return normalized

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env", "../../.env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="allow",
    )


# WHY: Application-wide settings singleton initialized at import time for zero-overhead access across modules.
settings = Settings()

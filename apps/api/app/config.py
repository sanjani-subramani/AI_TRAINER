"""Settings for the training clone backend. Values come from environment variables (or apps/api/.env).

Nothing here is a real credential: the JWT secret is generated on first start and kept in
apps/api/storage/ (git-ignored).
"""
from __future__ import annotations

import os
import secrets
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

API_DIR = Path(__file__).resolve().parents[1]
REPO_DIR = API_DIR.parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=str(API_DIR / ".env"), extra="ignore")

    # SQLite by default (laptop). Set DATABASE_URL=postgresql+psycopg://... for PostgreSQL.
    database_url: str = f"sqlite:///{(API_DIR / 'kcpl_training.db').as_posix()}"
    storage_dir: Path = API_DIR / "storage"
    content_dir: Path = REPO_DIR / "content"
    jwt_secret: str = ""
    # Same default lifetime as the real backend (JWT_EXPIRATION = 86400000 ms).
    jwt_expiration_ms: int = 86_400_000
    # Same as the real auth.email-code.expiration.hours default.
    email_code_expiration_hours: int = 48
    ai_service_url: str = "http://127.0.0.1:8100"
    cors_allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    max_upload_bytes: int = 10 * 1024 * 1024
    # Timezone used for dashboard date ranges (the real service uses the server's zone).
    app_timezone: str = "Asia/Kolkata"
    # Daily job: VOID for 3 months -> INACTIVE (sir, 14-12-2026). Tests switch it off and call it directly.
    lead_aging_job: bool = True


settings = Settings()
settings.storage_dir.mkdir(parents=True, exist_ok=True)


def _load_or_create_secret() -> str:
    if settings.jwt_secret:
        return settings.jwt_secret
    path = settings.storage_dir / "jwt_secret.txt"
    if path.exists():
        return path.read_text(encoding="utf-8").strip()
    value = secrets.token_urlsafe(64)  # HS512 needs a long key
    path.write_text(value, encoding="utf-8")
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass
    return value


JWT_SECRET = _load_or_create_secret()

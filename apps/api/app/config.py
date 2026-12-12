"""Settings for the clone backend. Values come from environment variables or the repo-root .env file."""
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

API_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = API_DIR.parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=str(REPO_ROOT / ".env"), extra="ignore")

    # SQLite by default so the clone runs with no Docker. Set to
    # postgresql+psycopg://kcpl:kcpl@localhost:5432/kcpl_training to use the docker-compose Postgres.
    database_url: str = f"sqlite:///{(API_DIR / 'kcpl_training.db').as_posix()}"
    jwt_secret: str = "change-me-in-.env"  # never used for anything real; training data only
    jwt_minutes: int = 60 * 12
    ai_url: str = "http://127.0.0.1:8100"
    storage_dir: str = str(API_DIR / "storage")
    content_dir: str = str(REPO_ROOT / "content")
    seed: int = 2026
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173"


settings = Settings()

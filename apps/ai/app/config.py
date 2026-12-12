"""AI service settings (env vars or repo-root .env)."""
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

AI_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = AI_DIR.parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=str(REPO_ROOT / ".env"), extra="ignore", env_prefix="")

    content_dir: str = str(REPO_ROOT / "content")
    # OpenAI-compatible endpoint. Default = local Ollama. Leave LLM_MODEL empty to run fully offline (rule-based).
    llm_base_url: str = "http://127.0.0.1:11434/v1"
    llm_model: str = "qwen3:8b"
    llm_api_key: str = "ollama"
    llm_timeout: float = 60.0
    # Speech: "browser" = Web Speech API in the trainee's browser (default, free).
    # "faster-whisper" = local model (pip install -r requirements-optional.txt).
    stt_engine: str = "browser"
    whisper_model: str = "small"
    ask_min_score: float = 2.0  # below this BM25 score the trainer says "I don't know"


settings = Settings()

"""OpenAI-compatible chat adapter (Ollama by default; Groq/Gemini free tiers only for staged data).

If no LLM is reachable every caller falls back to deterministic rule-based logic, and responses say so
(engine = "rules"). Nothing here ever calls a paid API.
"""
from __future__ import annotations

import re
import time

import httpx

from .config import settings

_status = {"checked": 0.0, "ok": False, "detail": ""}


def available() -> bool:
    if not settings.llm_model:
        return False
    # cache the check: 30 s when the LLM is up, 60 s when it is down (a refused connection is slow on Windows)
    if time.time() - _status["checked"] < (30 if _status["ok"] else 60):
        return bool(_status["ok"])
    try:
        r = httpx.get(f"{settings.llm_base_url}/models", headers={"Authorization": f"Bearer {settings.llm_api_key}"}, timeout=2)
        names = [m.get("id", "") for m in r.json().get("data", [])] if r.status_code == 200 else []
        ok = any(n == settings.llm_model or n.startswith(settings.llm_model.split(":")[0]) for n in names)
        _status.update(ok=ok, detail=f"models: {', '.join(names[:5])}" if names else f"HTTP {r.status_code}")
    except httpx.HTTPError as exc:
        _status.update(ok=False, detail=f"not reachable ({exc.__class__.__name__})")
    _status["checked"] = time.time()
    return bool(_status["ok"])


def status() -> dict:
    available()
    return {"model": settings.llm_model, "base_url": settings.llm_base_url, "ok": _status["ok"], "detail": _status["detail"]}


def chat(messages: list[dict], temperature: float = 0.3, max_tokens: int = 400) -> str | None:
    if not available():
        return None
    try:
        r = httpx.post(f"{settings.llm_base_url}/chat/completions",
                       headers={"Authorization": f"Bearer {settings.llm_api_key}"},
                       json={"model": settings.llm_model, "messages": messages, "temperature": temperature,
                             "max_tokens": max_tokens, "stream": False,
                             # Qwen3 / other "thinking" models: answer directly (much faster for short replies).
                             **({"reasoning_effort": settings.llm_reasoning_effort} if settings.llm_reasoning_effort else {})},
                       timeout=settings.llm_timeout)
        r.raise_for_status()
        text = r.json()["choices"][0]["message"]["content"]
        return re.sub(r"<think>.*?</think>", "", text, flags=re.S).strip()  # qwen3 thinking blocks
    except (httpx.HTTPError, KeyError, ValueError):
        return None

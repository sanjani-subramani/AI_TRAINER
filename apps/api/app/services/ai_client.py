"""Calls the separate AI service (apps/ai). The clone keeps working when the AI service is down;
only the AI features (Ask, teach-back grading by LLM, practice calls, compliance guard) report that it is offline."""
from __future__ import annotations

import httpx
from fastapi import HTTPException

from ..config import settings


def call(path: str, payload: dict, timeout: float = 60.0) -> dict:
    try:
        r = httpx.post(f"{settings.ai_url}{path}", json=payload, timeout=timeout)
    except httpx.HTTPError as exc:
        raise HTTPException(503, "The AI service is not running. Start it with scripts/start-all.ps1 (port 8100).") from exc
    if r.status_code >= 400:
        try:
            detail = r.json().get("detail", r.text)
        except ValueError:
            detail = r.text
        raise HTTPException(r.status_code, f"AI service: {detail}")
    return r.json()


def get(path: str, timeout: float = 5.0) -> dict | None:
    try:
        r = httpx.get(f"{settings.ai_url}{path}", timeout=timeout)
        return r.json() if r.status_code < 400 else None
    except httpx.HTTPError:
        return None

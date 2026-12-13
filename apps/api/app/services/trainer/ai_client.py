"""Calls the separate AI service (apps/ai, port 8100). The CRM clone keeps working when it is down; only the
AI features (Ask the Trainer, teach-back grading, practice calls, Compliance Guard, Call-to-Lesson) say so."""
from __future__ import annotations

import time

import httpx

from ...config import settings
from ...core.errors import BadRequest, BusinessException, ErrorCodes

OFFLINE = "The AI service is not running. Start it with scripts\\start-all.ps1 (it listens on port 8100)."


def call(path: str, payload: dict, timeout: float = 90.0) -> dict:
    try:
        r = httpx.post(f"{settings.ai_service_url}{path}", json=payload, timeout=timeout)
    except httpx.HTTPError as exc:
        raise BusinessException(ErrorCodes.AI_SERVICE_UNAVAILABLE, OFFLINE) from exc
    if r.status_code >= 400:
        try:
            detail = r.json().get("detail", r.text)
        except ValueError:
            detail = r.text
        if r.status_code in (400, 404, 422):
            raise BadRequest(f"AI service: {detail}")
        raise BusinessException(ErrorCodes.AI_SERVICE_UNAVAILABLE, f"AI service: {detail}")
    return r.json()


def timed_call(path: str, payload: dict, timeout: float = 90.0) -> tuple[dict, int]:
    start = time.perf_counter()
    out = call(path, payload, timeout)
    return out, int((time.perf_counter() - start) * 1000)


def post_file(path: str, data: dict, file_bytes: bytes, file_name: str, timeout: float = 180.0) -> dict:
    try:
        r = httpx.post(f"{settings.ai_service_url}{path}", data=data,
                       files={"audio": (file_name, file_bytes)}, timeout=timeout)
    except httpx.HTTPError as exc:
        raise BusinessException(ErrorCodes.AI_SERVICE_UNAVAILABLE, OFFLINE) from exc
    if r.status_code >= 400:
        try:
            detail = r.json().get("detail", r.text)
        except ValueError:
            detail = r.text
        if r.status_code >= 500:  # e.g. 501: no local speech model installed -> the browser is used instead
            raise BusinessException(ErrorCodes.AI_SERVICE_UNAVAILABLE, f"AI service: {detail}")
        raise BadRequest(f"AI service: {detail}")
    return r.json()


def get(path: str, timeout: float = 5.0) -> dict | None:
    try:
        r = httpx.get(f"{settings.ai_service_url}{path}", timeout=timeout)
        return r.json() if r.status_code < 400 else None
    except httpx.HTTPError:
        return None


def post_bytes(path: str, payload: dict, timeout: float = 120.0) -> bytes:
    """POST JSON, get raw bytes back (text-to-speech audio). 501 = model not installed on this machine."""
    try:
        r = httpx.post(f"{settings.ai_service_url}{path}", json=payload, timeout=timeout)
    except httpx.HTTPError as exc:
        raise BusinessException(ErrorCodes.AI_SERVICE_UNAVAILABLE, OFFLINE) from exc
    if r.status_code >= 400:
        try:
            detail = r.json().get("detail", r.text)
        except ValueError:
            detail = r.text
        raise BusinessException(ErrorCodes.AI_SERVICE_UNAVAILABLE, f"AI service: {detail}")
    return r.content

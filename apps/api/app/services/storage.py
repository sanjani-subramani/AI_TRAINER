"""File storage for attachments, voice notes and practice-call audio.

Default: local folder (apps/api/storage). MinIO (S3) is optional and documented in README; local
storage keeps everything on this machine, which is also what the brief requires for real recordings.
"""
from __future__ import annotations

import re
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile

from ..config import settings

MAX_BYTES = 15 * 1024 * 1024
ALLOWED = {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".csv", ".txt", ".doc", ".docx", ".xlsx",
           ".webm", ".ogg", ".wav", ".mp3", ".m4a"}


def save_upload(sandbox_id: int, folder: str, file: UploadFile) -> tuple[str, str]:
    name = file.filename or "file"
    ext = Path(name).suffix.lower() or ".bin"
    if ext not in ALLOWED:
        raise HTTPException(400, f"File type {ext} is not allowed")
    data = file.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(400, "File is larger than 15 MB")
    safe = re.sub(r"[^A-Za-z0-9._-]", "_", Path(name).stem)[:60]
    rel = Path(f"sandbox_{sandbox_id}") / folder / f"{uuid.uuid4().hex[:10]}_{safe}{ext}"
    full = Path(settings.storage_dir) / rel
    full.parent.mkdir(parents=True, exist_ok=True)
    full.write_bytes(data)
    return name, rel.as_posix()


def resolve(rel: str) -> Path:
    base = Path(settings.storage_dir).resolve()
    full = (base / rel).resolve()
    if base not in full.parents or not full.exists():
        raise HTTPException(404, "File not found")
    return full

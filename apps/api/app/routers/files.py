"""/api/v1/files (FileService) on local storage, and /api/v1/ai/extract-metadata (simulated).

GCS is replaced by the folder apps/api/storage/files/<sandbox>/. The signed URL is a local, short-lived
download link. TRAINING CLONE: download/delete check that the file belongs to the caller's sandbox
(owner check; the real API lets anyone with the permission read any path).
"""
from __future__ import annotations

import hashlib
import hmac
import mimetypes
import re
import time
from pathlib import Path

from fastapi import APIRouter, Depends, File, Query, UploadFile
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import JWT_SECRET, settings
from ..core.auth import authorize
from ..core.context import LoginContext
from ..core.errors import BusinessException, ErrorCodes, ok
from ..core.ids import next_id
from ..core.serialize import now_utc
from ..db import get_db
from ..models import StoredFile

router = APIRouter(prefix="/api/v1/files", tags=["Files"], dependencies=[Depends(authorize)])
public_router = APIRouter(tags=["Files"])
ai_router = APIRouter(prefix="/api/v1/ai", tags=["AI"], dependencies=[Depends(authorize)])

ALLOWED_TYPES = [
    "image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp", "application/pdf", "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024
SIGNED_URL_SECONDS = 15 * 60


def storage_root() -> Path:
    root = Path(settings.storage_dir) / "files"
    root.mkdir(parents=True, exist_ok=True)
    return root


def _disk_path(sandbox: str, object_path: str) -> Path:
    clean = object_path.lstrip("/")
    if ".." in Path(clean).parts:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, "File path must not be blank.")
    return storage_root() / sandbox / clean


def save_bytes(db: Session, ctx: LoginContext, base_path: str, file_name: str, data: bytes,
               content_type: str | None) -> dict:
    sanitised = re.sub(r"\s+", "_", file_name or "file")
    object_path = f"{base_path}/{sanitised}" if base_path else sanitised
    target = _disk_path(ctx.sandbox, object_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    try:
        target.write_bytes(data)
    except OSError as exc:
        raise BusinessException(ErrorCodes.FILE_STORAGE_ERROR, "File upload failed. Please try again.") from exc
    row = db.scalar(select(StoredFile).where(StoredFile.sandbox_id == ctx.sandbox, StoredFile.path == object_path))
    if row is None:
        row = StoredFile(sandbox_id=ctx.sandbox, id=next_id(db, StoredFile, ctx.sandbox), path=object_path)
        db.add(row)
    row.file_name = sanitised
    row.content_type = content_type
    row.size_bytes = len(data)
    row.uploaded_by = ctx.user_name
    row.created_at = now_utc()
    db.commit()
    return {"fileName": sanitised, "fileUrl": object_path, "contentType": content_type}


def _validate_path(path: str | None) -> str:
    if path is None or not path.strip():
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, "File path must not be blank.")
    return path.strip().lstrip("/")


def _owned(db: Session, sandbox: str, path: str) -> StoredFile:
    row = db.scalar(select(StoredFile).where(StoredFile.sandbox_id == sandbox, StoredFile.path == path))
    if row is None or not _disk_path(sandbox, path).exists():
        raise BusinessException(ErrorCodes.FILE_STORAGE_ERROR,
                                "File download failed. Please verify the file path and try again.")
    return row


@router.post("/upload", status_code=201)
async def upload(entityId: str = Query(...), fileType: str = Query(...), file: UploadFile = File(...),  # noqa: N803
                 ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    data = await file.read()
    if not data:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, "Uploaded file must not be empty.")
    if len(data) > MAX_FILE_SIZE_BYTES:
        raise BusinessException(ErrorCodes.FILE_TOO_LARGE,
                                f"File size exceeds the 10 MB limit. Received: {len(data) // (1024 * 1024)} MB.")
    content_type = file.content_type
    if content_type is None or content_type not in ALLOWED_TYPES:
        raise BusinessException(ErrorCodes.FILE_TYPE_NOT_ALLOWED,
                                f"File type '{content_type}' is not permitted. Allowed types: JPEG, PNG, GIF, WEBP, PDF, DOC, DOCX.")
    return ok(save_bytes(db, ctx, f"{fileType}/{entityId}", file.filename or "file", data, content_type))


@router.get("/download")
def download(filePath: str | None = None, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):  # noqa: N803
    path = _validate_path(filePath)
    row = _owned(db, ctx.sandbox, path)
    data = _disk_path(ctx.sandbox, path).read_bytes()
    name = Path(path).name
    media = row.content_type or mimetypes.guess_type(name)[0] or "application/octet-stream"
    return Response(content=data, media_type=media, headers={"Content-Disposition": f'inline; filename="{name}"'})


def _sign(sandbox: str, path: str, expires: int) -> str:
    msg = f"{sandbox}|{path}|{expires}".encode()
    return hmac.new(JWT_SECRET.encode(), msg, hashlib.sha256).hexdigest()


@router.get("/signed-url")
def signed_url(filePath: str | None = None, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):  # noqa: N803
    path = _validate_path(filePath)
    try:
        _owned(db, ctx.sandbox, path)
    except BusinessException as exc:
        raise BusinessException(ErrorCodes.FILE_STORAGE_ERROR,
                                "Unable to generate a download URL. Please try again.") from exc
    expires = int(time.time()) + SIGNED_URL_SECONDS
    sig = _sign(ctx.sandbox, path, expires)
    from urllib.parse import quote

    return ok(f"/trainer/files/signed?sbx={quote(ctx.sandbox)}&path={quote(path)}&exp={expires}&sig={sig}")


@public_router.get("/trainer/files/signed")
def signed_download(sbx: str, path: str, exp: int, sig: str, db: Session = Depends(get_db)):
    if exp < time.time() or not hmac.compare_digest(sig, _sign(sbx, path, exp)):
        return Response(status_code=403, content="Link expired")
    row = db.scalar(select(StoredFile).where(StoredFile.sandbox_id == sbx, StoredFile.path == path))
    target = _disk_path(sbx, path)
    if row is None or not target.exists():
        return Response(status_code=404)
    return Response(content=target.read_bytes(), media_type=row.content_type or "application/octet-stream",
                    headers={"Content-Disposition": f'inline; filename="{Path(path).name}"'})


@router.delete("/delete", status_code=204)
def delete_file(filePath: str | None = None, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):  # noqa: N803
    path = _validate_path(filePath)
    row = db.scalar(select(StoredFile).where(StoredFile.sandbox_id == ctx.sandbox, StoredFile.path == path))
    if row is None:
        raise BusinessException(ErrorCodes.FILE_STORAGE_ERROR, "File deletion failed. Please try again.")
    target = _disk_path(ctx.sandbox, path)
    if target.exists():
        target.unlink()
    db.delete(row)
    db.commit()
    return Response(status_code=204)


# ------------------------------------------------------------------ AI extraction (simulated)
SUPPORTED_DOCS = {"aadhaar", "aadhar"}


@ai_router.post("/extract-metadata/{document_type}")
async def extract_metadata(document_type: str, file: UploadFile = File(...)):
    """SIMULATED: the real backend sends the image to Vertex AI (Google Cloud). The clone never does.
    It returns an empty result with a clear 'simulated' note, so the trainee types the details by hand."""
    if document_type.lower() not in SUPPORTED_DOCS:
        raise BusinessException(ErrorCodes.DOCUMENT_TYPE_NOT_SUPPORTED,
                                f"Document type '{document_type}' is not supported. Supported: aadhaar")
    await file.read()
    return ok({
        "aadhaarNumber": None, "name": None, "dateOfBirth": None, "yearOfBirth": None, "gender": None,
        "relationshipType": None, "relationName": None, "address": None, "pincode": None,
        "simulated": True,
        "note": "SIMULATED in the training clone: no AI reads the document. Please type the details.",
    })

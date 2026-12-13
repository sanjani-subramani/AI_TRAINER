"""Per-trainee practice sandboxes: copy the 'template' rows into a sandbox, or reset a sandbox to the template."""
from __future__ import annotations

import shutil
from pathlib import Path

from sqlalchemy import delete, insert, select
from sqlalchemy.orm import Session

from ..config import settings
from ..core.serialize import now_utc
from ..models import SANDBOXED_MODELS, TEMPLATE_SANDBOX, Sandbox


def copy_template(db: Session, target: str) -> None:
    for model in SANDBOXED_MODELS:
        table = model.__table__
        cols = [c for c in table.columns if c.name != "sandbox_id"]
        from sqlalchemy import literal

        src = select(literal(target).label("sandbox_id"), *cols).where(table.c.sandbox_id == TEMPLATE_SANDBOX)
        db.execute(insert(table).from_select(["sandbox_id", *[c.name for c in cols]], src))
    template_files = Path(settings.storage_dir) / "files" / TEMPLATE_SANDBOX
    if template_files.exists():
        shutil.copytree(template_files, Path(settings.storage_dir) / "files" / target, dirs_exist_ok=True)


def clear_sandbox(db: Session, sandbox: str) -> None:
    for model in SANDBOXED_MODELS:
        db.execute(delete(model.__table__).where(model.__table__.c.sandbox_id == sandbox))
    folder = Path(settings.storage_dir) / "files" / sandbox
    if folder.exists() and sandbox != TEMPLATE_SANDBOX:
        shutil.rmtree(folder, ignore_errors=True)


def ensure_sandbox(db: Session, sandbox_id: str, owner: str | None) -> Sandbox:
    box = db.get(Sandbox, sandbox_id)
    if box is None:
        box = Sandbox(id=sandbox_id, owner_username=owner, created_at=now_utc())
        db.add(box)
        db.flush()
        copy_template(db, sandbox_id)
    return box


def reset_sandbox(db: Session, sandbox_id: str) -> None:
    if sandbox_id == TEMPLATE_SANDBOX:
        raise ValueError("The template sandbox cannot be reset")
    clear_sandbox(db, sandbox_id)
    copy_template(db, sandbox_id)
    box = db.get(Sandbox, sandbox_id)
    if box is not None:
        box.reset_at = now_utc()
    db.commit()

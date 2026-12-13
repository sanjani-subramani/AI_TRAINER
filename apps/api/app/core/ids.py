"""Id allocation for sandboxed tables (primary key = sandbox_id + id)."""
from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.orm import Session


def next_id(db: Session, model, sandbox: str) -> int:
    """Next free id inside one sandbox. Flushes first so ids given earlier in this session count."""
    db.flush()
    current = db.scalar(select(func.max(model.id)).where(model.sandbox_id == sandbox))
    return int(current or 0) + 1


class IdBlock:
    """Hands out consecutive ids for bulk inserts without a query per row."""

    def __init__(self, db: Session, model, sandbox: str):
        self._next = next_id(db, model, sandbox)

    def take(self) -> int:
        value = self._next
        self._next += 1
        return value

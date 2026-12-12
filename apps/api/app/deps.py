from fastapi import Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .db import get_db
from .models import Sandbox, User
from .roles import can
from .security import decode_token


def current_user(authorization: str | None = Header(default=None), db: Session = Depends(get_db)) -> User:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Please log in")
    try:
        payload = decode_token(authorization.split(" ", 1)[1])
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(401, "Session expired, please log in again") from exc
    user = db.get(User, int(payload["sub"]))
    if not user or not user.active:
        raise HTTPException(401, "User not found")
    return user


def sandbox_id(user: User = Depends(current_user), db: Session = Depends(get_db)) -> int:
    """The trainee's private sandbox. Seeded on first use."""
    from .seed import ensure_sandbox

    sb = db.scalar(select(Sandbox).where(Sandbox.user_id == user.id))
    if sb is None or sb.seeded_at is None:
        sb = ensure_sandbox(db, user)
    return sb.id


def require(module: str, action: str = "view"):
    def checker(user: User = Depends(current_user)) -> User:
        if not can(user.role, module, action):
            raise HTTPException(403, f"Your role cannot {action} in {module}")
        return user

    return checker

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import current_user
from ..models import Sandbox, User
from ..roles import ROLES, perms_for
from ..seed import ensure_sandbox
from ..security import create_token, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginIn(BaseModel):
    username: str
    password: str


def user_out(u: User, db: Session) -> dict:
    sb = db.scalar(select(Sandbox).where(Sandbox.user_id == u.id))
    return {
        "id": u.id, "username": u.username, "full_name": u.full_name, "role": u.role,
        "role_label": ROLES.get(u.role, {}).get("label", u.role), "is_trainee": ROLES.get(u.role, {}).get("trainee", False),
        "language": u.language, "branch_code": u.branch_code, "permissions": perms_for(u.role),
        "voice_consent": u.voice_consent, "sandbox_resets": sb.reset_count if sb else 0,
    }


@router.post("/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    u = db.scalar(select(User).where(User.username == body.username.strip().lower()))
    if not u or not verify_password(body.password, u.password_hash) or not u.active:
        raise HTTPException(401, "Invalid username or password")
    ensure_sandbox(db, u)  # seed the practice company on first login
    return {"token": create_token(u.id, u.role), "user": user_out(u, db)}


@router.get("/me")
def me(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return user_out(user, db)


class PrefsIn(BaseModel):
    language: str | None = None
    voice_consent: bool | None = None


@router.patch("/me")
def update_me(body: PrefsIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if body.language in ("en", "ta", "hi", "kn"):
        user.language = body.language
    if body.voice_consent is not None:
        user.voice_consent = body.voice_consent
    db.commit()
    return user_out(user, db)


class PasswordIn(BaseModel):
    old_password: str
    new_password: str


@router.post("/change-password")
def change_password(body: PasswordIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if not verify_password(body.old_password, user.password_hash):
        raise HTTPException(400, "Old password is wrong")
    if len(body.new_password) < 6:
        raise HTTPException(400, "New password must be at least 6 characters")
    user.password_hash = hash_password(body.new_password)
    db.commit()
    return {"ok": True}

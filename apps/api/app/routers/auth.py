"""/api/v1/auth: copy of the real AuthController + AuthService (raw bodies, not ApiResponse).

TRAINING CLONE differences (all fix known real-CRM gaps or remove real infrastructure):
- Logins are the clone's fake training logins, never real users.
- 'Emails' (reset links) go to the local dev mailbox (/trainer/dev/mailbox), nothing is sent.
- POST /reset/password needs the emailed code (`emailUniqueCode`), which the real endpoint does not.
"""
from __future__ import annotations

import base64
import binascii
import uuid
from datetime import timedelta

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..core.auth import employee_role
from ..core.security import create_access_token, hash_password, verify_password
from ..core.serialize import aware, now_utc
from ..db import get_db
from ..models import Employee, MailboxMessage, TrainingLogin
from ..services.page_docs import bundle_text, get_resource_bundle
from ..services.permissions import permissions_for_role

router = APIRouter(prefix="/api/v1/auth", tags=["Auth"])

MAX_FAILED_ATTEMPTS = 5
APP_HOST_URL = "http://localhost:5173"


def _login_bundle(db: Session):
    return get_resource_bundle(db, "LoginPage", "EN", "ADMIN")


@router.post("/login")
async def login(request: Request, db: Session = Depends(get_db)):
    body = await _json(request)
    user_name = (body.get("userName") or "").strip()
    password = body.get("password") or ""
    bundle = _login_bundle(db)
    user = db.scalar(select(TrainingLogin).where(TrainingLogin.user_name == user_name)) if user_name else None
    # AuthService.getValidAdminUser
    if user is None:
        msg = bundle_text(bundle, "userError", "error", "User not found")
        return JSONResponse(status_code=423, content={"message": msg})
    if (user.failed_attempts or 0) >= MAX_FAILED_ATTEMPTS:
        msg = bundle_text(bundle, "userLockedHours", "error", "Account locked due to too many failed attempts")
        return JSONResponse(status_code=423, content={"message": msg})
    if not user.active:
        msg = bundle_text(bundle, "userStatus", "error", "Employee deactivated")
        return JSONResponse(status_code=423, content={"message": msg})
    if not verify_password(password, user.pswd):
        user.failed_attempts = (user.failed_attempts or 0) + 1
        db.commit()
        msg = bundle_text(bundle, "userPassword", "error", "Invalid credentials")
        return JSONResponse(status_code=401, content={"message": msg})
    user.failed_attempts = 0
    db.commit()
    role = employee_role(db, user.home_sandbox, user.employee_id)
    token = create_access_token(user.user_name, user.employee_id, user.member_id, role, user.home_sandbox)
    permissions = permissions_for_role(db, user.home_sandbox, role)
    return {"token": token, "role": role, "permissions": permissions}


@router.post("/reset/password")
async def reset_password(request: Request, db: Session = Depends(get_db)):
    body = await _json(request)
    user_name = (body.get("userName") or "").strip()
    password = body.get("password") or ""
    code = _decode_code(body.get("emailUniqueCode") or body.get("code") or "")
    user = db.scalar(select(TrainingLogin).where(TrainingLogin.user_name == user_name)) if user_name else None
    # TRAINING CLONE: the emailed code is required (real gap: anyone could reset a password).
    if user is None or not code or not _code_valid(user, code):
        bundle = _login_bundle(db)
        msg = bundle_text(bundle, "emailConfirmation", "error", "Invalid or expired link")
        return JSONResponse(status_code=401, content={"message": msg})
    if len(password) < 6:
        return JSONResponse(status_code=400, content={"message": "Password must be at least 6 characters"})
    user.pswd = hash_password(password)
    user.failed_attempts = 0
    user.reset_code = None
    user.reset_code_at = None
    db.commit()
    return {"userName": user.user_name}


@router.get("/email-confirmation")
def email_confirmation(emailUniqueCode: str, db: Session = Depends(get_db)):  # noqa: N803 - real param name
    code = _decode_code(emailUniqueCode)
    user = db.scalar(select(TrainingLogin).where(TrainingLogin.reset_code == code)) if code else None
    if user is not None and _code_valid(user, code):
        # The real service clears the code here; the clone keeps it until the reset so the
        # reset call can prove it came from the emailed link.
        return {"userName": user.user_name}
    bundle = _login_bundle(db)
    msg = bundle_text(bundle, "emailConfirmation", "error", "Invalid or expired link")
    return JSONResponse(status_code=401, content=msg)


@router.post("/forgot-password")
def forgot_password(UserName: str, db: Session = Depends(get_db)):  # noqa: N803 - real param name
    bundle = _login_bundle(db)
    mail_bundle = get_resource_bundle(db, "emailTemplate", "EN", "ADMIN")
    header = bundle_text(mail_bundle, "resetLink", "label", "Password Reset")
    body_message = bundle_text(mail_bundle, "resetLink", "description", "Click the link to reset your password.")
    user = db.scalar(select(TrainingLogin).where(TrainingLogin.user_name == UserName.strip()))
    if user is None:
        return JSONResponse(status_code=404, content=bundle_text(bundle, "forgotPassword", "error", "User not found"))
    if not user.active or _employee_deactivated(db, user):
        return JSONResponse(status_code=401, content=bundle_text(bundle, "forgotPassword", "info", "Account deactivated"))
    code = str(uuid.uuid4())
    user.reset_code = code
    user.reset_code_at = now_utc()
    encoded = base64.urlsafe_b64encode(code.encode()).decode()
    link = f"{APP_HOST_URL}/auth/email-confirmation?emailUniqueCode={encoded}"
    db.add(MailboxMessage(
        to_user=user.user_name,
        subject="Password Reset (training mailbox - nothing was really sent)",
        body=f"{header} User,\n\n{body_message}\n{link}\n",
        created_at=now_utc(),
    ))
    db.commit()
    msg = bundle_text(bundle, "forgotPassword", "success", "Email sent successfully")
    return {"message": msg}


def _employee_deactivated(db: Session, user: TrainingLogin) -> bool:
    if not user.employee_id:
        return False
    status = db.scalar(select(Employee.employee_status).where(
        Employee.sandbox_id == user.home_sandbox, Employee.employee_id == user.employee_id))
    return (status or "").upper() == "DEACTIVATE"


def _code_valid(user: TrainingLogin, code: str) -> bool:
    if not user.reset_code or user.reset_code.lower() != code.lower() or not user.reset_code_at:
        return False
    return aware(user.reset_code_at) > now_utc() - timedelta(hours=settings.email_code_expiration_hours)


def _decode_code(value: str) -> str:
    value = (value or "").strip()
    if not value:
        return ""
    try:
        padded = value + "=" * (-len(value) % 4)
        decoded = base64.urlsafe_b64decode(padded.encode()).decode()
        uuid.UUID(decoded)
        return decoded
    except (binascii.Error, ValueError, UnicodeDecodeError):
        return value


async def _json(request: Request) -> dict:
    try:
        data = await request.json()
    except Exception:  # noqa: BLE001 - empty or bad JSON behaves like an empty body
        return {}
    return data if isinstance(data, dict) else {}

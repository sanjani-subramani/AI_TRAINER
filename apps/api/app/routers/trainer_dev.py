"""Clone-only helpers: who am I, my sandbox, reset practice data, unlock logins, local dev mailbox."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.auth import require_login
from ..core.context import LoginContext
from ..core.errors import AuthorizationError, BusinessException, ErrorCodes, ok
from ..core.serialize import iso_instant
from ..db import get_db
from ..models import MailboxMessage, Sandbox, TrainingLogin
from ..services.sandbox import reset_sandbox

router = APIRouter(prefix="/trainer", tags=["Trainer (clone only)"])


def _login_json(login: TrainingLogin) -> dict:
    return {
        "userName": login.user_name, "displayName": login.display_name, "trainingRole": login.training_role,
        "sandbox": login.home_sandbox, "employeeId": login.employee_id, "supervisor": login.supervisor_user_name,
        "locked": (login.failed_attempts or 0) >= 5, "active": login.active,
    }


def _require_staff(ctx: LoginContext) -> None:
    if ctx.training_role not in ("supervisor", "admin"):
        raise AuthorizationError(f"{ctx.user_name} user does not have access to trainer staff tools")


@router.get("/me")
def me(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    login = db.scalar(select(TrainingLogin).where(TrainingLogin.user_name == ctx.user_name))
    data = _login_json(login)
    data["role"] = ctx.role
    data["viewingSandbox"] = ctx.sandbox
    return ok(data)


@router.post("/sandbox/reset")
def reset_my_sandbox(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """'Reset my practice data': the caller's own sandbox goes back to the seed data."""
    if ctx.viewing_other:
        raise AuthorizationError("Viewing a trainee's practice data is read-only")
    reset_sandbox(db, ctx.home_sandbox)
    return ok({"sandbox": ctx.home_sandbox, "message": "Your practice data was reset."})


@router.get("/sandboxes")
def list_sandboxes(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    _require_staff(ctx)
    logins = db.scalars(select(TrainingLogin).order_by(TrainingLogin.id)).all()
    if ctx.training_role == "supervisor":
        logins = [lg for lg in logins if lg.training_role == "trainee" or lg.user_name == ctx.user_name]
    boxes = {b.id: b for b in db.scalars(select(Sandbox)).all()}
    out = []
    for lg in logins:
        box = boxes.get(lg.home_sandbox)
        item = _login_json(lg)
        item["resetAt"] = iso_instant(box.reset_at) if box else None
        out.append(item)
    return ok(out)


@router.post("/logins/{userName}/unlock")
def unlock_login(userName: str, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):  # noqa: N803
    """CLAUDE.md 6.3: in the clone a trainer can unlock an account locked after 5 failed logins."""
    _require_staff(ctx)
    login = db.scalar(select(TrainingLogin).where(TrainingLogin.user_name == userName))
    if login is None:
        raise BusinessException(ErrorCodes.RESOURCE_NOT_FOUND, f"Login not found: {userName}")
    if ctx.training_role == "supervisor" and login.training_role != "trainee":
        raise AuthorizationError(f"{ctx.user_name} user can only unlock trainee logins")
    login.failed_attempts = 0
    db.commit()
    return ok(_login_json(login))


@router.post("/sandboxes/{userName}/reset")
def reset_trainee_sandbox(userName: str, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):  # noqa: N803
    _require_staff(ctx)
    login = db.scalar(select(TrainingLogin).where(TrainingLogin.user_name == userName))
    if login is None:
        raise BusinessException(ErrorCodes.RESOURCE_NOT_FOUND, f"Login not found: {userName}")
    if ctx.training_role == "supervisor" and login.training_role != "trainee":
        raise AuthorizationError(f"{ctx.user_name} user can only reset trainee practice data")
    reset_sandbox(db, login.home_sandbox)
    return ok({"sandbox": login.home_sandbox})


@router.get("/dev/mailbox")
def mailbox(userName: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    """Local dev mailbox: the clone never sends email. Password-reset and welcome mails for practice logins
    land here. Only practice data is ever stored, and the API listens on localhost by default."""
    rows = db.scalars(select(MailboxMessage).where(MailboxMessage.to_user == userName.strip())
                      .order_by(MailboxMessage.id.desc()).limit(20)).all()
    return ok([{"id": m.id, "to": m.to_user, "subject": m.subject, "body": m.body,
                "createdAt": iso_instant(m.created_at)} for m in rows])

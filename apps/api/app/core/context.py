"""Per-request login context (the real LoginContext), kept in a context variable."""
from __future__ import annotations

from contextvars import ContextVar
from dataclasses import dataclass, field
from datetime import datetime

from .serialize import now_utc


@dataclass
class LoginContext:
    user_name: str
    training_role: str  # admin | supervisor | trainee
    home_sandbox: str
    sandbox: str  # sandbox this request reads/writes (home, or a trainee's when viewing)
    employee_id: str | None = None  # employee code
    member_id: str | None = None
    role: str | None = None  # CRM role (employee.roles_and_permission)
    display_name: str | None = None
    viewing_other: bool = False
    branch_ids: list[int] = field(default_factory=list)
    request_path: str | None = None
    req_start: datetime | None = None

    def current_user(self) -> str:
        """LoginContext.currentUserOrSystem(): the audit name stored in created_by / updated_by."""
        return self.employee_id or self.user_name


_current: ContextVar[LoginContext | None] = ContextVar("login_context", default=None)


def set_context(ctx: LoginContext | None) -> None:
    _current.set(ctx)


def get_context() -> LoginContext | None:
    return _current.get()


def current_user_or_system() -> str:
    ctx = _current.get()
    return ctx.current_user() if ctx else "SYSTEM"


def current_instant() -> datetime:
    return now_utc()

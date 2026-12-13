"""JwtTokenFilter + AuthorizationInterceptor of the real backend, as FastAPI dependencies.

- Public prefixes (as the real PUBLIC_PATH_PREFIXES): /api/v1/auth/, /api/v1/webhook, /page/, /actuator.
  The real list also has /api/v1/app-permissions; the clone checks permissions there
  (known real-CRM gap, see docs/ASSUMPTIONS.md A-104).
- Every other /api/v1 path: a valid JWT, then the role's permission for the route template
  (employee.roles_and_permission -> app_permission.perm_name -> api_permission.api).
- TRAINING CLONE: a supervisor or admin may *read* a trainee's sandbox by sending the header
  X-Training-Sandbox: <sandbox id>. Writes are refused while viewing.
"""
from __future__ import annotations

import jwt
from fastapi import Depends, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import ApiPermission, AppPermission, CompanyBranchConfig, Employee, Sandbox, TrainingLogin
from .context import LoginContext, set_context
from .errors import AuthorizationError
from .security import decode_token
from .serialize import now_utc

PUBLIC_PATH_PREFIXES = ("/api/v1/auth/", "/api/v1/webhook", "/page/", "/actuator")

# FastAPI path params cannot contain '-', so a few templates are renamed back to the Java form.
_TEMPLATE_ALIASES = {
    "{phone_number}": "{phone-number}",
    "{aadhaar_number}": "{aadhaar-number}",
    "{document_type}": "{document-type}",
}

READ_ONLY_POST_SUFFIXES = ("/list", "/memberSearchList")


def permission_path(template: str) -> str:
    for old, new in _TEMPLATE_ALIASES.items():
        template = template.replace(old, new)
    return template.strip().lower()


def route_template(request: Request) -> str:
    route = request.scope.get("route")
    return getattr(route, "path", None) or request.url.path


def _bearer(request: Request) -> str | None:
    header = request.headers.get("authorization") or ""
    if header.lower().startswith("bearer "):
        return header[7:].strip() or None
    return None


def employee_role(db: Session, sandbox: str, employee_code: str | None) -> str:
    """AuthService.determineRole: the employee's rolesAndPermission, or USER."""
    if not employee_code:
        return "USER"
    role = db.scalar(select(Employee.roles_and_permission).where(
        Employee.sandbox_id == sandbox, Employee.employee_id == employee_code))
    return role or "USER"


def has_permission(db: Session, sandbox: str, member_id: str | None, api_path: str) -> bool:
    """AppPermissionJpaRepository.hasPermission (native query, same joins)."""
    if not member_id:
        return False
    count = db.scalar(
        select(func.count())
        .select_from(Employee)
        .join(AppPermission, (func.lower(func.trim(Employee.roles_and_permission)) == func.lower(func.trim(AppPermission.role_name)))
              & (AppPermission.sandbox_id == Employee.sandbox_id))
        .join(ApiPermission, func.lower(func.trim(AppPermission.perm_name)) == func.lower(func.trim(ApiPermission.perm_name)))
        .where(Employee.sandbox_id == sandbox, Employee.member_id == member_id,
               ApiPermission.api == api_path.strip().lower())
    )
    return bool(count)


def employee_branch_ids(db: Session, sandbox: str, member_id: str | None) -> list[int]:
    """EmployeeService.getEmployeeBranches (execution + supervised branches)."""
    from ..services.employees import employee_branches

    return sorted(set(employee_branches(db, sandbox, member_id).values()))


def load_login(db: Session, request: Request, path: str) -> LoginContext:
    token = _bearer(request)
    if not token:
        raise AuthorizationError(f"User not logged in: {request.url.path}")
    try:
        claims = decode_token(token)
    except jwt.PyJWTError as exc:
        raise AuthorizationError(f"User not logged in: {request.url.path}") from exc
    login = db.scalar(select(TrainingLogin).where(TrainingLogin.user_name == claims.get("sub")))
    if login is None or not login.active:
        raise AuthorizationError(f"User not logged in: {request.url.path}")
    home = login.home_sandbox
    sandbox = home
    viewing_other = False
    requested = request.headers.get("x-training-sandbox")
    if requested and requested != home:
        if login.training_role not in ("supervisor", "admin"):
            raise AuthorizationError(f"{login.user_name} user does not have access to sandbox {requested}")
        if db.get(Sandbox, requested) is None:
            raise AuthorizationError(f"{login.user_name} user does not have access to sandbox {requested}")
        is_read = request.method == "GET" or (request.method == "POST" and path.endswith(READ_ONLY_POST_SUFFIXES))
        if not is_read:
            raise AuthorizationError("Viewing a trainee's practice data is read-only")
        sandbox = requested
        viewing_other = True
    return LoginContext(
        user_name=login.user_name,
        training_role=login.training_role,
        home_sandbox=home,
        sandbox=sandbox,
        employee_id=login.employee_id,
        member_id=login.member_id,
        role=employee_role(db, home, login.employee_id),
        display_name=login.display_name,
        viewing_other=viewing_other,
        request_path=path,
        req_start=now_utc(),
    )


def authorize(request: Request, db: Session = Depends(get_db)) -> LoginContext | None:
    """Router dependency for the real /api/v1 endpoints."""
    path = route_template(request)
    if path.startswith(PUBLIC_PATH_PREFIXES):
        set_context(None)
        return None
    ctx = load_login(db, request, path)
    ctx.branch_ids = (
        list(db.scalars(select(CompanyBranchConfig.id).where(CompanyBranchConfig.sandbox_id == ctx.sandbox)))
        if ctx.training_role == "admin" else employee_branch_ids(db, ctx.sandbox, ctx.member_id)
    )
    if not has_permission(db, ctx.home_sandbox, ctx.member_id, permission_path(path)):
        raise AuthorizationError(f"{ctx.user_name} user does not have access to API {permission_path(path)}")
    set_context(ctx)
    return ctx


def require_login(request: Request, db: Session = Depends(get_db)) -> LoginContext:
    """Router dependency for clone-only /trainer endpoints: any valid login, no API permission row needed."""
    path = route_template(request)
    ctx = load_login(db, request, path)
    set_context(ctx)
    return ctx


def require_permission(ctx: LoginContext, db: Session, perm_name: str) -> None:
    """Check one permission name directly (used by /trainer/crm endpoints that mirror a real screen)."""
    ok = db.scalar(
        select(func.count()).select_from(AppPermission).where(
            AppPermission.sandbox_id == ctx.home_sandbox,
            func.lower(func.trim(AppPermission.role_name)) == (ctx.role or "").strip().lower(),
            func.lower(AppPermission.perm_name) == perm_name.lower(),
        )
    )
    if not ok:
        raise AuthorizationError(f"{ctx.user_name} user does not have access to {perm_name}")

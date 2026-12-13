"""AppPermissionService + AuthService.getPermissionsForRole."""
from __future__ import annotations

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from ..core.context import current_user_or_system
from ..core.ids import IdBlock
from ..core.serialize import now_utc
from ..models import ApiPermission, AppPermission

SUPER_ADMIN = "SUPERADMIN"


def build_perm_name(page: str, action: str) -> str:
    return (f"{(page or '').lower().strip()}-{(action or '').lower().strip()}").replace(" ", "")


def _role_rows(db: Session, sandbox: str, role: str):
    return db.scalars(select(AppPermission).where(
        AppPermission.sandbox_id == sandbox,
        func.lower(func.trim(AppPermission.role_name)) == (role or "").strip().lower(),
    ).order_by(AppPermission.id)).all()


def permissions_for_role(db: Session, sandbox: str, role: str | None) -> list[str]:
    if not role or not role.strip():
        return []
    perms = sorted({p.perm_name for p in _role_rows(db, sandbox, role)})
    if not perms and role.upper() in ("ADMIN", SUPER_ADMIN):
        perms = sorted(set(db.scalars(select(ApiPermission.perm_name)).all()))
    return perms


def to_response(p: AppPermission) -> dict:
    return {"id": p.id, "roleName": p.role_name, "permName": p.perm_name, "category": p.category,
            "page": p.page, "action": p.action}


def get_permissions(db: Session, sandbox: str, role: str) -> list[dict]:
    """findByRoleName is case-sensitive on the role name in the real JPQL."""
    rows = db.scalars(select(AppPermission).where(
        AppPermission.sandbox_id == sandbox, AppPermission.role_name == role).order_by(AppPermission.id)).all()
    return [to_response(p) for p in rows]


def save_permissions(db: Session, sandbox: str, role: str, permissions: list[dict] | None) -> list[dict]:
    db.execute(delete(AppPermission).where(
        AppPermission.sandbox_id == sandbox,
        func.lower(func.trim(AppPermission.role_name)) == role.strip().lower()))
    ids = IdBlock(db, AppPermission, sandbox)
    by = current_user_or_system()
    now = now_utc()
    for req in permissions or []:
        db.add(AppPermission(
            sandbox_id=sandbox, id=ids.take(), role_name=role,
            perm_name=build_perm_name(req.get("page") or "", req.get("action") or ""),
            category=req.get("category"), page=req.get("page"), action=req.get("action"),
            last_modified_by=by, last_modified_on=now,
        ))
    db.commit()
    return get_permissions(db, sandbox, role)


def all_roles(db: Session, sandbox: str) -> list[str]:
    rows = db.scalars(select(AppPermission.role_name).where(AppPermission.sandbox_id == sandbox).distinct()).all()
    return sorted({r for r in rows if r and r.strip()})

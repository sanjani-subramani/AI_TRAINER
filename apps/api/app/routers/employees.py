"""/api/v1/employees: EmployeeController."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.auth import authorize
from ..core.context import LoginContext
from ..core.errors import ok
from ..core.search import search_page
from ..core.serialize import to_json
from ..db import get_db
from ..models import AppPermission, CompanyBranchConfig, Department
from ..services import employees as svc

router = APIRouter(prefix="/api/v1/employees", tags=["Employees"], dependencies=[Depends(authorize)])


async def _body(request: Request) -> dict:
    data = await request.json()
    return data if isinstance(data, dict) else {}


@router.post("/list")
async def employee_list(request: Request, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    search = svc.ensure_status_filter(await _body(request))
    return ok(search_page(svc.employee_list_rows(db, ctx.sandbox), search, svc.EMPLOYEE_LIST_TEXT_FIELDS))


@router.get("/org_list/{level}/{key}")
def org_list(level: str, key: str, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    return ok(svc.list_employees_by_org(db, ctx.sandbox, level, key))


@router.post("/status")
async def update_status(request: Request, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    return svc.update_status(db, ctx.sandbox, await _body(request))


@router.get("/exists/email")
def email_exists(emailId: str, employeeId: str | None = None, ctx: LoginContext = Depends(authorize),  # noqa: N803
                 db: Session = Depends(get_db)):
    return JSONResponse(content=svc.email_exists(db, ctx.sandbox, emailId, employeeId))


@router.get("/getTopEmployeeId/{prefix}")
def top_employee_id(prefix: str, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    return svc.top_employee_id(db, ctx.sandbox, prefix)


@router.get("/member/{memberId}")
def employees_by_member(memberId: str, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):  # noqa: N803
    return svc.employees_by_member(db, ctx.sandbox, memberId)


@router.get("/dropdown-config")
def dropdown_config(ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    """ASSUMPTION A-101: the real frontend lists this endpoint but the Java backend has none and no screen
    calls it. Safe read-only version: the option lists the employee screens use."""
    deps = db.scalars(select(Department).where(Department.sandbox_id == ctx.sandbox).order_by(Department.id)).all()
    roles = sorted({r for r in db.scalars(select(AppPermission.role_name).where(
        AppPermission.sandbox_id == ctx.sandbox)).all() if r and r.strip()})
    branches = db.scalars(select(CompanyBranchConfig.operational_name).where(
        CompanyBranchConfig.sandbox_id == ctx.sandbox, CompanyBranchConfig.deleted.is_(False))
        .order_by(CompanyBranchConfig.operational_name)).all()

    def distinct(values):
        return sorted({v for v in values if v})

    return ok({
        "departments": distinct(d.department for d in deps),
        "subDepartments": distinct(d.sub_department for d in deps),
        "designations": distinct(d.designation for d in deps),
        "designationLevels": distinct(d.designation_level for d in deps),
        "employmentTypes": ["Full Time", "Part Time", "Agent"],
        "statuses": ["ACTIVE", "LOCKED", "RESIGNED", "DEACTIVATE"],
        "roles": roles,
        "branches": list(branches),
    })


@router.post("/create")
@router.post("/update")
@router.post("")
async def save_employee(request: Request, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    return ok(svc.save_employee(db, ctx.sandbox, await _body(request)))


@router.get("/get/{id}")
@router.get("/{id}")
def get_employee(id: int, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):  # noqa: A002
    return to_json(ok(svc.get_employee(db, ctx.sandbox, id)))

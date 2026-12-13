"""Small real endpoints: app-permissions, page config, pincode, departments, actuator health."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import JSONResponse, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.auth import authorize, load_login, route_template
from ..core.context import LoginContext
from ..core.errors import AuthorizationError, BadRequest, ok
from ..db import get_db
from ..models import Department, Employee, EmployeeExecution, OrgHierarchy, PincodeMaster
from ..services import permissions as perm_service
from ..services import page_docs
from ..services.org import department_org_hierarchy, level_values

# ---------------------------------------------------------------- app-permissions (raw bodies)
permissions_router = APIRouter(prefix="/api/v1/app-permissions", tags=["App permissions"],
                               dependencies=[Depends(authorize)])


@permissions_router.get("/allRoles")
def get_roles(ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    return perm_service.all_roles(db, ctx.sandbox)


@permissions_router.get("/{roleName}")
def get_permissions(roleName: str, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):  # noqa: N803
    return perm_service.get_permissions(db, ctx.sandbox, roleName)


@permissions_router.post("/{roleName}")
async def save_permissions(roleName: str, request: Request, ctx: LoginContext = Depends(authorize),  # noqa: N803
                           db: Session = Depends(get_db)):
    body = await request.json()
    if body is not None and not isinstance(body, list):
        raise BadRequest("Invalid request body: expected a JSON array of permissions")
    return perm_service.save_permissions(db, ctx.sandbox, roleName, body)


# ---------------------------------------------------------------- /page (public in the real CRM)
page_router = APIRouter(prefix="/page", tags=["Page"])

FILTER_COLUMNS = {"ZONE": "zone", "SUBZONE": "subzone", "BRANCH": "branch_code", "ROUTE": "route"}


def _optional_login(request: Request, db: Session) -> LoginContext | None:
    try:
        return load_login(db, request, route_template(request))
    except AuthorizationError:
        return None


@page_router.get("/filter-options")
def filter_options(request: Request, filterType: str = Query(...), db: Session = Depends(get_db)):  # noqa: N803
    """EmployeeService.getFilterZones/Subzones/Branches/Routes: distinct org values used by employees."""
    column = FILTER_COLUMNS.get(filterType.upper()) if filterType else None
    if column is None:
        raise BadRequest(f"Method parameter 'filterType': Failed to convert value of type 'java.lang.String' "
                         f"to required type 'FilterType'; No enum constant FilterType.{filterType}")
    ctx = _optional_login(request, db)
    sandbox = ctx.sandbox if ctx else "template"
    branch_ids = select(EmployeeExecution.branch_id).where(EmployeeExecution.sandbox_id == sandbox)
    col = getattr(OrgHierarchy, column)
    values = db.scalars(select(col).where(OrgHierarchy.sandbox_id == sandbox,
                                          OrgHierarchy.branch_id.in_(branch_ids)).distinct()).all()
    return ok(sorted({v for v in values if v}))


@page_router.get("/getResourceBundle")
def get_resource_bundle(pageName: str, serviceType: str, language: str = "EN", db: Session = Depends(get_db)):  # noqa: N803
    dto = page_docs.get_resource_bundle(db, pageName, language, serviceType)
    if dto is None:
        return Response(status_code=404)
    return dto


def _require_admin(request: Request, db: Session) -> None:
    """TRAINING CLONE: saving page text needs an admin login (real gap: /page/** is public)."""
    ctx = _optional_login(request, db)
    if ctx is None:
        raise AuthorizationError(f"User not logged in: {route_template(request)}")
    if ctx.training_role != "admin":
        raise AuthorizationError(f"{ctx.user_name} user does not have access to API {route_template(request)}")


@page_router.post("/saveResourceBundle")
async def save_resource_bundle(request: Request, db: Session = Depends(get_db)):
    _require_admin(request, db)
    return page_docs.save_resource_bundle(db, await request.json())


@page_router.get("/getConfiguration")
def get_configuration(pageName: str, serviceType: str, db: Session = Depends(get_db)):  # noqa: N803
    dto = page_docs.get_configuration(db, pageName, serviceType)
    if dto is None:
        return Response(status_code=404)
    return dto


@page_router.post("/saveConfiguration")
async def save_configuration(request: Request, db: Session = Depends(get_db)):
    _require_admin(request, db)
    return page_docs.save_configuration(db, await request.json())


# ---------------------------------------------------------------- pincode (raw body)
pincode_router = APIRouter(prefix="/api/v1/pincode", tags=["Pincode"], dependencies=[Depends(authorize)])


@pincode_router.get("/lookUp/{pincode}")
def lookup_pincode(pincode: str, db: Session = Depends(get_db)):
    try:
        number = int(pincode)
    except ValueError as exc:
        raise BadRequest(f"Method parameter 'pincode': Failed to convert value of type 'java.lang.String' to "
                         f"required type 'java.lang.Integer'; For input string: \"{pincode}\"") from exc
    row = db.scalar(select(PincodeMaster).where(PincodeMaster.pincode == number))
    if row is None:
        return Response(status_code=404)
    return {"id": row.id, "lastModifiedOn": row.last_modified_on, "lastModifiedBy": row.last_modified_by,
            "pincode": row.pincode, "city": row.city, "districtName": row.district_name, "stateName": row.state_name}


# ---------------------------------------------------------------- departments
departments_router = APIRouter(prefix="/api/v1/departments", tags=["Departments"], dependencies=[Depends(authorize)])


@departments_router.get("/list")
def list_departments(ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    rows = db.scalars(select(Department).where(Department.sandbox_id == ctx.sandbox).order_by(Department.id)).all()
    return ok([{"id": d.id, "department": d.department, "subDepartment": d.sub_department,
                "designation": d.designation, "designationLevel": d.designation_level} for d in rows])


@departments_router.get("/org-hierarchy")
def department_hierarchy(ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    return ok(department_org_hierarchy(db, ctx.sandbox))


@departments_router.get("/org-hierarchy/{level}")
def department_hierarchy_level(level: str, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    return ok(level_values(db, ctx.sandbox, level))


# ---------------------------------------------------------------- actuator
actuator_router = APIRouter(tags=["Health"])


@actuator_router.get("/actuator/health")
def health(db: Session = Depends(get_db)):
    try:
        db.scalar(select(Employee.id).limit(1))
        return {"status": "UP"}
    except Exception:  # noqa: BLE001 - report DOWN like Spring does
        return JSONResponse(status_code=503, content={"status": "DOWN"})

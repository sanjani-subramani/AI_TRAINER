"""/api/v1/company-configs and /api/v1/company-branch-configs (CompanyConfigService, CompanyBranchConfigService)."""
from __future__ import annotations

import uuid
from datetime import date, datetime

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from ..core.auth import authorize
from ..core.context import LoginContext, current_user_or_system
from ..core.errors import BadRequest, BusinessException, ErrorCodes, ok
from ..core.ids import next_id
from ..core.search import search_page
from ..core.serialize import aware, epoch_millis, iso_instant, now_utc
from ..db import get_db
from ..models import CompanyBranchConfig, CompanyConfig, EmployeeExecution, OrgHierarchy
from ..services.org import ZONE_PREFIX, company_org_hierarchy, find_by_branch_and_route, save_org_hierarchy
from ..services.validation import require_fields

# ASSUMPTION A-105: the real values of company.member.name / company.operation.name / company.subzone
# are environment settings we do not copy. The clone uses fake practice values.
COMPANY_MEMBER_NAME = "Practice Chits Pvt Ltd"
COMPANY_OPERATION_NAME = "PRACTICE HQ"
CORP_SUB_ZONE = None
BRANCH_ALREADY_EXIST = "Branch %s Already Exist"

company_router = APIRouter(prefix="/api/v1/company-configs", tags=["Company"], dependencies=[Depends(authorize)])
branch_router = APIRouter(prefix="/api/v1/company-branch-configs", tags=["Branches"], dependencies=[Depends(authorize)])

COMPANY_FIELDS = [
    ("companyId", "company_id"), ("companyMemberId", "company_member_id"), ("companyName", "company_name"),
    ("companyOperationName", "company_operation_name"), ("companyType", "company_type"),
    ("companyCity", "company_city"), ("companyAddress", "company_address"), ("websiteAddress", "website_address"),
    ("companyLogoPath", "company_logo_path"), ("cinNumber", "cin_number"), ("mcaNumber", "mca_number"),
    ("mcaPath", "mca_path"), ("panNumber", "pan_number"), ("panPath", "pan_path"), ("gstNumber", "gst_number"),
    ("gstPath", "gst_path"), ("tanNumber", "tan_number"), ("tanPath", "tan_path"), ("seExpDate", "se_exp_date"),
    ("seExpPath", "se_exp_path"), ("labourExpDate", "labour_exp_date"), ("labourExpPath", "labour_exp_path"),
    ("rentalExpDate", "rental_exp_date"), ("rentalExpPath", "rental_exp_path"), ("othDocPath", "oth_doc_path"),
    ("othDocPathName", "oth_doc_path_name"),
]
COMPANY_DATES = {"seExpDate", "labourExpDate", "rentalExpDate"}

BRANCH_FIELDS = [
    ("companyBranchId", "company_branch_id"), ("companySubZoneCode", "company_sub_zone_code"),
    ("operationalName", "operational_name"), ("phoneNumberOperational", "phone_number_operational"),
    ("phoneNumberCustomer", "phone_number_customer"), ("companyBranchCity", "company_branch_city"),
    ("companyBranchAddress", "company_branch_address"), ("seDocExpDate", "se_doc_exp_date"),
    ("seDocExpName", "se_doc_exp_name"), ("seDocExpPath", "se_doc_exp_path"),
    ("laborDocExpDate", "labor_doc_exp_date"), ("laborDocExpName", "labor_doc_exp_name"),
    ("laborDocExpPath", "labor_doc_exp_path"), ("rentalDocExpDate", "rental_doc_exp_date"),
    ("rentalDocExpName", "rental_doc_exp_name"), ("rentalDocExpPath", "rental_doc_exp_path"),
    ("othDocName", "oth_doc_name"), ("othDocPath", "oth_doc_path"),
    ("branchHierarchySubZone", "branch_hierarchy_sub_zone"), ("aroCity", "aro_city"),
    ("aroBranchName", "aro_branch_name"), ("aroAddress", "aro_address"), ("droCity", "dro_city"),
    ("droBranchName", "dro_branch_name"), ("droAddress", "dro_address"), ("state", "state"), ("zone", "zone"),
    ("subZone", "sub_zone"), ("nation", "nation"),
]
BRANCH_INSTANTS = {"seDocExpDate", "laborDocExpDate", "rentalDocExpDate"}


def _parse_local_date(value) -> date | None:
    if value in (None, ""):
        return None
    try:
        return date.fromisoformat(str(value)[:10])
    except ValueError as exc:
        raise BadRequest(f"Cannot parse date: {value}") from exc


def _parse_instant(value) -> datetime | None:
    if value in (None, ""):
        return None
    text = str(value)
    try:
        if len(text) == 10:
            return aware(datetime.fromisoformat(text + "T00:00:00+00:00"))
        return aware(datetime.fromisoformat(text.replace("Z", "+00:00")))
    except ValueError as exc:
        raise BadRequest(f"Cannot parse instant: {value}") from exc


# ------------------------------------------------------------------ company config
def company_response(cfg: CompanyConfig) -> dict:
    out: dict = {"id": cfg.id}
    for key, col in COMPANY_FIELDS:
        value = getattr(cfg, col)
        out[key] = value.isoformat() if isinstance(value, date) else value
    out["lastModifiedBy"] = cfg.last_modified_by
    out["lastModifiedOn"] = iso_instant(cfg.last_modified_on)
    return out


def _current_company(db: Session, sandbox: str) -> CompanyConfig | None:
    return db.scalar(select(CompanyConfig).where(CompanyConfig.sandbox_id == sandbox).order_by(CompanyConfig.id.desc()))


def save_company_config(db: Session, sandbox: str, request: dict) -> CompanyConfig:
    from ..services.members import create_company_member  # local import: members imports company helpers

    member_id = request.get("companyMemberId")
    if member_id is None:
        member_id = create_company_member(db, sandbox, COMPANY_MEMBER_NAME)
    create_corp_branch(db, sandbox, request.get("companyOperationName"))
    create_corp_branch(db, sandbox, "MOBILE_BRANCH")
    existing = _current_company(db, sandbox)
    cfg = existing or CompanyConfig(sandbox_id=sandbox, id=next_id(db, CompanyConfig, sandbox))
    for key, col in COMPANY_FIELDS:
        value = request.get(key)
        if key in COMPANY_DATES:
            value = _parse_local_date(value)
        setattr(cfg, col, value)
    cfg.company_id = request.get("companyId") or (existing.company_id if existing else str(uuid.uuid4()))
    cfg.company_member_id = member_id
    cfg.last_modified_by = current_user_or_system()
    cfg.last_modified_on = now_utc()
    if existing is None:
        db.add(cfg)
    db.commit()
    return cfg


@company_router.get("/get")
@company_router.get("")
def get_company_config(ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    cfg = _current_company(db, ctx.sandbox)
    if cfg is None:
        cfg = save_company_config(db, ctx.sandbox, {"companyName": COMPANY_MEMBER_NAME,
                                                    "companyOperationName": COMPANY_OPERATION_NAME})
    return ok(company_response(cfg))


@company_router.post("/save")
@company_router.post("")
async def save_company(request: Request, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    body = await request.json() or {}
    return ok(company_response(save_company_config(db, ctx.sandbox, body)))


@company_router.get("/org-hierarchy")
def company_hierarchy(ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    return company_org_hierarchy(db, ctx.sandbox)


# ------------------------------------------------------------------ branches
def branch_response(cfg: CompanyBranchConfig, org: OrgHierarchy | None = None) -> dict:
    out: dict = {"id": cfg.id}
    for key, col in BRANCH_FIELDS:
        value = getattr(cfg, col)
        out[key] = iso_instant(value) if isinstance(value, datetime) else value
    if org is not None:
        out["state"], out["zone"], out["nation"] = org.state, org.zone, org.nation
    out["createdOn"] = iso_instant(cfg.created_on)
    out["lastModifiedBy"] = cfg.last_modified_by
    out["lastModifiedOn"] = iso_instant(cfg.last_modified_on)
    return out


def _branch_by_name(db: Session, sandbox: str, name: str) -> CompanyBranchConfig | None:
    return db.scalar(select(CompanyBranchConfig).where(
        CompanyBranchConfig.sandbox_id == sandbox, CompanyBranchConfig.operational_name == name,
        CompanyBranchConfig.deleted.is_(False)))


def save_branch(db: Session, sandbox: str, request: dict, commit: bool = True) -> dict:
    require_fields(request, [("operationalName", "Operational name is required")])
    user = current_user_or_system()
    now = now_utc()
    branch_id = request.get("id")
    if branch_id is not None and int(branch_id) < 1:
        branch_id = None
    branch_id = int(branch_id) if branch_id is not None else None
    name = str(request["operationalName"]).upper()
    existing_same_name = _branch_by_name(db, sandbox, name)
    if existing_same_name is not None and existing_same_name.id != branch_id:
        raise BusinessException(ErrorCodes.BRANCH_ALREADY_EXISTS, BRANCH_ALREADY_EXIST % request["operationalName"])
    old = db.get(CompanyBranchConfig, (sandbox, branch_id)) if branch_id is not None else None
    if old is not None and old.deleted:
        old = None
    old_code = old.operational_name if old else None
    cfg = old or CompanyBranchConfig(sandbox_id=sandbox, id=branch_id or next_id(db, CompanyBranchConfig, sandbox))
    for key, col in BRANCH_FIELDS:
        value = request.get(key)
        if key in BRANCH_INSTANTS:
            value = _parse_instant(value)
        setattr(cfg, col, value)
    cfg.operational_name = name
    cfg.company_branch_id = request.get("companyBranchId") or str(uuid.uuid4())
    cfg.created_on = old.created_on if old is not None and old.created_on else now
    cfg.last_modified_by = user
    cfg.last_modified_on = now
    cfg.deleted = False
    if old is None:
        db.add(cfg)
    db.flush()
    org = None
    # As the real service: rows of the old branch code with no route are moved to the new name/subzone.
    if (old_code is not None and old_code != cfg.operational_name) or cfg.sub_zone is not None:
        for row in find_by_branch_and_route(db, sandbox, old_code, None):
            sub = cfg.sub_zone or ""
            row.zone = ZONE_PREFIX + (sub[1] if len(sub) > 1 else sub[:1])
            row.subzone = cfg.sub_zone
            row.branch_code = cfg.operational_name
            row.last_modified_by = user
            row.last_modified_on = now
            org = row
    if org is None:
        org = save_org_hierarchy(db, sandbox, cfg.id, cfg.operational_name, cfg.branch_hierarchy_sub_zone, None)
    if commit:
        db.commit()
    else:
        db.flush()
    return branch_response(cfg, org)


def create_corp_branch(db: Session, sandbox: str, new_name: str | None) -> None:
    """CompanyBranchConfigService.createCorpBranch (called on every company save)."""
    if not new_name or not new_name.strip():
        return
    existing = _branch_by_name(db, sandbox, new_name)
    request = branch_response(existing) if existing is not None else {"operationalName": new_name}
    request["operationalName"] = new_name
    request["subZone"] = CORP_SUB_ZONE
    save_branch(db, sandbox, request, commit=False)


@branch_router.post("/create", status_code=201)
@branch_router.post("", status_code=201)
async def create_branch(request: Request, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    return ok(save_branch(db, ctx.sandbox, await request.json() or {}))


@branch_router.post("/update/{id}")
async def update_branch(id: int, request: Request, ctx: LoginContext = Depends(authorize),  # noqa: A002
                        db: Session = Depends(get_db)):
    body = await request.json() or {}
    # The real service reads the id from the body. ASSUMPTION A-106: when the body has none, use the path id.
    if body.get("id") in (None, ""):
        body["id"] = id
    return ok(save_branch(db, ctx.sandbox, body))


@branch_router.get("/zone/branch/list")
def zone_branch_list(ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    """Only the branches the login can access (LoginContext.getAccessibleBranches)."""
    if not ctx.branch_ids:
        return ok([])
    rows = db.scalars(select(CompanyBranchConfig).where(
        CompanyBranchConfig.sandbox_id == ctx.sandbox, CompanyBranchConfig.id.in_(ctx.branch_ids),
        CompanyBranchConfig.deleted.is_(False)).order_by(CompanyBranchConfig.id)).all()
    return ok([{"branchId": b.id, "branchName": b.operational_name, "zoneId": 0, "zoneName": b.zone} for b in rows])


@branch_router.post("/list")
async def branch_list(request: Request, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    search = await request.json() or {}
    rows = db.scalars(select(CompanyBranchConfig).where(
        CompanyBranchConfig.sandbox_id == ctx.sandbox, CompanyBranchConfig.deleted.is_(False))).all()
    entity_rows = []
    for b in rows:
        row = {"id": b.id}
        for key, col in BRANCH_FIELDS:
            row[key] = getattr(b, col)
        row["createdOn"] = aware(b.created_on)
        row["lastModifiedOn"] = aware(b.last_modified_on)
        row["lastModifiedBy"] = b.last_modified_by
        entity_rows.append(row)
    page = search_page(entity_rows, search, [k for k, _ in BRANCH_FIELDS] + ["lastModifiedBy"])
    page["data"] = [{
        "id": r["id"], "operationalName": r["operationalName"], "companyBranchCity": r["companyBranchCity"],
        "aroBranchName": r["aroBranchName"], "createdOn": epoch_millis(r["createdOn"]), "subZone": r["subZone"],
        "zone": r["zone"], "state": r["state"], "lastModifiedOn": epoch_millis(r["lastModifiedOn"]),
        "lastModifiedBy": r["lastModifiedBy"], "uid": None,
    } for r in page["data"]]
    return ok(page)


@branch_router.get("/get/{id}")
@branch_router.get("/{id}")
def get_branch(id: int, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):  # noqa: A002
    cfg = db.get(CompanyBranchConfig, (ctx.sandbox, id))
    if cfg is None or cfg.deleted:
        raise BusinessException(ErrorCodes.RESOURCE_NOT_FOUND, f"Company branch config not found: {id}")
    return ok(branch_response(cfg))


@branch_router.delete("/delete/{id}")
def delete_branch(id: int, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):  # noqa: A002
    """ASSUMPTION A-102: the frontend lists this endpoint but the Java backend has none.
    Safe version: refuse while employees execute at the branch, otherwise remove the branch and its routes."""
    cfg = db.get(CompanyBranchConfig, (ctx.sandbox, id))
    if cfg is None or cfg.deleted:
        raise BusinessException(ErrorCodes.RESOURCE_NOT_FOUND, f"Company branch config not found: {id}")
    in_use = db.scalar(select(func.count()).select_from(EmployeeExecution).where(
        EmployeeExecution.sandbox_id == ctx.sandbox, EmployeeExecution.branch_id == id))
    if in_use:
        return JSONResponse(status_code=400, content={
            "message": f"Branch {cfg.operational_name} has {in_use} employee assignment(s). Move them first.",
            "status": "400 BAD_REQUEST", "success": False,
            "error": {"code": ErrorCodes.VALIDATION_ERROR,
                      "message": f"Branch {cfg.operational_name} has {in_use} employee assignment(s). Move them first."},
        })
    db.execute(delete(OrgHierarchy).where(OrgHierarchy.sandbox_id == ctx.sandbox, OrgHierarchy.branch_id == id))
    cfg.deleted = True
    cfg.last_modified_by = current_user_or_system()
    cfg.last_modified_on = now_utc()
    db.commit()
    return ok()

"""/api/v1/members: MemberController (raw bodies, not ApiResponse)."""
from __future__ import annotations

import re
import uuid

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from ..core.auth import authorize
from ..core.context import LoginContext
from ..core.errors import BusinessException, ErrorCodes
from ..core.search import search_page
from ..core.serialize import to_json
from ..db import get_db
from ..services import members as svc
from ..services.validation import ValidationFailed

router = APIRouter(prefix="/api/v1/members", tags=["Members"], dependencies=[Depends(authorize)])

PHONE_RE = re.compile(r"^\d{10}$")


def _validate_phone(body: dict, errors: list[str]) -> None:
    phone = body.get("phoneNumber")
    if phone is None or not str(phone).strip():
        errors.append("Phone number is required")
    if phone is not None and not PHONE_RE.match(str(phone)):
        errors.append("Phone number must be exactly 10 digits")


def _validate_member(body: dict) -> None:
    errors: list[str] = []
    _validate_phone(body, errors)
    if body.get("memberAccount") is None:
        errors.append("Member account information is required")
    if errors:
        raise ValidationFailed(errors)


async def _body(request: Request) -> dict:
    data = await request.json()
    return data if isinstance(data, dict) else {}


@router.post("/pre-create")
async def pre_create(request: Request):
    body = await _body(request)
    errors: list[str] = []
    _validate_phone(body, errors)
    if errors:
        raise ValidationFailed(errors)
    return {"memberId": str(uuid.uuid4()), "phoneNumber": body["phoneNumber"]}


@router.post("/create", status_code=201)
@router.post("", status_code=201)
async def create_member(request: Request, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    body = await _body(request)
    _validate_member(body)
    return JSONResponse(status_code=201, content=to_json(svc.save_member(db, ctx.sandbox, body)))


@router.put("/{memberId}")
@router.put("")
async def update_member(request: Request, memberId: str | None = None, ctx: LoginContext = Depends(authorize),  # noqa: N803
                        db: Session = Depends(get_db)):
    body = await _body(request)
    _validate_member(body)
    if memberId and memberId.strip():
        body["id"] = memberId
    return to_json(svc.save_member(db, ctx.sandbox, body))


@router.post("/update")
async def update_member_post(request: Request, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    body = await _body(request)
    _validate_member(body)
    return to_json(svc.save_member(db, ctx.sandbox, body))


@router.post("/company", status_code=201)
async def create_company_member(request: Request, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    body = await _body(request)
    _validate_member(body)
    result = svc.create_company(db, ctx.sandbox, body)
    return JSONResponse(status_code=201, content=to_json(result) if result else None)


@router.post("/list")
@router.post("/memberSearchList")
async def member_list(request: Request, status: bool = False, ctx: LoginContext = Depends(authorize),
                      db: Session = Depends(get_db)):
    search = await _body(request)
    page = search_page(svc.member_list_rows(db, ctx.sandbox), search, svc.MEMBER_LIST_TEXT_FIELDS)
    for row in page["data"]:
        row.pop("id", None)
    return to_json(page)


@router.get("/validate-aadhaar/{phone_number}/{aadhaar_number}/{memberId}")
def validate_aadhaar(phone_number: str, aadhaar_number: str, memberId: str,  # noqa: N803
                     ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    result = svc.validate_aadhaar(db, ctx.sandbox, phone_number, aadhaar_number, memberId)
    if result["status"] == "SUCCESS":
        return result
    return JSONResponse(status_code=409, content=result)


@router.get("/getByPhoneNumber/{phoneNumber}")
def member_by_phone(phoneNumber: str, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):  # noqa: N803
    from sqlalchemy import select

    from ..models import Employee, MemberReference

    if not phoneNumber.strip():
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, "Phone number is required")
    digits = re.sub(r"\D", "", phoneNumber)
    ten = digits[-10:] if len(digits) > 10 else digits
    member_id = None
    for candidate in (phoneNumber, ten):
        member_id = db.scalar(select(MemberReference.member_id).where(
            MemberReference.sandbox_id == ctx.sandbox, MemberReference.phone_number == candidate))
        if member_id:
            break
    if not member_id:
        raise BusinessException(ErrorCodes.RESOURCE_NOT_FOUND, f"No employee or member found for phone number: {phoneNumber}")
    dto = svc.get_member_dto(db, ctx.sandbox, member_id)
    code = db.scalar(select(Employee.employee_id).where(Employee.sandbox_id == ctx.sandbox, Employee.member_id == member_id))
    if code:
        dto["employeeId"] = code
    return to_json(dto)


@router.get("/get/{memberId}")
@router.get("/{memberId}")
def get_member(memberId: str, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):  # noqa: N803
    return to_json(svc.get_member_dto(db, ctx.sandbox, memberId))

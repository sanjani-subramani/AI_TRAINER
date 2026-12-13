"""MemberService of the real backend. The Firestore member document is kept as JSON in member_reference.document."""
from __future__ import annotations

import copy
import uuid
from datetime import date, datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..core.context import current_user_or_system
from ..core.errors import DuplicateMember, NotFound
from ..core.ids import next_id
from ..core.serialize import now_utc
from ..models import Employee, MemberReference

AADHAAR_TYPES = {"AADHAAR", "AADHAR"}
# Real list: AADHAAR, AADHAR, PAN, PASSPORT, "DRIVING LICENSE".
# ASSUMPTION A-107: the real frontend sends "DRIVINGLICENCE", which the real check misses;
# CLAUDE.md 6.4 says a Driving Licence counts, so the clone also accepts these spellings.
KYC_TYPES = AADHAAR_TYPES | {"PAN", "PASSPORT", "DRIVING LICENSE", "DRIVING LICENCE", "DRIVINGLICENCE", "DRIVINGLICENSE"}


def _docs(dto: dict) -> list[dict]:
    ind = dto.get("individualMemberAccount") or {}
    return [d for d in (ind.get("document") or []) if isinstance(d, dict)]


def determine_kyc(dto: dict) -> str:
    ind = dto.get("individualMemberAccount")
    if ind and ind.get("document") is not None:
        ok = any(d.get("type") and d.get("number") and str(d["number"]).strip()
                 and str(d["type"]).strip().upper() in KYC_TYPES for d in _docs(dto))
        return "COMPLETE" if ok else "INCOMPLETE"
    return "INCOMPLETE"


def _ref_by_member(db: Session, sandbox: str, member_id: str) -> MemberReference | None:
    return db.scalar(select(MemberReference).where(MemberReference.sandbox_id == sandbox,
                                                   MemberReference.member_id == member_id))


def _members_with_phone(db: Session, sandbox: str, phone: str) -> list[MemberReference]:
    return db.scalars(select(MemberReference).where(MemberReference.sandbox_id == sandbox,
                                                    MemberReference.phone_number == phone)
                      .order_by(MemberReference.id)).all()


def _is_employee(doc: dict | None) -> bool:
    if not doc:
        return False
    if str(doc.get("type") or "").upper() == "EMPLOYEE":
        return True
    return any(str((r or {}).get("role") or "").upper() == "E" for r in doc.get("roles") or [])


def validate_duplicates(db: Session, sandbox: str, dto: dict) -> None:
    phone = dto.get("phoneNumber")
    if _is_employee(dto) and phone and str(phone).strip():
        for ref in _members_with_phone(db, sandbox, phone):
            if _is_employee(ref.document):
                raise DuplicateMember("This phone number is already associated with an existing employee.")
    ind = dto.get("individualMemberAccount") or {}
    email = (ind.get("email") or "").strip()
    if _is_employee(dto) and email:
        # The real code looks the email up through employee.email_unique_code, which never holds an email,
        # so the check can never fire. ASSUMPTION A-108: the clone compares with employee.email_id (intent).
        local = email.split("@")[0] if email.lower().endswith("@mykcpl.com") else email
        emp = db.scalar(select(Employee).where(Employee.sandbox_id == sandbox,
                                               func.lower(Employee.email_id).in_([email.lower(), local.lower()])))
        if emp is not None and emp.member_id != dto.get("id"):
            raise DuplicateMember(f"An employee with email {email} already exists.")
    for doc in _docs(dto):
        number = doc.get("number")
        if not doc.get("type") or not number or not str(number).strip():
            continue
        dtype = str(doc["type"]).strip().upper()
        if dtype in AADHAAR_TYPES:
            existing = db.scalar(select(MemberReference).where(MemberReference.sandbox_id == sandbox,
                                                               MemberReference.aadhaar_number == number)
                                 .order_by(MemberReference.id))
            if existing is not None and existing.member_id != dto.get("id"):
                raise DuplicateMember(f"Member with Aadhaar {number} already exists.")
        elif dtype == "PAN":
            exists = db.scalar(select(func.count()).select_from(MemberReference).where(
                MemberReference.sandbox_id == sandbox, MemberReference.pan_number == number))
            if exists:
                own = _ref_by_member(db, sandbox, dto.get("id") or "")
                if own is None or str(number).lower() != str(own.pan_number or "").lower():
                    raise DuplicateMember(f"Member with PAN {number} already exists.")


def fill_member_account(db: Session, sandbox: str, dto: dict, acc_type: str) -> None:
    account = dto.get("memberAccount") or {}
    dto["memberAccount"] = account
    account["memberId"] = dto["id"]
    account["phoneNumber"] = dto.get("phoneNumber")
    account["accType"] = acc_type
    others = [r.member_id for r in _members_with_phone(db, sandbox, dto.get("phoneNumber"))] if dto.get("phoneNumber") else []
    if others and others[0] != dto["id"]:
        account["isPrimary"] = False
        account["primaryMemberAccountId"] = others[0]
    else:
        account["isPrimary"] = True
        account["primaryMemberAccountId"] = dto["id"]
    account.setdefault("totalDueAmount", None)
    account.setdefault("walletBalance", None)


def parse_dob(text: str | None) -> datetime | None:
    if not text or not str(text).strip():
        return None
    clean = str(text).strip()
    try:
        value = datetime.fromisoformat(clean.replace("Z", "+00:00"))
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    except ValueError:
        pass
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%Y/%m/%d"):
        try:
            return datetime.strptime(clean, fmt).replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    return None


def save_reference(db: Session, sandbox: str, dto: dict) -> MemberReference:
    user = current_user_or_system()
    aadhaar = pan = None
    for doc in _docs(dto):
        if doc.get("type") and doc.get("number") is not None:
            dtype = str(doc["type"]).strip().upper()
            if dtype in AADHAAR_TYPES:
                aadhaar = doc["number"]
            if dtype == "PAN":
                pan = doc["number"]
    ind = dto.get("individualMemberAccount") or {}
    occ = ind.get("occupation") or {}
    occupation = occ.get("type")
    ctc = ((occ.get("employeeDetails") or {}).get("ctc"))
    turn_over = ((occ.get("businessDetails") or {}).get("turnOver"))
    addresses = ind.get("address") or []
    address = addresses[0].get("address") if addresses and isinstance(addresses[0], dict) else None
    ref = _ref_by_member(db, sandbox, dto["id"])
    if ref is None:
        ref = MemberReference(sandbox_id=sandbox, id=next_id(db, MemberReference, sandbox), member_id=dto["id"])
        db.add(ref)
    ref.phone_number = dto.get("phoneNumber")
    ref.name = ind.get("name")
    ref.aadhaar_number = aadhaar
    ref.pan_number = pan
    ref.email = ind.get("email")
    ref.occupation = occupation
    ref.ctc = float(ctc) if isinstance(ctc, (int, float)) else None
    ref.turn_over = float(turn_over) if isinstance(turn_over, (int, float)) else None
    ref.salutation = ind.get("salutation")
    ref.gender = ind.get("gender")
    ref.dob = parse_dob(ind.get("dob"))
    ref.base_branch = ind.get("baseBranch")
    ref.address = address
    ref.kyc_status = dto.get("kycStatus")
    ref.member_type = dto.get("type")
    ref.document = copy.deepcopy(dto)
    ref.last_modified_by = user
    ref.last_modified_on = now_utc()
    return ref


def find_member(db: Session, sandbox: str, member_id: str) -> dict:
    ref = _ref_by_member(db, sandbox, member_id)
    if ref is None or ref.document is None:
        raise NotFound("Member does not exist")
    return copy.deepcopy(ref.document)


def save_member(db: Session, sandbox: str, dto: dict) -> dict:
    dto = copy.deepcopy(dto)
    is_new = False
    if not dto.get("id") or not str(dto["id"]).strip():
        dto["id"] = str(uuid.uuid4())
        is_new = True
    elif _ref_by_member(db, sandbox, dto["id"]) is None or _ref_by_member(db, sandbox, dto["id"]).document is None:
        is_new = True
    if is_new:
        validate_duplicates(db, sandbox, dto)
    dto["kycStatus"] = determine_kyc(dto)
    acc_type = (dto.get("memberAccount") or {}).get("accType") or "INDIVIDUAL"
    fill_member_account(db, sandbox, dto, acc_type)
    dto.setdefault("individualMemberAccount", None)
    dto.setdefault("type", None)
    dto.setdefault("roles", None)
    dto.setdefault("employeeId", None)
    save_reference(db, sandbox, dto)
    if str(dto.get("type") or "").upper() == "EMPLOYEE":
        _update_employee_profile(db, sandbox, dto)
    db.commit()
    return _ordered(dto)


def _update_employee_profile(db: Session, sandbox: str, dto: dict) -> None:
    """createOrUpdateEmployee: the real code looks the employee up by employee_id == member id."""
    emp = db.scalar(select(Employee).where(Employee.sandbox_id == sandbox, Employee.employee_id == dto["id"]))
    if emp is None:
        return
    ind = dto.get("individualMemberAccount") or {}
    designation = (((ind.get("occupation") or {}).get("employeeDetails") or {}).get("designation"))
    emp.member_id = dto["id"]
    emp.email_id = ind.get("email") or emp.email_id
    emp.designation = designation or emp.designation
    emp.last_modified_by = current_user_or_system()
    emp.last_modified_on = now_utc()


def create_company_member(db: Session, sandbox: str, name: str) -> str | None:
    """CompanyConfigService -> MemberService.createCompanyMember (placeholder company member)."""
    dto = {
        "id": str(uuid.uuid4()),
        "phoneNumber": "0000000000",
        "individualMemberAccount": {"name": name, "document": [{"type": "AADHAAR", "number": "000000000000"}]},
    }
    return create_company(db, sandbox, dto, commit=False).get("id")


def create_company(db: Session, sandbox: str, dto: dict, commit: bool = True) -> dict:
    dto = copy.deepcopy(dto)
    if not dto.get("phoneNumber") or not str(dto["phoneNumber"]).strip():
        return {}
    if not dto.get("id") or not str(dto["id"]).strip():
        dto["id"] = str(uuid.uuid4())
    fill_member_account(db, sandbox, dto, "COMPANY")
    dto["roles"] = [{"role": "C"}]
    dto["type"] = "SELF"
    dto.setdefault("kycStatus", None)
    dto.setdefault("employeeId", None)
    # The real code saves only the reference row for company members (the Firestore save is commented out).
    ref = save_reference(db, sandbox, dto)
    ref.document = None
    if commit:
        db.commit()
    else:
        db.flush()
    return _ordered(dto)


def validate_aadhaar(db: Session, sandbox: str, phone: str, aadhaar: str, member_id: str) -> dict:
    existing = db.scalar(select(MemberReference).where(MemberReference.sandbox_id == sandbox,
                                                       MemberReference.aadhaar_number == aadhaar)
                         .order_by(MemberReference.id))
    if existing is not None and existing.member_id != member_id:
        return {"status": "CONFLICT", "phoneNumber": phone, "memberId": member_id,
                "message": "Aadhaar already linked to another member"}
    return {"status": "SUCCESS", "phoneNumber": phone, "memberId": member_id, "message": "Aadhaar is valid"}


MEMBER_LIST_TEXT_FIELDS = ["memberId", "phoneNumber", "name", "aadhaarNumber", "panNumber", "email",
                           "lastModifiedBy", "occupation", "salutation", "gender", "baseBranch", "address"]


def member_list_rows(db: Session, sandbox: str) -> list[dict]:
    refs = db.scalars(select(MemberReference).where(MemberReference.sandbox_id == sandbox)).all()
    return [{
        "id": r.id, "memberId": r.member_id, "phoneNumber": r.phone_number, "name": r.name,
        "aadhaarNumber": r.aadhaar_number, "panNumber": r.pan_number, "email": r.email,
        "lastModifiedOn": r.last_modified_on, "lastModifiedBy": r.last_modified_by, "occupation": r.occupation,
        "ctc": r.ctc, "salutation": r.salutation, "gender": r.gender, "dob": r.dob, "baseBranch": r.base_branch,
        "address": r.address, "turnOver": r.turn_over,
        "memberPosition": ",".join(str((x or {}).get("role")) for x in (r.document or {}).get("roles") or []) or None,
    } for r in refs]


def _ordered(dto: dict) -> dict:
    keys = ["id", "phoneNumber", "kycStatus", "memberAccount", "individualMemberAccount", "type", "roles", "employeeId"]
    out = {k: dto.get(k) for k in keys}
    for k, v in dto.items():
        if k not in out:
            out[k] = v
    return out


def get_member_dto(db: Session, sandbox: str, member_id: str) -> dict:
    return _ordered(find_member(db, sandbox, member_id))


def to_date(value) -> date | None:
    if isinstance(value, datetime):
        return value.date()
    return value

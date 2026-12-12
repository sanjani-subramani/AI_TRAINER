"""Generic list / create / edit / delete for the many simple master screens that share the ``records`` table
(vendors, banks, charges, holidays, designations, SMS templates, legal prospects ...)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from ..db import get_db
from ..deps import current_user, sandbox_id
from ..roles import can
from ..services.records_seed import ENTITIES

router = APIRouter(prefix="/api/records", tags=["records"])

MODULE_OF = {
    **{e: "settings" for e in ["company", "department", "collection_bucket", "document_kyc", "sms_configuration", "roles_permission"]},
    **{e: "operation" for e in ["proxy_form", "request_info", "website_enquiry", "processing_list", "autopay", "agent_transfer"]},
    **{e: "accounts" for e in ["vendor", "bank", "charges", "gst_tds", "cdr", "advisor_paid", "vendor_paid"]},
    **{e: "hr" for e in ["advisor", "employee_camp", "incentive", "holiday", "designation", "dynamic_value", "attendance"]},
    "legal_prospect": "legal",
}
# Fields that must be present when a trainee creates a row (simple training validation).
REQUIRED = {
    "vendor": ["name", "category", "phone"], "bank": ["bank_name", "branch", "account_no", "ifsc"],
    "charges": ["name", "amount"], "gst_tds": ["name", "rate_pct", "kind"], "holiday": ["date", "name"],
    "designation": ["name"], "department": ["name"], "advisor": ["name", "phone", "branch"],
    "proxy_form": ["member", "proxy_name", "auction_date"], "request_info": ["member", "request_type"],
    "legal_prospect": ["member", "overdue_amount"], "autopay": ["member", "bank", "debit_day", "amount"],
    "sms_configuration": ["event", "template"], "collection_bucket": ["name", "from_days", "to_days"],
    "document_kyc": ["document", "mandatory"], "incentive": ["employee", "month", "target"],
    "employee_camp": ["camp_name", "location", "date"], "dynamic_value": ["key", "value"],
}


def _check(entity: str, user: m.User, action: str) -> None:
    if entity not in ENTITIES:
        raise HTTPException(404, "Unknown screen")
    if not can(user.role, MODULE_OF.get(entity, "settings"), action):
        raise HTTPException(403, f"Your role cannot {action} here")


def out(r: m.Record) -> dict:
    return {"id": r.id, **r.data, "created_at": r.created_at}


@router.get("/{entity}")
def list_records(entity: str, user: m.User = Depends(current_user), sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    _check(entity, user, "view")
    return [out(r) for r in db.scalars(select(m.Record).where(m.Record.sandbox_id == sid, m.Record.entity == entity)
                                        .order_by(m.Record.id.desc()))]


def _clean(entity: str, data: dict) -> dict:
    data = {k: v for k, v in data.items() if k not in ("id", "created_at")}
    missing = [f for f in REQUIRED.get(entity, []) if not str(data.get(f, "")).strip()]
    if missing:
        raise HTTPException(422, "Please fill: " + ", ".join(f.replace("_", " ") for f in missing))
    if entity == "collection_bucket" and float(data["from_days"]) > float(data["to_days"]):
        raise HTTPException(422, "From days must be less than to days")
    if entity == "autopay" and not (1 <= int(data["debit_day"]) <= 28):
        raise HTTPException(422, "Debit day must be between 1 and 28")
    return data


def _auto_number(db: Session, sid: int, entity: str, data: dict) -> dict:
    prefix = {"proxy_form": ("proxy_no", "PX-"), "request_info": ("request_no", "RQ-"), "legal_prospect": ("case_no", "LP-"),
              "vendor": ("vendor_code", "V-"), "advisor": ("advisor_code", "ADV-")}.get(entity)
    if prefix and not data.get(prefix[0]):
        n = len(db.scalars(select(m.Record.id).where(m.Record.sandbox_id == sid, m.Record.entity == entity)).all())
        data[prefix[0]] = f"{prefix[1]}{n + 1:0{3 if entity in ('vendor', 'advisor') else 4}d}"
    data.setdefault("status", {"proxy_form": "Pending", "request_info": "Open", "legal_prospect": "Notice sent"}.get(entity, "Active"))
    if entity == "legal_prospect":
        data.setdefault("stage", "Notice sent")
    return data


@router.post("/{entity}")
def create_record(entity: str, body: dict, user: m.User = Depends(current_user), sid: int = Depends(sandbox_id),
                  db: Session = Depends(get_db)):
    _check(entity, user, "create")
    if entity in ("company", "agent_transfer", "processing_list", "attendance"):
        raise HTTPException(405, "Rows here are created by the system")
    data = _auto_number(db, sid, entity, _clean(entity, body))
    r = m.Record(sandbox_id=sid, entity=entity, data=data)
    db.add(r)
    db.commit()
    return out(r)


@router.patch("/{entity}/{rid}")
def update_record(entity: str, rid: int, body: dict, user: m.User = Depends(current_user), sid: int = Depends(sandbox_id),
                  db: Session = Depends(get_db)):
    _check(entity, user, "edit")
    r = db.get(m.Record, rid)
    if not r or r.sandbox_id != sid or r.entity != entity:
        raise HTTPException(404, "Row not found")
    merged = {**r.data, **{k: v for k, v in body.items() if k not in ("id", "created_at")}}
    r.data = _clean(entity, merged)
    db.commit()
    return out(r)


@router.delete("/{entity}/{rid}")
def delete_record(entity: str, rid: int, user: m.User = Depends(current_user), sid: int = Depends(sandbox_id),
                  db: Session = Depends(get_db)):
    _check(entity, user, "delete")
    r = db.get(m.Record, rid)
    if not r or r.sandbox_id != sid or r.entity != entity:
        raise HTTPException(404, "Row not found")
    db.delete(r)
    db.commit()
    return {"ok": True}

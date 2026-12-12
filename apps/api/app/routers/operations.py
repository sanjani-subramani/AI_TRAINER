"""Operation module: schemes, groups, members (individual / joint / company), enrolment, receipts, collection,
generate payable, agreements and operation reports. Everything is scoped to the trainee's sandbox."""
from __future__ import annotations

from collections import defaultdict
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import models as m
from ..db import get_db
from ..deps import require, sandbox_id
from ..services import ops

router = APIRouter(prefix="/api/ops", tags=["operation"])
VIEW = Depends(require("operation"))
CREATE = Depends(require("operation", "create"))
EDIT = Depends(require("operation", "edit"))


def _get(db: Session, model, oid: int, sid: int, what: str):
    o = db.get(model, oid)
    if not o or o.sandbox_id != sid:
        raise HTTPException(404, f"{what} not found")
    return o


# ------------------------------------------------------------------ schemes
def scheme_out(s: m.Scheme, groups: int = 0) -> dict:
    return {"id": s.id, "code": s.code, "name": s.name, "chit_value": s.chit_value, "duration_months": s.duration_months,
            "members_count": s.members_count, "installment": s.installment, "foreman_commission_pct": s.foreman_commission_pct,
            "gst_pct": s.gst_pct, "min_bid_pct": s.min_bid_pct, "max_bid_pct": s.max_bid_pct, "status": s.status,
            "audit_status": s.audit_status, "audit_note": s.audit_note, "created_at": s.created_at, "groups": groups}


@router.get("/schemes")
def schemes(_u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    counts = dict(db.execute(select(m.ChitGroup.scheme_id, func.count()).where(m.ChitGroup.sandbox_id == sid)
                             .group_by(m.ChitGroup.scheme_id)).all())
    return [scheme_out(s, counts.get(s.id, 0)) for s in db.scalars(select(m.Scheme).where(m.Scheme.sandbox_id == sid).order_by(m.Scheme.chit_value))]


class SchemeIn(BaseModel):
    code: str
    name: str = ""
    chit_value: float = Field(gt=0)
    duration_months: int = Field(gt=1, le=120)
    members_count: int = Field(gt=1, le=200)
    foreman_commission_pct: float = 5
    gst_pct: float = 18
    min_bid_pct: float = 5
    max_bid_pct: float = 40


@router.post("/schemes")
def create_scheme(body: SchemeIn, _u=CREATE, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    code = body.code.strip().lower().replace("×", "x")
    if not ops.SCHEME_CODE.match(code):
        raise HTTPException(422, "Scheme code must look like 3x30 (lakh x months)")
    if db.scalar(select(m.Scheme).where(m.Scheme.sandbox_id == sid, m.Scheme.code == code)):
        raise HTTPException(409, f"Scheme {code} already exists")
    if body.members_count != body.duration_months:
        # ASSUMPTION: in a chit group every member wins once, so members = months.
        raise HTTPException(422, "Number of members must equal the number of months")
    if not (0 < body.min_bid_pct < body.max_bid_pct <= 50):
        raise HTTPException(422, "Bid limits must satisfy 0 < minimum < maximum <= 50%")
    inst = round(body.chit_value / body.duration_months, 2)
    s = m.Scheme(sandbox_id=sid, code=code, name=body.name or f"{code} scheme", chit_value=body.chit_value,
                 duration_months=body.duration_months, members_count=body.members_count, installment=inst,
                 foreman_commission_pct=body.foreman_commission_pct, gst_pct=body.gst_pct, min_bid_pct=body.min_bid_pct,
                 max_bid_pct=body.max_bid_pct, status="active", audit_status="pending")
    db.add(s)
    db.commit()
    return scheme_out(s)


class AuditIn(BaseModel):
    decision: str  # verified | rejected
    note: str = ""


@router.post("/schemes/{scheme_id}/audit")
def audit_scheme(scheme_id: int, body: AuditIn, _u=Depends(require("audit", "edit")), sid: int = Depends(sandbox_id),
                 db: Session = Depends(get_db)):
    s = _get(db, m.Scheme, scheme_id, sid, "Scheme")
    if body.decision not in ("verified", "rejected"):
        raise HTTPException(422, "decision must be verified or rejected")
    if body.decision == "rejected" and not body.note.strip():
        raise HTTPException(422, "Give a reason when rejecting")
    s.audit_status, s.audit_note = body.decision, body.note
    db.commit()
    return scheme_out(s)


# ------------------------------------------------------------------ groups
def group_out(db: Session, g: m.ChitGroup, s: m.Scheme) -> dict:
    ens = db.scalars(select(m.Enrollment).where(m.Enrollment.group_id == g.id)).all()
    return {"id": g.id, "code": g.code, "scheme_id": s.id, "scheme": s.code, "chit_value": s.chit_value,
            "branch_code": g.branch_code, "start_date": g.start_date, "auction_day": g.auction_day,
            "current_month": g.current_month, "duration_months": s.duration_months, "status": g.status,
            "pso_number": g.pso_number, "tickets": len(ens), "vacant": sum(e.status == "Vacant" for e in ens),
            "enrolled": sum(e.member_id is not None for e in ens), "installment": s.installment}


@router.get("/groups")
def groups(status: str | None = None, _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    schemes_ = {s.id: s for s in db.scalars(select(m.Scheme).where(m.Scheme.sandbox_id == sid))}
    q = select(m.ChitGroup).where(m.ChitGroup.sandbox_id == sid)
    if status:
        q = q.where(m.ChitGroup.status == status)
    return [group_out(db, g, schemes_[g.scheme_id]) for g in db.scalars(q.order_by(m.ChitGroup.id))]


class GroupIn(BaseModel):
    scheme_id: int
    branch_code: str
    start_date: date
    auction_day: int = Field(ge=1, le=28)


@router.post("/groups")
def create_group(body: GroupIn, _u=CREATE, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    s = _get(db, m.Scheme, body.scheme_id, sid, "Scheme")
    if s.audit_status == "rejected":
        raise HTTPException(422, "This scheme was rejected by audit")
    if not db.scalar(select(m.Branch).where(m.Branch.sandbox_id == sid, m.Branch.code == body.branch_code)):
        raise HTTPException(422, "Unknown branch")
    if body.start_date < date.today():
        raise HTTPException(422, "Start date cannot be in the past")
    n = db.scalar(select(func.count()).select_from(m.ChitGroup).where(m.ChitGroup.sandbox_id == sid)) or 0
    g = m.ChitGroup(sandbox_id=sid, code=f"KC{s.code.upper()}-{n + 1:02d}", scheme_id=s.id, branch_code=body.branch_code,
                    start_date=body.start_date, auction_day=body.auction_day, current_month=0, status="forming", pso_number="")
    db.add(g)
    db.flush()
    for t in range(1, s.members_count + 1):
        db.add(m.Enrollment(sandbox_id=sid, group_id=g.id, ticket_no=t, status="Vacant"))
    db.commit()
    return group_out(db, g, s)


@router.get("/groups/{group_id}")
def group_detail(group_id: int, _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    g = _get(db, m.ChitGroup, group_id, sid, "Group")
    s = ops.scheme_of(db, g)
    mem = {x.id: x for x in db.scalars(select(m.Member).where(m.Member.sandbox_id == sid))}
    tickets = []
    for e in db.scalars(select(m.Enrollment).where(m.Enrollment.group_id == g.id).order_by(m.Enrollment.ticket_no)):
        mm = mem.get(e.member_id) if e.member_id else None
        tickets.append({"id": e.id, "ticket_no": e.ticket_no, "status": e.status, "member_id": e.member_id,
                        "member": mm.name if mm else "", "member_code": mm.code if mm else "",
                        "prized_month": e.prized_month, "prize_amount": e.prize_amount,
                        "outstanding": ops.outstanding(db, e.id, date.today()) if e.member_id else 0})
    auctions = [{"id": a.id, "month_no": a.month_no, "date": a.auction_date, "status": a.status, "kind": a.kind,
                 "winning_bid": a.winning_bid, "dividend": a.dividend_per_member}
                for a in db.scalars(select(m.Auction).where(m.Auction.group_id == g.id).order_by(m.Auction.month_no))]
    return {**group_out(db, g, s), "tickets_list": tickets, "auctions": auctions}


class PsoIn(BaseModel):
    pso_number: str


@router.post("/groups/{group_id}/commence")
def commence_group(group_id: int, body: PsoIn, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    """Start a forming group: needs the registrar order (PSO) number and every ticket filled.
    ASSUMPTION: a group can start only when all tickets are enrolled."""
    g = _get(db, m.ChitGroup, group_id, sid, "Group")
    if g.status != "forming":
        raise HTTPException(409, "Group already started")
    if not body.pso_number.strip():
        raise HTTPException(422, "Enter the registrar (PSO) order number")
    vacant = db.scalar(select(func.count()).select_from(m.Enrollment).where(m.Enrollment.group_id == g.id, m.Enrollment.status == "Vacant"))
    if vacant:
        raise HTTPException(422, f"{vacant} tickets are still vacant")
    s = ops.scheme_of(db, g)
    g.pso_number, g.status, g.current_month = body.pso_number.strip(), "running", 1
    db.add(m.Auction(sandbox_id=sid, group_id=g.id, month_no=1, auction_date=ops.month_date(g.start_date, 1, g.auction_day),
                     kind="foreman", status="completed", min_bid=0, winning_bid=0, prize_amount=s.chit_value))
    db.add(m.Auction(sandbox_id=sid, group_id=g.id, month_no=2, auction_date=ops.month_date(g.start_date, 2, g.auction_day),
                     status="scheduled", min_bid=s.chit_value * s.min_bid_pct / 100))
    db.commit()
    return group_out(db, g, s)


# ------------------------------------------------------------------ members
def member_out(x: m.Member, chits: int = 0) -> dict:
    return {"id": x.id, "code": x.code, "member_type": x.member_type, "company_type": x.company_type, "name": x.name,
            "joint_name": x.joint_name, "phone": x.phone, "email": x.email, "dob": x.dob, "gender": x.gender,
            "address": x.address, "city": x.city, "pincode": x.pincode, "aadhaar": x.aadhaar, "pan": x.pan,
            "occupation": x.occupation, "employer": x.employer, "monthly_income": x.monthly_income,
            "nominee_name": x.nominee_name, "nominee_relation": x.nominee_relation, "nominee_phone": x.nominee_phone,
            "kyc_status": x.kyc_status, "branch_code": x.branch_code, "lead_id": x.lead_id, "created_at": x.created_at,
            "chits": chits}


@router.get("/members")
def members(q: str = "", branch: str = "", _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    stmt = select(m.Member).where(m.Member.sandbox_id == sid)
    if q:
        like = f"%{q}%"
        stmt = stmt.where((m.Member.name.ilike(like)) | (m.Member.phone.like(like)) | (m.Member.code.ilike(like)))
    if branch:
        stmt = stmt.where(m.Member.branch_code == branch)
    counts = dict(db.execute(select(m.Enrollment.member_id, func.count()).where(m.Enrollment.sandbox_id == sid,
                                                                               m.Enrollment.member_id.is_not(None))
                             .group_by(m.Enrollment.member_id)).all())
    return [member_out(x, counts.get(x.id, 0)) for x in db.scalars(stmt.order_by(m.Member.id.desc()))]


@router.get("/members/{member_id}")
def member_detail(member_id: int, _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    x = _get(db, m.Member, member_id, sid, "Member")
    groups_ = {g.id: g for g in db.scalars(select(m.ChitGroup).where(m.ChitGroup.sandbox_id == sid))}
    schemes_ = {s.id: s for s in db.scalars(select(m.Scheme).where(m.Scheme.sandbox_id == sid))}
    chits = []
    for e in db.scalars(select(m.Enrollment).where(m.Enrollment.member_id == x.id)):
        g = groups_[e.group_id]
        s = schemes_[g.scheme_id]
        paid = db.scalar(select(func.coalesce(func.sum(m.Due.paid_amount), 0)).where(m.Due.enrollment_id == e.id)) or 0
        chits.append({"enrollment_id": e.id, "group": g.code, "group_id": g.id, "scheme": s.code, "ticket_no": e.ticket_no,
                      "status": e.status, "chit_value": s.chit_value, "installment": s.installment, "paid": round(paid, 2),
                      "outstanding": ops.outstanding(db, e.id, date.today()), "prized_month": e.prized_month,
                      "prize_amount": e.prize_amount, "agreement_status": e.agreement_status, "enrolled_date": e.enrolled_date})
    receipts = [{"id": r.id, "receipt_no": r.receipt_no, "date": r.receipt_date, "amount": r.amount, "mode": r.mode, "status": r.status}
                for r in db.scalars(select(m.Receipt).where(m.Receipt.member_id == x.id).order_by(m.Receipt.receipt_date.desc()).limit(50))]
    return {**member_out(x, len(chits)), "chits_list": chits, "receipts": receipts}


class MemberIn(BaseModel):
    member_type: str = "individual"
    company_type: str | None = None
    name: str
    joint_name: str | None = None
    phone: str
    email: str = ""
    dob: date | None = None
    gender: str = ""
    address: str = ""
    city: str = ""
    pincode: str = ""
    aadhaar: str = ""
    pan: str = ""
    occupation: str = "Employee"
    employer: str = ""
    monthly_income: float = 0
    nominee_name: str = ""
    nominee_relation: str = ""
    nominee_phone: str = ""
    branch_code: str = "YPR"
    lead_id: int | None = None


def _validate_member(b: MemberIn) -> None:
    import re
    if b.member_type not in ("individual", "joint", "company"):
        raise HTTPException(422, "Member type must be individual, joint or company")
    if b.member_type == "joint" and not (b.joint_name or "").strip():
        raise HTTPException(422, "Joint member name is required")
    if b.member_type == "company" and b.company_type not in ("proprietorship", "partnership", "others"):
        raise HTTPException(422, "Choose the company type")
    if not re.fullmatch(r"[6-9]\d{9}", b.phone):
        raise HTTPException(422, "Phone must be a 10-digit Indian mobile number")
    if b.pan and not re.fullmatch(r"[A-Z]{5}\d{4}[A-Z]", b.pan.upper()):
        raise HTTPException(422, "PAN format is ABCDE1234F")
    if b.aadhaar and not re.fullmatch(r"\d{12}|X{4}-X{4}-\d{4}", b.aadhaar.replace(" ", "")):
        raise HTTPException(422, "Aadhaar must be 12 digits")
    if b.member_type != "company" and not b.nominee_name.strip():
        raise HTTPException(422, "Nominee name is required")
    if b.pincode and not re.fullmatch(r"\d{6}", b.pincode):
        raise HTTPException(422, "Pincode must be 6 digits")


def _mask(aadhaar: str) -> str:
    a = aadhaar.replace(" ", "")
    return f"XXXX-XXXX-{a[-4:]}" if len(a) == 12 and a.isdigit() else a


@router.post("/members")
def create_member(body: MemberIn, _u=CREATE, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    _validate_member(body)
    if db.scalar(select(m.Member).where(m.Member.sandbox_id == sid, m.Member.phone == body.phone)):
        raise HTTPException(409, "A member with this phone number already exists")
    codes = db.scalars(select(m.Member.code).where(m.Member.sandbox_id == sid)).all()
    nxt = max([int(c.split("-")[1]) for c in codes if c.startswith("M-")] + [1000]) + 1
    data = body.model_dump()
    data["aadhaar"] = _mask(body.aadhaar)  # store masked only, even in training
    data["pan"] = body.pan.upper()
    x = m.Member(sandbox_id=sid, code=f"M-{nxt}", kyc_status="verified" if body.pan and body.aadhaar else "pending", **data)
    db.add(x)
    if body.lead_id:
        lead = db.get(m.Lead, body.lead_id)
        if lead and lead.sandbox_id == sid:
            db.add(m.LeadActivity(sandbox_id=sid, lead_id=lead.id, kind="status", text=f"Member {x.code} created from this lead",
                                  created_by="You"))
    db.commit()
    return member_out(x)


@router.patch("/members/{member_id}")
def update_member(member_id: int, body: MemberIn, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    x = _get(db, m.Member, member_id, sid, "Member")
    _validate_member(body)
    for k, v in body.model_dump().items():
        if k == "aadhaar":
            v = _mask(v) if v else x.aadhaar
        setattr(x, k, v)
    x.kyc_status = "verified" if x.pan and x.aadhaar else "pending"
    db.commit()
    return member_out(x)


class EnrolIn(BaseModel):
    group_id: int
    ticket_no: int | None = None
    agent_id: int | None = None


@router.post("/members/{member_id}/enrol")
def enrol(member_id: int, body: EnrolIn, _u=CREATE, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    x = _get(db, m.Member, member_id, sid, "Member")
    g = _get(db, m.ChitGroup, body.group_id, sid, "Group")
    if g.status == "closed":
        raise HTTPException(422, "Group is closed")
    if x.kyc_status != "verified":
        raise HTTPException(422, "Complete KYC (Aadhaar and PAN) before enrolling")
    q = select(m.Enrollment).where(m.Enrollment.group_id == g.id, m.Enrollment.status == "Vacant")
    if body.ticket_no:
        q = q.where(m.Enrollment.ticket_no == body.ticket_no)
    e = db.scalars(q.order_by(m.Enrollment.ticket_no)).first()
    if not e:
        raise HTTPException(409, "No vacant ticket" + (f" #{body.ticket_no}" if body.ticket_no else "") + " in this group")
    s = ops.scheme_of(db, g)
    e.member_id, e.status, e.enrolled_date, e.agreement_status = x.id, "NPS", date.today(), "pending"
    e.agent_id = body.agent_id
    n = ops.create_dues(db, sid, e, g, s)
    db.commit()
    return {"enrollment_id": e.id, "group": g.code, "ticket_no": e.ticket_no, "dues_created": n, "status": e.status}


@router.get("/lookup")
def lookup(phone: str, _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    x = db.scalar(select(m.Member).where(m.Member.sandbox_id == sid, m.Member.phone == phone))
    return member_out(x) if x else None


# ------------------------------------------------------------------ receipts
class ReceiptIn(BaseModel):
    enrollment_id: int
    amount: float = Field(gt=0)
    mode: str
    reference: str = ""
    bank: str = ""
    receipt_date: date | None = None
    split: list[dict] = []
    bp_adjustment: float = 0
    advance_adjustment: float = 0


def receipt_out(r: m.Receipt, mem: dict, ens: dict, groups_: dict) -> dict:
    e = ens.get(r.enrollment_id)
    return {"id": r.id, "receipt_no": r.receipt_no, "date": r.receipt_date, "amount": r.amount, "mode": r.mode,
            "reference": r.reference, "bank": r.bank, "member": mem[r.member_id].name if r.member_id in mem else "",
            "member_code": mem[r.member_id].code if r.member_id in mem else "", "member_id": r.member_id,
            "group": groups_[e.group_id].code if e else "", "ticket_no": e.ticket_no if e else None,
            "settled": r.settled, "settled_at": r.settled_at, "status": r.status, "collected_by": r.collected_by,
            "created_at": r.created_at, "split": r.split}


def _maps(db: Session, sid: int):
    mem = {x.id: x for x in db.scalars(select(m.Member).where(m.Member.sandbox_id == sid))}
    ens = {x.id: x for x in db.scalars(select(m.Enrollment).where(m.Enrollment.sandbox_id == sid))}
    groups_ = {x.id: x for x in db.scalars(select(m.ChitGroup).where(m.ChitGroup.sandbox_id == sid))}
    return mem, ens, groups_


@router.get("/receipts")
def receipts(date_from: date | None = None, date_to: date | None = None, mode: str = "", settled: bool | None = None,
             q: str = "", _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    stmt = select(m.Receipt).where(m.Receipt.sandbox_id == sid)
    if date_from:
        stmt = stmt.where(m.Receipt.receipt_date >= date_from)
    if date_to:
        stmt = stmt.where(m.Receipt.receipt_date <= date_to)
    if mode:
        stmt = stmt.where(m.Receipt.mode == mode)
    if settled is not None:
        stmt = stmt.where(m.Receipt.settled.is_(settled))
    mem, ens, groups_ = _maps(db, sid)
    rows = [receipt_out(r, mem, ens, groups_) for r in db.scalars(stmt.order_by(m.Receipt.id.desc()).limit(1000))]
    if q:
        ql = q.lower()
        rows = [r for r in rows if ql in r["member"].lower() or ql in r["receipt_no"].lower() or ql in r["member_code"].lower()]
    return rows


@router.get("/enrollment-search")
def enrollment_search(q: str = "", eid: int | None = None, _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    """For the receipt screen: find a member's tickets with the amount due today."""
    mem, ens, groups_ = _maps(db, sid)
    ql = q.lower().strip()
    out = []
    for e in ens.values():
        if not e.member_id or e.status in ("Vacant", "Cancelled", "Terminated", "Transferred"):
            continue
        if eid and e.id != eid:
            continue
        x = mem[e.member_id]
        g = groups_[e.group_id]
        if ql and not (ql in x.name.lower() or ql in x.phone or ql in x.code.lower() or ql in g.code.lower()):
            continue
        out.append({"enrollment_id": e.id, "member_id": x.id, "member": x.name, "member_code": x.code, "phone": x.phone,
                    "group": g.code, "ticket_no": e.ticket_no, "status": e.status, "due_today": ops.outstanding(db, e.id, date.today())})
        if len(out) >= 30:
            break
    return out


@router.post("/receipts")
def create_receipt(body: ReceiptIn, _u=CREATE, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    e = _get(db, m.Enrollment, body.enrollment_id, sid, "Ticket")
    if not e.member_id:
        raise HTTPException(422, "This ticket has no member")
    if body.mode not in ops.PAYMENT_MODES:
        raise HTTPException(422, "Unknown payment mode")
    if body.mode in ("upi", "neft_rtgs", "nach", "wallet", "autopay") and not body.reference.strip():
        raise HTTPException(422, "Enter the transaction / UTR reference")
    if body.mode == "cheque" and (not body.reference.strip() or not body.bank.strip()):
        raise HTTPException(422, "Enter the cheque number and bank")
    if body.mode == "multiple":
        total = round(sum(float(p.get("amount", 0)) for p in body.split), 2)
        if len(body.split) < 2 or abs(total - body.amount) > 0.01:
            raise HTTPException(422, "Multiple payment: add at least two modes whose amounts add up to the total")
    if body.mode == "cash" and body.amount > 199999:
        # ASSUMPTION: Income-tax rule 269ST - cash of Rs 2 lakh or more is not accepted.
        raise HTTPException(422, "Cash of ₹2,00,000 or more cannot be accepted (section 269ST)")
    rdate = body.receipt_date or date.today()
    if rdate > date.today():
        raise HTTPException(422, "Receipt date cannot be in the future")
    r = m.Receipt(sandbox_id=sid, receipt_no=ops.next_no(db, sid, m.Receipt, "receipt_no", "RC-"), enrollment_id=e.id,
                  member_id=e.member_id, amount=body.amount, mode=body.mode, reference=body.reference, bank=body.bank,
                  receipt_date=rdate, settled=False, split=body.split, bp_adjustment=body.bp_adjustment,
                  advance_adjustment=body.advance_adjustment)
    db.add(r)
    left, months = ops.apply_to_dues(db, e.id, body.amount + body.bp_adjustment + body.advance_adjustment, rdate)
    g = db.get(m.ChitGroup, e.group_id)
    if body.mode == "multiple":
        lines = [(ops.MODE_LEDGER.get(p.get("mode", "cash"), "Cash in hand"), float(p["amount"]), 0) for p in body.split]
    else:
        lines = [(ops.MODE_LEDGER.get(body.mode, "Cash in hand"), body.amount, 0)]
    db.flush()
    ops.post_voucher(db, sid, "receipt", rdate, f"Subscription {g.code} ticket {e.ticket_no} - {r.receipt_no}",
                     lines + [("Subscription received (chit groups)", 0, body.amount)], source=f"receipt:{r.receipt_no}")
    db.commit()
    mem, ens, groups_ = _maps(db, sid)
    return {**receipt_out(r, mem, ens, groups_), "months_paid": months, "advance": left}


class CancelIn(BaseModel):
    reason: str


@router.post("/receipts/{receipt_id}/cancel")
def cancel_receipt(receipt_id: int, body: CancelIn, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    r = _get(db, m.Receipt, receipt_id, sid, "Receipt")
    if r.status == "cancelled":
        raise HTTPException(409, "Already cancelled")
    if r.settled:
        raise HTTPException(422, "A settled receipt cannot be cancelled - raise a repayment voucher instead")
    if not body.reason.strip():
        raise HTTPException(422, "Give a reason")
    r.status = "cancelled"
    left = r.amount
    for d in db.scalars(select(m.Due).where(m.Due.enrollment_id == r.enrollment_id, m.Due.paid_amount > 0).order_by(m.Due.month_no.desc())):
        if left <= 0:
            break
        take = min(d.paid_amount, left)
        d.paid_amount = round(d.paid_amount - take, 2)
        d.status = "pending" if d.paid_amount <= 0 else "partial"
        left -= take
    ops.post_voucher(db, sid, "journal", date.today(), f"Reversal of {r.receipt_no}: {body.reason}",
                     [("Subscription received (chit groups)", r.amount, 0), (ops.MODE_LEDGER.get(r.mode, "Cash in hand"), 0, r.amount)],
                     source=f"receipt-cancel:{r.receipt_no}")
    db.commit()
    return {"ok": True}


# ------------------------------------------------------------------ collection
@router.get("/collection/duelist")
def due_list(branch: str = "", agent_id: int | None = None, bucket: str = "", _u=VIEW, sid: int = Depends(sandbox_id),
             db: Session = Depends(get_db)):
    today = date.today()
    mem, ens, groups_ = _maps(db, sid)
    emps = {x.id: x for x in db.scalars(select(m.Employee).where(m.Employee.sandbox_id == sid))}
    agg: dict[int, dict] = {}
    for d in db.scalars(select(m.Due).where(m.Due.sandbox_id == sid, m.Due.status != "paid", m.Due.due_date <= today)):
        e = ens.get(d.enrollment_id)
        if not e or not e.member_id:
            continue
        a = agg.setdefault(e.id, {"enrollment_id": e.id, "amount": 0.0, "months": 0, "oldest": d.due_date})
        a["amount"] += d.amount - d.paid_amount
        a["months"] += 1
        a["oldest"] = min(a["oldest"], d.due_date)
    rows = []
    for a in agg.values():
        e = ens[a["enrollment_id"]]
        g = groups_[e.group_id]
        x = mem[e.member_id]
        days = ops.days_overdue(a["oldest"], today)
        b = ops.bucket(days)
        if branch and g.branch_code != branch:
            continue
        if agent_id and e.agent_id != agent_id:
            continue
        if bucket and b != bucket:
            continue
        rows.append({"enrollment_id": e.id, "member_id": x.id, "member": x.name, "member_code": x.code, "phone": x.phone,
                     "group": g.code, "ticket_no": e.ticket_no, "branch": g.branch_code, "status": e.status,
                     "due_amount": round(a["amount"], 2), "months_due": a["months"], "oldest_due": a["oldest"],
                     "days_overdue": days, "bucket": b, "agent_id": e.agent_id,
                     "agent": emps[e.agent_id].name if e.agent_id in emps else "-"})
    return sorted(rows, key=lambda r: -r["days_overdue"])


class SettleIn(BaseModel):
    receipt_ids: list[int]
    deposit_ledger: str = "SBI current account"


@router.post("/collection/settle")
def settle(body: SettleIn, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    """Settle the day's collected receipts: the money is handed over / deposited to the bank."""
    if not body.receipt_ids:
        raise HTTPException(422, "Select receipts to settle")
    rs = [r for r in db.scalars(select(m.Receipt).where(m.Receipt.id.in_(body.receipt_ids))) if r.sandbox_id == sid]
    done, cash = 0, 0.0
    for r in rs:
        if r.settled or r.status != "active":
            continue
        r.settled, r.settled_at = True, datetime.now()
        done += 1
        if r.mode == "cash":
            cash += r.amount
    if cash:
        ops.post_voucher(db, sid, "contra", date.today(), f"Cash collection deposited ({done} receipts)",
                         [(body.deposit_ledger, cash, 0), ("Cash in hand", 0, cash)], source="settle")
    db.commit()
    return {"settled": done, "cash_deposited": cash}


@router.get("/collection/settled")
def settled_report(on: date | None = None, _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    day = on or date.today()
    mem, ens, groups_ = _maps(db, sid)
    rows = []
    for r in db.scalars(select(m.Receipt).where(m.Receipt.sandbox_id == sid, m.Receipt.settled.is_(True))):
        if r.settled_at and r.settled_at.date() == day:
            rows.append(receipt_out(r, mem, ens, groups_))
    return rows


class TransferIn(BaseModel):
    from_agent_id: int
    to_agent_id: int
    enrollment_ids: list[int] = []
    reason: str = ""


@router.post("/collection/agent-transfer")
def agent_transfer(body: TransferIn, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    if body.from_agent_id == body.to_agent_id:
        raise HTTPException(422, "Choose two different agents")
    emps = {x.id: x for x in db.scalars(select(m.Employee).where(m.Employee.sandbox_id == sid))}
    if body.from_agent_id not in emps or body.to_agent_id not in emps:
        raise HTTPException(404, "Agent not found")
    q = select(m.Enrollment).where(m.Enrollment.sandbox_id == sid, m.Enrollment.agent_id == body.from_agent_id)
    if body.enrollment_ids:
        q = q.where(m.Enrollment.id.in_(body.enrollment_ids))
    moved = 0
    for e in db.scalars(q):
        e.agent_id = body.to_agent_id
        moved += 1
    if not moved:
        raise HTTPException(422, "The source agent has no tickets to transfer")
    n = db.scalar(select(func.count()).select_from(m.Record).where(m.Record.sandbox_id == sid, m.Record.entity == "agent_transfer")) or 0
    db.add(m.Record(sandbox_id=sid, entity="agent_transfer", data={
        "transfer_no": f"AT-{n + 1:04d}", "from_agent": emps[body.from_agent_id].name, "to_agent": emps[body.to_agent_id].name,
        "tickets": moved, "date": date.today().isoformat(), "reason": body.reason or "-", "status": "Completed"}))
    db.commit()
    return {"moved": moved}


@router.get("/agents")
def agents(_u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    counts = dict(db.execute(select(m.Enrollment.agent_id, func.count()).where(m.Enrollment.sandbox_id == sid,
                                                                              m.Enrollment.agent_id.is_not(None))
                             .group_by(m.Enrollment.agent_id)).all())
    return [{"id": x.id, "name": x.name, "code": x.code, "branch": x.branch_code, "designation": x.designation,
             "tickets": counts.get(x.id, 0)} for x in db.scalars(select(m.Employee).where(m.Employee.sandbox_id == sid))
            if counts.get(x.id) or "collection" in (x.designation or "").lower()]


# ------------------------------------------------------------------ generate payable + agreements
@router.get("/payable")
def payable(_u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    """Prized tickets whose prize amount is not yet released (needs guarantor approval first)."""
    mem, ens, groups_ = _maps(db, sid)
    guar = defaultdict(list)
    for gu in db.scalars(select(m.Guarantor).where(m.Guarantor.sandbox_id == sid)):
        guar[gu.enrollment_id].append(gu.status)
    rows = []
    for e in ens.values():
        if e.prized_month and not e.payable_released and e.member_id:
            g = groups_[e.group_id]
            s = db.get(m.Scheme, g.scheme_id)
            out = ops.outstanding(db, e.id, date.today())
            gst = guar.get(e.id, [])
            rows.append({"enrollment_id": e.id, "member": mem[e.member_id].name, "member_code": mem[e.member_id].code,
                         "group": g.code, "ticket_no": e.ticket_no, "prized_month": e.prized_month, "status": e.status,
                         "prize_amount": e.prize_amount or 0, "outstanding": out,
                         "net_payable": round((e.prize_amount or 0) - out, 2), "chit_value": s.chit_value,
                         "guarantor": "secondary_approved" if "secondary_approved" in gst else (gst[0] if gst else "none"),
                         "ready": "secondary_approved" in gst})
    return rows


@router.post("/payable/{enrollment_id}/generate")
def generate_payable(enrollment_id: int, _u=CREATE, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    e = _get(db, m.Enrollment, enrollment_id, sid, "Ticket")
    if not e.prized_month or e.payable_released:
        raise HTTPException(409, "Nothing to release for this ticket")
    ok = db.scalar(select(m.Guarantor).where(m.Guarantor.enrollment_id == e.id, m.Guarantor.status == "secondary_approved"))
    if not ok:
        raise HTTPException(422, "Guarantor needs secondary approval before the payable can be generated")
    x = db.get(m.Member, e.member_id)
    out = ops.outstanding(db, e.id, date.today())
    gross = e.prize_amount or 0
    v = m.PaymentVoucher(sandbox_id=sid, voucher_no=ops.next_no(db, sid, m.PaymentVoucher, "voucher_no", "PV-SB-", 5), kind="SB",
                         enrollment_id=e.id, payee=x.name, purpose="Prize amount payment", gross_amount=gross,
                         deductions=out, net_amount=round(gross - out, 2), status="pending")
    db.add(v)
    e.payable_released = True
    e.status = "ASB"  # ASSUMPTION: ASB = approved SB, payment voucher raised
    db.commit()
    return {"voucher_no": v.voucher_no, "net_amount": v.net_amount}


@router.get("/agreements")
def agreements(status: str = "", _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    mem, ens, groups_ = _maps(db, sid)
    return [{"enrollment_id": e.id, "member": mem[e.member_id].name, "member_code": mem[e.member_id].code,
             "group": groups_[e.group_id].code, "ticket_no": e.ticket_no, "enrolled_date": e.enrolled_date,
             "agreement_status": e.agreement_status, "status": e.status}
            for e in ens.values() if e.member_id and (not status or e.agreement_status == status)]


class AgreementIn(BaseModel):
    agreement_status: str


@router.patch("/agreements/{enrollment_id}")
def set_agreement(enrollment_id: int, body: AgreementIn, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    e = _get(db, m.Enrollment, enrollment_id, sid, "Ticket")
    if body.agreement_status not in ("pending", "signed", "revise"):
        raise HTTPException(422, "Status must be pending, signed or revise")
    e.agreement_status = body.agreement_status
    db.commit()
    return {"ok": True}


# ------------------------------------------------------------------ reports
@router.get("/reports/enrollment")
def enrollment_report(date_from: date | None = None, date_to: date | None = None, _u=VIEW, sid: int = Depends(sandbox_id),
                      db: Session = Depends(get_db)):
    mem, ens, groups_ = _maps(db, sid)
    schemes_ = {s.id: s for s in db.scalars(select(m.Scheme).where(m.Scheme.sandbox_id == sid))}
    rows = []
    for e in ens.values():
        if not e.member_id or not e.enrolled_date:
            continue
        if date_from and e.enrolled_date < date_from or date_to and e.enrolled_date > date_to:
            continue
        g = groups_[e.group_id]
        rows.append({"enrollment_id": e.id, "member_id": e.member_id, "enrolled_date": e.enrolled_date, "member": mem[e.member_id].name,
                     "member_code": mem[e.member_id].code, "group": g.code, "scheme": schemes_[g.scheme_id].code,
                     "ticket_no": e.ticket_no, "branch": g.branch_code, "status": e.status,
                     "chit_value": schemes_[g.scheme_id].chit_value})
    return sorted(rows, key=lambda r: r["enrolled_date"], reverse=True)


@router.get("/reports/group-business")
def group_business(_u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    out = []
    today = date.today()
    for g in groups(None, None, sid, db):
        ens_ids = db.scalars(select(m.Enrollment.id).where(m.Enrollment.group_id == g["id"])).all()
        collected = db.scalar(select(func.coalesce(func.sum(m.Receipt.amount), 0)).where(m.Receipt.enrollment_id.in_(ens_ids),
                                                                                         m.Receipt.status == "active")) or 0
        due = db.scalar(select(func.coalesce(func.sum(m.Due.amount - m.Due.paid_amount), 0))
                        .where(m.Due.enrollment_id.in_(ens_ids), m.Due.status != "paid", m.Due.due_date <= today)) or 0
        out.append({**g, "business_value": g["chit_value"] * g["enrolled"],
                    "collected": round(collected, 2), "outstanding": round(due, 2)})
    return out


@router.get("/stats")
def ops_stats(_u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    today = date.today()
    coll = db.scalar(select(func.coalesce(func.sum(m.Receipt.amount), 0)).where(m.Receipt.sandbox_id == sid, m.Receipt.receipt_date == today,
                                                                                m.Receipt.status == "active")) or 0
    unsettled = db.scalar(select(func.count()).select_from(m.Receipt).where(m.Receipt.sandbox_id == sid, m.Receipt.settled.is_(False),
                                                                           m.Receipt.status == "active")) or 0
    return {"collection_today": coll, "unsettled": unsettled,
            "members": db.scalar(select(func.count()).select_from(m.Member).where(m.Member.sandbox_id == sid)),
            "running_groups": db.scalar(select(func.count()).select_from(m.ChitGroup).where(m.ChitGroup.sandbox_id == sid,
                                                                                            m.ChitGroup.status == "running")),
            "date": today, "yesterday": today - timedelta(days=1)}

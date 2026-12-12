"""Auction cycle, guarantor / document approval and payment vouchers.

Cycle: scheduled auction -> start (live) -> bids (NPS tickets only, within min/max) -> close (highest bid wins,
prize = chit value - bid, dividend shared) -> winner becomes SB -> minute form + guarantor -> approve ->
secondary approval -> generate payable (ops router) -> payment voucher -> approve -> pay.
"""
from __future__ import annotations

from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from ..db import get_db
from ..deps import require, sandbox_id
from ..services import ops

router = APIRouter(prefix="/api", tags=["auction"])
VIEW = Depends(require("operation"))
CREATE = Depends(require("operation", "create"))
EDIT = Depends(require("operation", "edit"))


def _get(db: Session, model, oid: int, sid: int, what: str):
    o = db.get(model, oid)
    if not o or o.sandbox_id != sid:
        raise HTTPException(404, f"{what} not found")
    return o


def _ctx(db: Session, sid: int):
    mem = {x.id: x for x in db.scalars(select(m.Member).where(m.Member.sandbox_id == sid))}
    ens = {x.id: x for x in db.scalars(select(m.Enrollment).where(m.Enrollment.sandbox_id == sid))}
    groups = {x.id: x for x in db.scalars(select(m.ChitGroup).where(m.ChitGroup.sandbox_id == sid))}
    schemes = {x.id: x for x in db.scalars(select(m.Scheme).where(m.Scheme.sandbox_id == sid))}
    return mem, ens, groups, schemes


def auction_out(a: m.Auction, mem, ens, groups, schemes) -> dict:
    g = groups[a.group_id]
    s = schemes[g.scheme_id]
    w = ens.get(a.winner_enrollment_id) if a.winner_enrollment_id else None
    return {"id": a.id, "group_id": g.id, "group": g.code, "scheme": s.code, "branch": g.branch_code, "month_no": a.month_no,
            "auction_date": a.auction_date, "kind": a.kind, "status": a.status, "min_bid": a.min_bid,
            "max_bid": s.chit_value * s.max_bid_pct / 100, "chit_value": s.chit_value, "members_count": s.members_count,
            "commission_pct": s.foreman_commission_pct, "min_bid_floor": s.chit_value * s.min_bid_pct / 100, "winning_bid": a.winning_bid,
            "winner_enrollment_id": a.winner_enrollment_id, "winner": mem[w.member_id].name if w and w.member_id else "",
            "winner_ticket": w.ticket_no if w else None, "foreman_commission": a.foreman_commission,
            "gst_on_commission": a.gst_on_commission, "dividend_per_member": a.dividend_per_member,
            "prize_amount": a.prize_amount, "cancel_reason": a.cancel_reason}


@router.get("/auctions")
def auctions(tab: int = 1, _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    """tab 1 = post auction (completed), 2 = live auction (scheduled / live), 3 = SB list (prized, payment pending)."""
    mem, ens, groups, schemes = _ctx(db, sid)
    if tab == 3:
        rows = []
        for e in ens.values():
            if e.status in ("SB", "ASB") and e.member_id:
                g = groups[e.group_id]
                gu = db.scalars(select(m.Guarantor).where(m.Guarantor.enrollment_id == e.id)).all()
                rows.append({"enrollment_id": e.id, "member": mem[e.member_id].name, "member_code": mem[e.member_id].code,
                             "phone": mem[e.member_id].phone, "group": g.code, "ticket_no": e.ticket_no, "status": e.status,
                             "prized_month": e.prized_month, "prize_amount": e.prize_amount,
                             "guarantor_status": gu[0].status if gu else "not added", "payable_released": e.payable_released})
        return rows
    want = ["completed", "cancelled"] if tab == 1 else ["scheduled", "live"]
    q = select(m.Auction).where(m.Auction.sandbox_id == sid, m.Auction.status.in_(want))
    q = q.order_by(m.Auction.auction_date.desc() if tab == 1 else m.Auction.auction_date)
    return [auction_out(a, mem, ens, groups, schemes) for a in db.scalars(q)]


@router.get("/auctions/{auction_id}")
def auction_detail(auction_id: int, _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    a = _get(db, m.Auction, auction_id, sid, "Auction")
    mem, ens, groups, schemes = _ctx(db, sid)
    bids = []
    for b in db.scalars(select(m.Bid).where(m.Bid.auction_id == a.id).order_by(m.Bid.amount.desc())):
        e = ens.get(b.enrollment_id)
        bids.append({"id": b.id, "enrollment_id": b.enrollment_id, "ticket_no": e.ticket_no if e else None,
                     "member": mem[e.member_id].name if e and e.member_id else "", "amount": b.amount, "status": b.status,
                     "created_at": b.created_at})
    eligible = [{"enrollment_id": e.id, "ticket_no": e.ticket_no, "member": mem[e.member_id].name}
                for e in sorted(ens.values(), key=lambda x: x.ticket_no)
                if e.group_id == a.group_id and e.status == "NPS" and e.member_id]
    return {**auction_out(a, mem, ens, groups, schemes), "bids": bids, "eligible": eligible}


class MinBidIn(BaseModel):
    min_bid: float = Field(ge=0)


@router.patch("/auctions/{auction_id}/min-bid")
def set_min_bid(auction_id: int, body: MinBidIn, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    a = _get(db, m.Auction, auction_id, sid, "Auction")
    s = db.get(m.Scheme, db.get(m.ChitGroup, a.group_id).scheme_id)
    if a.status != "scheduled":
        raise HTTPException(409, "Minimum bid can be changed only before the auction starts")
    lo, hi = s.chit_value * s.min_bid_pct / 100, s.chit_value * s.max_bid_pct / 100
    if not (lo <= body.min_bid < hi):
        raise HTTPException(422, f"Minimum bid must be between ₹{lo:,.0f} and ₹{hi:,.0f}")
    a.min_bid = body.min_bid
    db.commit()
    return {"ok": True}


@router.post("/auctions/{auction_id}/start")
def start_auction(auction_id: int, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    a = _get(db, m.Auction, auction_id, sid, "Auction")
    if a.status != "scheduled":
        raise HTTPException(409, "Only a scheduled auction can be started")
    # ASSUMPTION: training allows starting any scheduled auction without waiting for the calendar date.
    a.status = "live"
    db.commit()
    return {"ok": True, "status": a.status}


class BidIn(BaseModel):
    enrollment_id: int
    amount: float = Field(gt=0)


@router.post("/auctions/{auction_id}/bids")
def place_bid(auction_id: int, body: BidIn, _u=CREATE, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    a = _get(db, m.Auction, auction_id, sid, "Auction")
    if a.status != "live":
        raise HTTPException(409, "The auction is not live")
    e = _get(db, m.Enrollment, body.enrollment_id, sid, "Ticket")
    if e.group_id != a.group_id:
        raise HTTPException(422, "Ticket is not in this group")
    if e.status != "NPS":
        raise HTTPException(422, f"Only non-prized (NPS) tickets can bid - this ticket is {e.status}")
    s = db.get(m.Scheme, db.get(m.ChitGroup, a.group_id).scheme_id)
    hi = s.chit_value * s.max_bid_pct / 100
    if body.amount < a.min_bid:
        raise HTTPException(422, f"Bid is below the minimum bid ₹{a.min_bid:,.0f}")
    if body.amount > hi:
        raise HTTPException(422, f"Bid is above the maximum ₹{hi:,.0f} ({s.max_bid_pct:.0f}% of chit value)")
    top = db.scalars(select(m.Bid).where(m.Bid.auction_id == a.id, m.Bid.status == "active").order_by(m.Bid.amount.desc())).first()
    if top and body.amount <= top.amount:
        raise HTTPException(422, f"Bid must be higher than the current highest bid ₹{top.amount:,.0f}")
    b = m.Bid(sandbox_id=sid, auction_id=a.id, enrollment_id=e.id, amount=body.amount)
    db.add(b)
    db.commit()
    return {"id": b.id, "amount": b.amount}


@router.post("/auctions/{auction_id}/bids/{bid_id}/cancel")
def cancel_bid(auction_id: int, bid_id: int, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    """Bid cancel BEFORE allocation (auction still live)."""
    a = _get(db, m.Auction, auction_id, sid, "Auction")
    b = _get(db, m.Bid, bid_id, sid, "Bid")
    if a.status != "live":
        raise HTTPException(409, "After the auction is closed, use 'Cancel after allocation' (re-auction)")
    b.status = "cancelled"
    db.commit()
    return {"ok": True}


@router.post("/auctions/{auction_id}/close")
def close_auction(auction_id: int, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    a = _get(db, m.Auction, auction_id, sid, "Auction")
    if a.status != "live":
        raise HTTPException(409, "Only a live auction can be closed")
    top = db.scalars(select(m.Bid).where(m.Bid.auction_id == a.id, m.Bid.status == "active").order_by(m.Bid.amount.desc())).first()
    if not top:
        raise HTTPException(422, "No bids yet - at least one bid is needed to close the auction")
    g = db.get(m.ChitGroup, a.group_id)
    s = db.get(m.Scheme, g.scheme_id)
    calc = ops.auction_maths(s, top.amount)
    a.status, a.winning_bid, a.winner_enrollment_id = "completed", top.amount, top.enrollment_id
    a.foreman_commission, a.gst_on_commission = calc["commission"], calc["gst"]
    a.dividend_per_member, a.prize_amount = calc["dividend"], calc["prize"]
    w = db.get(m.Enrollment, top.enrollment_id)
    w.status, w.prized_month, w.prize_amount, w.payable_released = "SB", a.month_no, calc["prize"], False
    # dividend reduces next month's installment for every member of the group
    for e in db.scalars(select(m.Enrollment).where(m.Enrollment.group_id == g.id, m.Enrollment.member_id.is_not(None))):
        d = db.scalar(select(m.Due).where(m.Due.enrollment_id == e.id, m.Due.month_no == a.month_no + 1))
        if d and d.paid_amount == 0:
            d.dividend = calc["dividend"]
            d.amount = round(s.installment - calc["dividend"], 2)
    ops.post_voucher(db, sid, "journal", date.today(), f"Auction {g.code} month {a.month_no}: foreman commission + GST",
                     [("Subscription received (chit groups)", calc["commission"] + calc["gst"], 0),
                      ("Foreman commission", 0, calc["commission"]), ("GST output payable", 0, calc["gst"])],
                     source=f"auction:{a.id}", gst=calc["gst"])
    ops.post_voucher(db, sid, "journal", date.today(), f"Prize amount payable {g.code} ticket {w.ticket_no}",
                     [("Subscription received (chit groups)", calc["prize"], 0), ("Prize money payable", 0, calc["prize"])],
                     source=f"auction:{a.id}")
    if a.month_no < s.duration_months:
        g.current_month = a.month_no + 1
        db.add(m.Auction(sandbox_id=sid, group_id=g.id, month_no=a.month_no + 1,
                         auction_date=ops.month_date(g.start_date, a.month_no + 1, g.auction_day), status="scheduled",
                         min_bid=s.chit_value * s.min_bid_pct / 100))
    db.commit()
    return {"winner_enrollment_id": w.id, **calc}


class ReasonIn(BaseModel):
    reason: str


@router.post("/auctions/{auction_id}/cancel")
def cancel_after_allocation(auction_id: int, body: ReasonIn, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    """Bid cancel AFTER allocation: the winner goes back to NPS and a re-auction is scheduled."""
    a = _get(db, m.Auction, auction_id, sid, "Auction")
    if a.status != "completed" or a.kind == "foreman":
        raise HTTPException(409, "Only a completed (non-foreman) auction can be cancelled")
    if not body.reason.strip():
        raise HTTPException(422, "Give the reason for cancelling")
    w = db.get(m.Enrollment, a.winner_enrollment_id) if a.winner_enrollment_id else None
    if w and w.payable_released:
        raise HTTPException(422, "The prize payable is already released - it cannot be cancelled now")
    if w:
        w.status, w.prized_month, w.prize_amount = "NPS", None, None
    a.status, a.cancel_reason = "cancelled", body.reason
    g = db.get(m.ChitGroup, a.group_id)
    s = db.get(m.Scheme, g.scheme_id)
    nxt = db.scalar(select(m.Auction).where(m.Auction.group_id == g.id, m.Auction.month_no == a.month_no + 1,
                                            m.Auction.status == "scheduled"))
    if nxt:
        db.delete(nxt)
    g.current_month = a.month_no
    db.add(m.Auction(sandbox_id=sid, group_id=g.id, month_no=a.month_no, auction_date=date.today(), kind="re_auction",
                     status="scheduled", min_bid=s.chit_value * s.min_bid_pct / 100))
    db.commit()
    return {"ok": True}


# ------------------------------------------------------------------ minute form + guarantors
@router.get("/minute-forms")
def minute_forms(_u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    mem, ens, groups, _ = _ctx(db, sid)
    out = []
    for f in db.scalars(select(m.MinuteForm).where(m.MinuteForm.sandbox_id == sid).order_by(m.MinuteForm.id.desc())):
        e = ens[f.enrollment_id]
        out.append({"id": f.id, "enrollment_id": e.id, "member": mem[e.member_id].name if e.member_id else "",
                    "group": groups[e.group_id].code, "ticket_no": e.ticket_no, "meeting_date": f.meeting_date,
                    "attendees": f.attendees, "decision": f.decision})
    return out


class MinuteIn(BaseModel):
    enrollment_id: int
    meeting_date: date
    attendees: str
    decision: str


@router.post("/minute-forms")
def add_minute(body: MinuteIn, _u=CREATE, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    e = _get(db, m.Enrollment, body.enrollment_id, sid, "Ticket")
    if not e.prized_month:
        raise HTTPException(422, "Minute form is for a prized (SB) ticket")
    if not body.attendees.strip() or not body.decision.strip():
        raise HTTPException(422, "Attendees and decision are required")
    f = m.MinuteForm(sandbox_id=sid, enrollment_id=e.id, meeting_date=body.meeting_date, attendees=body.attendees,
                     decision=body.decision)
    db.add(f)
    db.commit()
    return {"id": f.id}


def guarantor_out(gu: m.Guarantor, mem, ens, groups) -> dict:
    e = ens[gu.enrollment_id]
    return {"id": gu.id, "enrollment_id": e.id, "member": mem[e.member_id].name if e.member_id else "",
            "member_code": mem[e.member_id].code if e.member_id else "", "group": groups[e.group_id].code,
            "ticket_no": e.ticket_no, "prize_amount": e.prize_amount, "name": gu.name, "phone": gu.phone,
            "surety_type": gu.surety_type, "details": gu.details, "status": gu.status, "remarks": gu.remarks,
            "approved_by": gu.approved_by, "created_at": gu.created_at}


@router.get("/guarantors")
def guarantors(stage: str = "all", _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    """stage: all | approve (pending) | secondary (approved, waiting secondary)"""
    mem, ens, groups, _ = _ctx(db, sid)
    q = select(m.Guarantor).where(m.Guarantor.sandbox_id == sid)
    if stage == "approve":
        q = q.where(m.Guarantor.status == "pending")
    elif stage == "secondary":
        q = q.where(m.Guarantor.status == "approved")
    return [guarantor_out(x, mem, ens, groups) for x in db.scalars(q.order_by(m.Guarantor.id.desc()))]


SURETY_TYPES = ["personal", "asset", "government", "private", "itr"]


class GuarantorIn(BaseModel):
    enrollment_id: int
    name: str
    phone: str
    surety_type: str
    details: dict = {}


@router.post("/guarantors")
def add_guarantor(body: GuarantorIn, _u=CREATE, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    import re
    e = _get(db, m.Enrollment, body.enrollment_id, sid, "Ticket")
    if not e.prized_month:
        raise HTTPException(422, "Guarantor is needed only for a prized (SB) ticket")
    if body.surety_type not in SURETY_TYPES:
        raise HTTPException(422, "Surety type must be one of: " + ", ".join(SURETY_TYPES))
    if not re.fullmatch(r"[6-9]\d{9}", body.phone):
        raise HTTPException(422, "Phone must be a 10-digit mobile number")
    x = db.get(m.Member, e.member_id)
    if x and x.phone == body.phone:
        raise HTTPException(422, "The member cannot be their own guarantor")
    gu = m.Guarantor(sandbox_id=sid, enrollment_id=e.id, name=body.name, phone=body.phone, surety_type=body.surety_type,
                     details=body.details, status="pending")
    db.add(gu)
    db.commit()
    return {"id": gu.id}


class DecideIn(BaseModel):
    approve: bool
    remarks: str = ""


@router.post("/guarantors/{gid}/approve")
def approve_guarantor(gid: int, body: DecideIn, user=Depends(require("operation", "edit")), sid: int = Depends(sandbox_id),
                      db: Session = Depends(get_db)):
    gu = _get(db, m.Guarantor, gid, sid, "Guarantor")
    if gu.status != "pending":
        raise HTTPException(409, f"Guarantor is already {gu.status}")
    if not body.approve and not body.remarks.strip():
        raise HTTPException(422, "Give remarks when rejecting")
    gu.status, gu.remarks, gu.approved_by = ("approved" if body.approve else "rejected"), body.remarks, user.full_name
    db.commit()
    return {"status": gu.status}


@router.post("/guarantors/{gid}/secondary")
def secondary_approval(gid: int, body: DecideIn, user=Depends(require("operation", "edit")), sid: int = Depends(sandbox_id),
                       db: Session = Depends(get_db)):
    gu = _get(db, m.Guarantor, gid, sid, "Guarantor")
    if gu.status != "approved":
        raise HTTPException(409, "Secondary approval needs a guarantor that passed the first approval")
    if not body.approve and not body.remarks.strip():
        raise HTTPException(422, "Give remarks when rejecting")
    gu.status = "secondary_approved" if body.approve else "secondary_rejected"
    gu.remarks = body.remarks or gu.remarks
    gu.approved_by = f"{gu.approved_by}; {user.full_name}"
    db.commit()
    return {"status": gu.status}


# ------------------------------------------------------------------ payment vouchers
def pv_out(v: m.PaymentVoucher, ens, groups) -> dict:
    e = ens.get(v.enrollment_id) if v.enrollment_id else None
    return {"id": v.id, "voucher_no": v.voucher_no, "kind": v.kind, "enrollment_id": v.enrollment_id,
            "group": groups[e.group_id].code if e else "", "ticket_no": e.ticket_no if e else None, "payee": v.payee,
            "purpose": v.purpose, "gross_amount": v.gross_amount, "deductions": v.deductions, "net_amount": v.net_amount,
            "mode": v.mode, "status": v.status, "reference": v.reference, "created_at": v.created_at, "paid_at": v.paid_at}


@router.get("/payment-vouchers")
def payment_vouchers(kind: str = "SB", status: str = "", _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    _, ens, groups, _ = _ctx(db, sid)
    q = select(m.PaymentVoucher).where(m.PaymentVoucher.sandbox_id == sid, m.PaymentVoucher.kind == kind.upper())
    if status == "open":
        q = q.where(m.PaymentVoucher.status.in_(["pending", "approved"]))
    elif status:
        q = q.where(m.PaymentVoucher.status == status)
    return [pv_out(v, ens, groups) for v in db.scalars(q.order_by(m.PaymentVoucher.id.desc()))]


class PvIn(BaseModel):
    kind: str  # REPAYMENT | OTHER
    payee: str
    purpose: str
    gross_amount: float = Field(gt=0)
    deductions: float = 0
    enrollment_id: int | None = None
    mode: str = "neft_rtgs"


@router.post("/payment-vouchers")
def create_pv(body: PvIn, _u=CREATE, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    kind = body.kind.upper()
    if kind not in ("REPAYMENT", "OTHER"):
        raise HTTPException(422, "SB vouchers are raised from Generate payable")
    if kind == "REPAYMENT" and not body.enrollment_id:
        raise HTTPException(422, "Repayment needs the member's ticket")
    if body.deductions < 0 or body.deductions >= body.gross_amount:
        raise HTTPException(422, "Deductions must be less than the gross amount")
    prefix = "PV-RP-" if kind == "REPAYMENT" else "PV-OT-"
    v = m.PaymentVoucher(sandbox_id=sid, voucher_no=ops.next_no(db, sid, m.PaymentVoucher, "voucher_no", prefix, 5), kind=kind,
                         enrollment_id=body.enrollment_id, payee=body.payee, purpose=body.purpose, gross_amount=body.gross_amount,
                         deductions=body.deductions, net_amount=round(body.gross_amount - body.deductions, 2), mode=body.mode,
                         status="pending")
    db.add(v)
    db.commit()
    return {"id": v.id, "voucher_no": v.voucher_no}


@router.post("/payment-vouchers/{vid}/approve")
def approve_pv(vid: int, body: DecideIn, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    v = _get(db, m.PaymentVoucher, vid, sid, "Voucher")
    if v.status != "pending":
        raise HTTPException(409, f"Voucher is {v.status}")
    v.status = "approved" if body.approve else "rejected"
    db.commit()
    return {"status": v.status}


class PayIn(BaseModel):
    mode: str = "neft_rtgs"
    reference: str
    bank_ledger: str = "SBI current account"


@router.post("/payment-vouchers/{vid}/pay")
def pay_pv(vid: int, body: PayIn, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    v = _get(db, m.PaymentVoucher, vid, sid, "Voucher")
    if v.status != "approved":
        raise HTTPException(409, "Approve the voucher before paying")
    if not body.reference.strip():
        raise HTTPException(422, "Enter the UTR / cheque reference")
    v.status, v.mode, v.reference, v.paid_at = "paid", body.mode, body.reference, datetime.now()
    debit = {"SB": "Prize money payable", "REPAYMENT": "Subscription received (chit groups)"}.get(v.kind, "Sundry creditors")
    lines = [(debit, v.gross_amount, 0), (body.bank_ledger, 0, v.net_amount)]
    if v.deductions:
        lines.append(("Subscription received (chit groups)", 0, v.deductions))  # outstanding dues adjusted
    ops.post_voucher(db, sid, "payment", date.today(), f"{v.voucher_no} {v.purpose} - {v.payee}", lines, source=f"pv:{v.voucher_no}")
    if v.kind == "SB" and v.enrollment_id:
        e = db.get(m.Enrollment, v.enrollment_id)
        if v.deductions:
            ops.apply_to_dues(db, e.id, v.deductions, date.today())
        e.status = "APS"  # ASSUMPTION: APS = amount paid subscriber (prize paid out)
    db.commit()
    return {"status": v.status}

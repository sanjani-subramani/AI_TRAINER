"""Shared business helpers for the chit operations clone (numbers, dues, receipts, auctions, accounting)."""
from __future__ import annotations

import re
from datetime import date, datetime, timedelta

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import models as m

PAYMENT_MODES = ["cash", "upi", "neft_rtgs", "cheque", "nach", "wallet", "multiple", "autopay"]
MODE_LEDGER = {"cash": "Cash in hand", "cheque": "Cheque in hand", "upi": "SBI current account", "neft_rtgs": "SBI current account",
               "nach": "SBI current account", "wallet": "SBI current account", "autopay": "SBI current account"}
SCHEME_CODE = re.compile(r"^(\d{1,2})x(\d{2,3})$")


def next_no(db: Session, sid: int, model, field: str, prefix: str, width: int = 6) -> str:
    """Next running number like RC-000123 for this sandbox (max existing + 1)."""
    col = getattr(model, field)
    vals = db.scalars(select(col).where(model.sandbox_id == sid, col.like(f"{prefix}%"))).all()
    n = 0
    for v in vals:
        tail = v[len(prefix):]
        if tail.isdigit():
            n = max(n, int(tail))
    return f"{prefix}{n + 1:0{width}d}"


def month_date(start: date, month: int, day: int) -> date:
    y, mth = start.year, start.month + month - 1
    y += (mth - 1) // 12
    mth = (mth - 1) % 12 + 1
    return date(y, mth, min(day, 28))


def post_voucher(db: Session, sid: int, kind: str, when: date, narration: str, lines: list[tuple[str, float, float]],
                 source: str = "", gst: float = 0, tds: float = 0, posted: bool = True) -> m.Voucher:
    dr = round(sum(x[1] for x in lines), 2)
    cr = round(sum(x[2] for x in lines), 2)
    if abs(dr - cr) > 0.01:
        raise HTTPException(422, f"Debit ({dr}) and credit ({cr}) must be equal")
    prefix = f"{kind[:3].upper()}-"
    v = m.Voucher(sandbox_id=sid, voucher_no=next_no(db, sid, m.Voucher, "voucher_no", prefix, 5), kind=kind,
                  voucher_date=when, narration=narration,
                  lines=[{"ledger": a, "debit": round(d, 2), "credit": round(c, 2)} for a, d, c in lines],
                  source=source, gst_amount=gst, tds_amount=tds, posted=posted)
    db.add(v)
    return v


def scheme_of(db: Session, g: m.ChitGroup) -> m.Scheme:
    return db.get(m.Scheme, g.scheme_id)


def create_dues(db: Session, sid: int, e: m.Enrollment, g: m.ChitGroup, s: m.Scheme) -> int:
    """Dues for every month from the current month to the end of the scheme (forming group: from month 1)."""
    start = max(1, g.current_month)
    existing = {d.month_no for d in db.scalars(select(m.Due).where(m.Due.enrollment_id == e.id))}
    n = 0
    for month in range(start, s.duration_months + 1):
        if month in existing:
            continue
        db.add(m.Due(sandbox_id=sid, enrollment_id=e.id, month_no=month, due_date=month_date(g.start_date, month, 5),
                     amount=s.installment, dividend=0, paid_amount=0, status="pending"))
        n += 1
    return n


def apply_to_dues(db: Session, e_id: int, amount: float, today: date) -> tuple[float, list[int]]:
    """Pay the oldest pending dues first. Returns (left over = advance, months touched)."""
    left = amount
    months = []
    dues = db.scalars(select(m.Due).where(m.Due.enrollment_id == e_id, m.Due.status != "paid").order_by(m.Due.month_no)).all()
    for d in dues:
        if left <= 0:
            break
        need = round(d.amount - d.paid_amount, 2)
        pay = min(need, left)
        d.paid_amount = round(d.paid_amount + pay, 2)
        d.status = "paid" if d.paid_amount >= d.amount - 0.01 else "partial"
        left = round(left - pay, 2)
        months.append(d.month_no)
    return left, months


def outstanding(db: Session, e_id: int, upto: date | None = None) -> float:
    q = select(func.coalesce(func.sum(m.Due.amount - m.Due.paid_amount), 0)).where(m.Due.enrollment_id == e_id, m.Due.status != "paid")
    if upto:
        q = q.where(m.Due.due_date <= upto)
    return round(float(db.scalar(q) or 0), 2)


def auction_maths(s: m.Scheme, bid: float) -> dict:
    """ASSUMPTION (docs/ASSUMPTIONS.md): commission = 5% of chit value; GST 18% on commission;
    dividend per member = (winning bid - commission) / members; prize = chit value - winning bid."""
    commission = round(s.chit_value * s.foreman_commission_pct / 100, 2)
    gst = round(commission * s.gst_pct / 100, 2)
    dividend = round(max(0.0, bid - commission) / s.members_count, 2)
    return {"commission": commission, "gst": gst, "dividend": dividend, "prize": round(s.chit_value - bid, 2)}


def days_overdue(d: date, today: date) -> int:
    return max(0, (today - d).days)


def bucket(days: int) -> str:
    return "0-30 days" if days <= 30 else "31-60 days" if days <= 60 else "61-90 days" if days <= 90 else "90+ days"


def now() -> datetime:
    return datetime.now()


def today() -> date:
    return date.today()


_ = timedelta

"""Accounts module: ledgers, vouchers (FD, deposit, withdrawal, payments, receipts, journal, contra, expense),
posting, books and financial reports. Double-entry: every voucher's debits equal its credits.
Ledger balance sign: positive = debit balance, negative = credit balance."""
from __future__ import annotations

from collections import defaultdict
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from ..db import get_db
from ..deps import require, sandbox_id
from ..services import ops

router = APIRouter(prefix="/api/accounts", tags=["accounts"])
VIEW = Depends(require("accounts"))
CREATE = Depends(require("accounts", "create"))
EDIT = Depends(require("accounts", "edit"))

KINDS = ["fd", "deposit", "withdrawal", "general_payment", "petty", "general_receipt", "journal", "contra", "expense",
         "receipt", "payment"]
CASH_BANK_GROUPS = ("Cash-in-hand", "Bank accounts")


def fy_range(fy: str | None) -> tuple[date | None, date | None]:
    """'2026-2027' -> 1 Apr 2026 .. 31 Mar 2027"""
    if not fy:
        return None, None
    try:
        y = int(fy.split("-")[0])
    except ValueError:
        return None, None
    return date(y, 4, 1), date(y + 1, 3, 31)


def _ledgers(db: Session, sid: int) -> dict[str, m.Ledger]:
    return {x.name: x for x in db.scalars(select(m.Ledger).where(m.Ledger.sandbox_id == sid).order_by(m.Ledger.id))}


def _vouchers(db: Session, sid: int, upto: date | None = None, start: date | None = None, posted_only: bool = True):
    q = select(m.Voucher).where(m.Voucher.sandbox_id == sid)
    if posted_only:
        q = q.where(m.Voucher.posted.is_(True))
    if upto:
        q = q.where(m.Voucher.voucher_date <= upto)
    if start:
        q = q.where(m.Voucher.voucher_date >= start)
    return db.scalars(q.order_by(m.Voucher.voucher_date, m.Voucher.id)).all()


def balances(db: Session, sid: int, upto: date | None = None, start: date | None = None,
             include_opening: bool = True) -> dict[str, float]:
    bal: dict[str, float] = defaultdict(float)
    for name, led in _ledgers(db, sid).items():
        bal[name] = led.opening_balance if include_opening else 0.0
    if start and include_opening:
        # movement before the period becomes part of the opening
        for v in _vouchers(db, sid, upto=date.fromordinal(start.toordinal() - 1)):
            for ln in v.lines:
                bal[ln["ledger"]] += ln["debit"] - ln["credit"]
    for v in _vouchers(db, sid, upto=upto, start=start):
        for ln in v.lines:
            bal[ln["ledger"]] += ln["debit"] - ln["credit"]
    return {k: round(v, 2) for k, v in bal.items()}


# ------------------------------------------------------------------ ledgers (Group & Ledger creation)
@router.get("/ledgers")
def ledgers(_u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    bal = balances(db, sid)
    return [{"id": x.id, "name": x.name, "nature": x.nature, "group": x.group, "opening_balance": x.opening_balance,
             "balance": bal.get(x.name, 0)} for x in _ledgers(db, sid).values()]


class LedgerIn(BaseModel):
    name: str
    nature: str
    group: str
    opening_balance: float = 0


@router.post("/ledgers")
def create_ledger(body: LedgerIn, _u=CREATE, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    if body.nature not in ("Assets", "Liabilities", "Income", "Expenses", "Equity"):
        raise HTTPException(422, "Nature must be Assets, Liabilities, Income, Expenses or Equity")
    if not body.name.strip() or not body.group.strip():
        raise HTTPException(422, "Ledger name and group are required")
    if body.name.strip() in _ledgers(db, sid):
        raise HTTPException(409, "A ledger with this name exists")
    if body.opening_balance and body.nature in ("Income", "Expenses"):
        raise HTTPException(422, "Income and expense ledgers start at zero")
    x = m.Ledger(sandbox_id=sid, name=body.name.strip(), nature=body.nature, group=body.group.strip(),
                 opening_balance=body.opening_balance)
    db.add(x)
    db.commit()
    return {"id": x.id}


# ------------------------------------------------------------------ vouchers
def v_out(v: m.Voucher) -> dict:
    return {"id": v.id, "voucher_no": v.voucher_no, "kind": v.kind, "date": v.voucher_date, "narration": v.narration,
            "lines": v.lines, "amount": round(sum(ln["debit"] for ln in v.lines), 2), "source": v.source,
            "gst_amount": v.gst_amount, "tds_amount": v.tds_amount, "posted": v.posted, "created_at": v.created_at}


@router.get("/vouchers")
def vouchers(kind: str = "", posted: bool | None = None, date_from: date | None = None, date_to: date | None = None,
             _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    q = select(m.Voucher).where(m.Voucher.sandbox_id == sid)
    if kind:
        q = q.where(m.Voucher.kind.in_(kind.split(",")))
    if posted is not None:
        q = q.where(m.Voucher.posted.is_(posted))
    if date_from:
        q = q.where(m.Voucher.voucher_date >= date_from)
    if date_to:
        q = q.where(m.Voucher.voucher_date <= date_to)
    return [v_out(v) for v in db.scalars(q.order_by(m.Voucher.voucher_date.desc(), m.Voucher.id.desc()).limit(1000))]


class VoucherIn(BaseModel):
    kind: str
    voucher_date: date
    narration: str = ""
    amount: float = Field(default=0, ge=0)
    debit_ledger: str = ""
    credit_ledger: str = ""
    gst_amount: float = 0
    tds_amount: float = 0
    lines: list[dict] = []
    post_now: bool = True


def _need_group(led: dict[str, m.Ledger], name: str, groups: tuple[str, ...], what: str) -> None:
    if name not in led:
        raise HTTPException(422, f"Unknown ledger: {name or '(empty)'}")
    if groups and led[name].group not in groups:
        raise HTTPException(422, f"{what} must be a {' / '.join(groups)} ledger")


@router.post("/vouchers")
def create_voucher(body: VoucherIn, _u=CREATE, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    if body.kind not in KINDS or body.kind in ("receipt", "payment"):
        raise HTTPException(422, "Unknown voucher type")
    if body.voucher_date > date.today():
        raise HTTPException(422, "Voucher date cannot be in the future")
    led = _ledgers(db, sid)
    if body.lines:  # journal with many lines
        lines = [(ln.get("ledger", ""), float(ln.get("debit") or 0), float(ln.get("credit") or 0)) for ln in body.lines]
        for name, d, c in lines:
            if name not in led:
                raise HTTPException(422, f"Unknown ledger: {name or '(empty)'}")
            if d and c:
                raise HTTPException(422, "A line can have a debit or a credit, not both")
        if len(lines) < 2:
            raise HTTPException(422, "A journal needs at least two lines")
    else:
        if body.amount <= 0:
            raise HTTPException(422, "Enter the amount")
        dr, cr = body.debit_ledger, body.credit_ledger
        for n in (dr, cr):
            if n not in led:
                raise HTTPException(422, f"Unknown ledger: {n or '(empty)'}")
        if dr == cr:
            raise HTTPException(422, "Debit and credit ledgers must differ")
        k = body.kind
        if k == "contra":
            _need_group(led, dr, CASH_BANK_GROUPS, "Contra debit"); _need_group(led, cr, CASH_BANK_GROUPS, "Contra credit")  # noqa: E702
        elif k == "deposit":
            _need_group(led, dr, ("Bank accounts",), "Deposit to"); _need_group(led, cr, ("Cash-in-hand",), "Deposit from")  # noqa: E702
        elif k == "withdrawal":
            _need_group(led, dr, ("Cash-in-hand",), "Withdraw to"); _need_group(led, cr, ("Bank accounts",), "Withdraw from")  # noqa: E702
        elif k == "fd":
            _need_group(led, dr, ("Investments",), "FD ledger"); _need_group(led, cr, ("Bank accounts",), "Paid from")  # noqa: E702
        elif k == "petty":
            if cr != "Petty cash":
                raise HTTPException(422, "Petty cash payments are paid from the Petty cash ledger")
            if body.amount > 5000:
                # ASSUMPTION: petty cash limit per voucher Rs 5,000
                raise HTTPException(422, "Petty cash limit is ₹5,000 per voucher - use General payment")
        elif k in ("general_payment", "expense"):
            _need_group(led, cr, CASH_BANK_GROUPS, "Paid from")
        elif k == "general_receipt":
            _need_group(led, dr, CASH_BANK_GROUPS, "Received into")
        if body.kind in ("general_payment", "expense", "petty") and led[cr].name == "Cash in hand" and body.amount > 10000:
            # ASSUMPTION: Income-tax 40A(3) - cash expense above Rs 10,000 not allowed
            raise HTTPException(422, "Cash payment above ₹10,000 to one party is not allowed - pay by bank")
        lines = [(dr, body.amount, 0.0)]
        if body.gst_amount:
            if k == "general_receipt":
                lines.append(("GST output payable", 0.0, body.gst_amount))
            else:
                lines.append(("GST input credit", body.gst_amount, 0.0))
        if k == "general_receipt":
            lines = [(dr, body.amount + body.gst_amount, 0.0), (cr, 0.0, body.amount)] + \
                    ([("GST output payable", 0.0, body.gst_amount)] if body.gst_amount else [])
        else:
            lines.append((cr, 0.0, round(body.amount + body.gst_amount - body.tds_amount, 2)))
            if body.tds_amount:
                lines.append(("TDS payable", 0.0, body.tds_amount))
    v = ops.post_voucher(db, sid, body.kind, body.voucher_date, body.narration, lines, source="manual",
                         gst=body.gst_amount, tds=body.tds_amount, posted=body.post_now)
    db.commit()
    return v_out(v)


@router.post("/vouchers/post")
def post_vouchers(ids: list[int], _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    n = 0
    for v in db.scalars(select(m.Voucher).where(m.Voucher.id.in_(ids))):
        if v.sandbox_id == sid and not v.posted:
            v.posted = True
            n += 1
    db.commit()
    return {"posted": n}


@router.delete("/vouchers/{vid}")
def delete_voucher(vid: int, _u=Depends(require("accounts", "delete")), sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    v = db.get(m.Voucher, vid)
    if not v or v.sandbox_id != sid:
        raise HTTPException(404, "Voucher not found")
    if v.posted:
        raise HTTPException(422, "A posted voucher cannot be deleted - pass a reversing journal")
    db.delete(v)
    db.commit()
    return {"ok": True}


# ------------------------------------------------------------------ ledger statement / books
@router.get("/statement")
def statement(ledger: str, date_from: date | None = None, date_to: date | None = None, fy: str | None = None,
              _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    led = _ledgers(db, sid)
    if ledger not in led:
        raise HTTPException(404, "Ledger not found")
    f, t = fy_range(fy)
    date_from, date_to = date_from or f, date_to or t
    opening = led[ledger].opening_balance
    rows = []
    for v in _vouchers(db, sid, upto=date_to):
        for ln in v.lines:
            if ln["ledger"] != ledger:
                continue
            if date_from and v.voucher_date < date_from:
                opening += ln["debit"] - ln["credit"]
                continue
            other = ", ".join(sorted({x["ledger"] for x in v.lines if x["ledger"] != ledger}))
            rows.append({"date": v.voucher_date, "voucher_no": v.voucher_no, "kind": v.kind, "particulars": other,
                         "narration": v.narration, "debit": ln["debit"], "credit": ln["credit"], "voucher_id": v.id})
    run = opening
    for r in rows:
        run += r["debit"] - r["credit"]
        r["balance"] = round(run, 2)
    return {"ledger": ledger, "group": led[ledger].group, "nature": led[ledger].nature, "opening": round(opening, 2),
            "closing": round(run, 2), "total_debit": round(sum(r["debit"] for r in rows), 2),
            "total_credit": round(sum(r["credit"] for r in rows), 2), "rows": rows}


# ------------------------------------------------------------------ reports
@router.get("/trial-balance")
def trial_balance(upto: date | None = None, fy: str | None = None, _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    _, t = fy_range(fy)
    bal = balances(db, sid, upto=upto or t)
    led = _ledgers(db, sid)
    rows = [{"ledger": k, "group": led[k].group if k in led else "", "nature": led[k].nature if k in led else "",
             "debit": round(v, 2) if v > 0 else 0, "credit": round(-v, 2) if v < 0 else 0} for k, v in bal.items() if abs(v) > 0.004]
    td, tc = round(sum(r["debit"] for r in rows), 2), round(sum(r["credit"] for r in rows), 2)
    return {"rows": rows, "total_debit": td, "total_credit": tc, "balanced": abs(td - tc) < 0.05}


def _pl(db: Session, sid: int, start: date | None, end: date | None) -> dict:
    led = _ledgers(db, sid)
    mov = balances(db, sid, upto=end, start=start, include_opening=False) if start else balances(db, sid, upto=end)
    income = [{"ledger": k, "group": led[k].group, "amount": round(-v, 2)} for k, v in mov.items()
              if k in led and led[k].nature == "Income" and abs(v) > 0.004]
    expenses = [{"ledger": k, "group": led[k].group, "amount": round(v, 2)} for k, v in mov.items()
                if k in led and led[k].nature == "Expenses" and abs(v) > 0.004]
    ti, te = round(sum(x["amount"] for x in income), 2), round(sum(x["amount"] for x in expenses), 2)
    return {"income": income, "expenses": expenses, "total_income": ti, "total_expenses": te, "net_profit": round(ti - te, 2)}


@router.get("/p-l")
def profit_loss(date_from: date | None = None, date_to: date | None = None, fy: str | None = None, _u=VIEW,
                sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    f, t = fy_range(fy)
    return _pl(db, sid, date_from or f, date_to or t)


@router.get("/balance-sheet")
def balance_sheet(upto: date | None = None, fy: str | None = None, _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    _, t = fy_range(fy)
    end = upto or t
    bal = balances(db, sid, upto=end)
    led = _ledgers(db, sid)
    pl = _pl(db, sid, None, end)
    groups: dict[str, dict[str, float]] = {"Assets": defaultdict(float), "Liabilities": defaultdict(float), "Equity": defaultdict(float)}
    for k, v in bal.items():
        if k not in led or led[k].nature not in groups:
            continue
        nat = led[k].nature
        groups[nat][led[k].group] += v if nat == "Assets" else -v
    assets = [{"group": g, "amount": round(v, 2)} for g, v in groups["Assets"].items() if abs(v) > 0.004]
    liab = [{"group": g, "amount": round(v, 2)} for g, v in {**groups["Equity"], **groups["Liabilities"]}.items() if abs(v) > 0.004]
    liab.append({"group": "Profit & loss account", "amount": pl["net_profit"]})
    ta, tl = round(sum(x["amount"] for x in assets), 2), round(sum(x["amount"] for x in liab), 2)
    return {"assets": assets, "liabilities": liab, "total_assets": ta, "total_liabilities": tl, "balanced": abs(ta - tl) < 0.05}


@router.get("/day-book")
def day_book(on: date | None = None, _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    d = on or date.today()
    return [v_out(v) for v in db.scalars(select(m.Voucher).where(m.Voucher.sandbox_id == sid, m.Voucher.voucher_date == d)
                                         .order_by(m.Voucher.id))]


@router.get("/cash-book")
def cash_book(date_from: date | None = None, date_to: date | None = None, _u=VIEW, sid: int = Depends(sandbox_id),
              db: Session = Depends(get_db)):
    s = statement("Cash in hand", date_from, date_to, None, None, sid, db)
    return {**s, "receipts": [r for r in s["rows"] if r["debit"]], "payments": [r for r in s["rows"] if r["credit"]]}


@router.get("/sales-register")
def sales_register(_u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    """Foreman commission earned per auction (the company's 'sales') with GST."""
    groups = {g.id: g for g in db.scalars(select(m.ChitGroup).where(m.ChitGroup.sandbox_id == sid))}
    rows = []
    for a in db.scalars(select(m.Auction).where(m.Auction.sandbox_id == sid, m.Auction.status == "completed",
                                                m.Auction.foreman_commission > 0).order_by(m.Auction.auction_date.desc())):
        rows.append({"date": a.auction_date, "group": groups[a.group_id].code, "month_no": a.month_no,
                     "commission": a.foreman_commission, "gst": a.gst_on_commission,
                     "total": round(a.foreman_commission + a.gst_on_commission, 2)})
    return {"rows": rows, "total_commission": round(sum(r["commission"] for r in rows), 2),
            "total_gst": round(sum(r["gst"] for r in rows), 2)}


@router.get("/gst-report")
def gst_report(fy: str | None = None, _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    f, t = fy_range(fy)
    months: dict[str, dict] = {}
    for v in _vouchers(db, sid, upto=t, start=f):
        key = v.voucher_date.strftime("%Y-%m")
        row = months.setdefault(key, {"month": key, "output_gst": 0.0, "input_gst": 0.0, "tds": 0.0})
        for ln in v.lines:
            if ln["ledger"] == "GST output payable":
                row["output_gst"] += ln["credit"] - ln["debit"]
            elif ln["ledger"] == "GST input credit":
                row["input_gst"] += ln["debit"] - ln["credit"]
            elif ln["ledger"] == "TDS payable":
                row["tds"] += ln["credit"] - ln["debit"]
    rows = sorted(months.values(), key=lambda r: r["month"], reverse=True)
    for r in rows:
        for k in ("output_gst", "input_gst", "tds"):
            r[k] = round(r[k], 2)
        r["net_payable"] = round(r["output_gst"] - r["input_gst"], 2)
    return rows


@router.get("/bank-reconciliation")
def bank_recon(ledger: str = "SBI current account", _u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    rec = db.scalar(select(m.Record).where(m.Record.sandbox_id == sid, m.Record.entity == "bank_recon"))
    cleared = set((rec.data or {}).get("cleared", [])) if rec else set()
    s = statement(ledger, None, None, None, None, sid, db)
    rows = [{**r, "cleared": r["voucher_id"] in cleared or r["date"] < date.fromordinal(date.today().toordinal() - 30)} for r in s["rows"]]
    uncleared = [r for r in rows if not r["cleared"]]
    book = s["closing"]
    not_debited = round(sum(r["credit"] for r in uncleared), 2)  # cheques issued, not yet presented
    not_credited = round(sum(r["debit"] for r in uncleared), 2)  # deposits not yet credited by bank
    return {"ledger": ledger, "book_balance": book, "uncleared": uncleared, "rows": rows[-200:],
            "not_credited": not_credited, "not_debited": not_debited, "bank_balance": round(book - not_credited + not_debited, 2)}


class ClearIn(BaseModel):
    voucher_ids: list[int]


@router.post("/bank-reconciliation/clear")
def bank_clear(body: ClearIn, _u=EDIT, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    rec = db.scalar(select(m.Record).where(m.Record.sandbox_id == sid, m.Record.entity == "bank_recon"))
    if not rec:
        rec = m.Record(sandbox_id=sid, entity="bank_recon", data={"cleared": []})
        db.add(rec)
    rec.data = {"cleared": sorted(set(rec.data.get("cleared", [])) | set(body.voucher_ids))}
    db.commit()
    return {"cleared": len(rec.data["cleared"])}


@router.get("/summary")
def summary(_u=VIEW, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    bal = balances(db, sid)
    led = _ledgers(db, sid)
    return {"cash": bal.get("Cash in hand", 0), "petty": bal.get("Petty cash", 0), "cheque": bal.get("Cheque in hand", 0),
            "bank": round(sum(v for k, v in bal.items() if k in led and led[k].group == "Bank accounts"), 2),
            "unposted": len([v for v in db.scalars(select(m.Voucher.id).where(m.Voucher.sandbox_id == sid, m.Voucher.posted.is_(False)))])}

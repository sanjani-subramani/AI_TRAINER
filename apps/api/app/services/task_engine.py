"""Task engine: checks a trainee's practice task against the data in their sandbox.

The trainee is graded on the RESULT in the database (e.g. "lead L-102 has stage In progress, tag Hot and a
follow-up date"), not on which buttons they clicked. Task definitions live in content/tasks/*.yaml.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any

from sqlalchemy import Select, select
from sqlalchemy.orm import Session

from .. import models as m

ENTITIES: dict[str, type] = {
    "lead": m.Lead, "lead_activity": m.LeadActivity, "campaign": m.Campaign, "employee": m.Employee,
    "member": m.Member, "scheme": m.Scheme, "group": m.ChitGroup, "enrollment": m.Enrollment, "due": m.Due,
    "receipt": m.Receipt, "auction": m.Auction, "bid": m.Bid, "guarantor": m.Guarantor,
    "minute_form": m.MinuteForm, "payment_voucher": m.PaymentVoucher, "voucher": m.Voucher, "ledger": m.Ledger,
    "record": m.Record, "branch": m.Branch,
}
# foreign-key column used to follow "x__field" links from a model
LINKS = {"lead": "lead_id", "campaign": "campaign_id", "member": "member_id", "group": "group_id",
         "scheme": "scheme_id", "enrollment": "enrollment_id", "auction": "auction_id"}


class Ctx:
    def __init__(self, db: Session, sid: int, started_at: datetime | None):
        self.db, self.sid, self.started_at = db, sid, started_at
        me = db.scalar(select(m.Employee).where(m.Employee.sandbox_id == sid, m.Employee.is_self.is_(True)))
        self.me_id = me.id if me else None

    def value(self, v: Any) -> Any:
        if v == "@me":
            return self.me_id
        if v == "@today":
            return date.today()
        return v


def _link_filter(ctx: Ctx, model: type, path: list[str], value: Any):
    """Turns ["lead", "campaign", "name"] into model.lead_id IN (select id from leads where campaign_id IN (...))."""
    head, rest = path[0], path[1:]
    target = ENTITIES[head]
    fk = getattr(model, LINKS[head])
    sub = select(target.id).where(target.sandbox_id == ctx.sid)
    if len(rest) == 1:
        sub = sub.where(getattr(target, rest[0]) == ctx.value(value))
    else:
        sub = sub.where(_link_filter(ctx, target, rest, value))
    return fk.in_(sub)


def _apply_where(ctx: Ctx, stmt: Select, model: type, where: dict) -> Select:
    stmt = stmt.where(model.sandbox_id == ctx.sid)
    for key, val in (where or {}).items():
        if "__" in key:
            stmt = stmt.where(_link_filter(ctx, model, key.split("__"), val))
        elif key.startswith("data."):
            continue  # JSON fields are checked in python (see _match)
        else:
            stmt = stmt.where(getattr(model, key) == ctx.value(val))
    return stmt


def _get(ctx: Ctx, row: Any, key: str) -> Any:
    if key.startswith("data."):
        return (row.data or {}).get(key[5:])
    if "__" in key:  # follow links for expectations, e.g. campaign__name
        parts = key.split("__")
        obj = row
        for p in parts[:-1]:
            fk_val = getattr(obj, LINKS[p])
            obj = ctx.db.get(ENTITIES[p], fk_val) if fk_val else None
            if obj is None:
                return None
        return getattr(obj, parts[-1])
    return getattr(row, key)


def _match(ctx: Ctx, actual: Any, expected: Any) -> tuple[bool, str]:
    if isinstance(expected, dict):
        if "between_days" in expected:
            lo, hi = expected["between_days"]
            if actual is None:
                return False, "is empty"
            d = actual.date() if isinstance(actual, datetime) else actual
            ok = date.today() + timedelta(days=lo) <= d <= date.today() + timedelta(days=hi)
            return ok, f"is {d.strftime('%d-%m-%Y')}"
        if "contains" in expected:
            ok = actual is not None and str(expected["contains"]).lower() in str(actual).lower()
            return ok, f"is '{str(actual)[:60]}'"
        if "not_null" in expected:
            return actual not in (None, ""), "is empty" if actual in (None, "") else "is set"
        if "gte" in expected:
            return actual is not None and actual >= expected["gte"], f"is {actual}"
        if "lte" in expected:
            return actual is not None and actual <= expected["lte"], f"is {actual}"
        if "in" in expected:
            return actual in expected["in"], f"is {actual}"
        if "approx" in expected:
            ok = actual is not None and abs(float(actual) - float(expected["approx"])) <= float(expected.get("tol", 1))
            return ok, f"is {actual}"
    exp = ctx.value(expected)
    if isinstance(actual, date) and isinstance(exp, str):
        return actual.isoformat() == exp, f"is {actual}"
    if isinstance(actual, (int, float)) and isinstance(exp, (int, float)) and not isinstance(actual, bool):
        return abs(actual - exp) < 0.01, f"is {actual}"
    return actual == exp, f"is '{actual}'"


def _label(key: str) -> str:
    return key.replace("__", " ").replace("_", " ").replace("data.", "")


def run_check(ctx: Ctx, chk: dict) -> dict:
    model = ENTITIES[chk["entity"]]
    stmt = _apply_where(ctx, select(model), model, chk.get("where", {}))
    if chk.get("since_start") and ctx.started_at is not None and hasattr(model, "created_at"):
        stmt = stmt.where(model.created_at >= ctx.started_at)
    rows = ctx.db.scalars(stmt).all()
    # JSON "data.x" filters in where
    json_where = {k: v for k, v in (chk.get("where") or {}).items() if k.startswith("data.")}
    rows = [r for r in rows if all(_match(ctx, _get(ctx, r, k), v)[0] for k, v in json_where.items())]
    expect = chk.get("expect", {}) or {}
    label = chk.get("message", chk["entity"])

    if chk["type"] == "record":
        if not rows:
            return {"ok": False, "message": label, "detail": "Record not found."}
        row = rows[0]
        problems = []
        for k, v in expect.items():
            ok, got = _match(ctx, _get(ctx, row, k), v)
            if not ok:
                problems.append(f"{_label(k)} {got}")
        return {"ok": not problems, "message": label,
                "detail": "Looks right." if not problems else "Not yet: " + "; ".join(problems)}

    # exists / count
    good = [r for r in rows if all(_match(ctx, _get(ctx, r, k), v)[0] for k, v in expect.items())]
    need = int(chk.get("min_count", 1))
    ok = len(good) >= need
    detail = f"Found {len(good)} of {need}." if need > 1 else ("Found it." if ok else "Not found yet.")
    return {"ok": ok, "message": label, "detail": detail}


def check_task(db: Session, sid: int, task: dict, started_at: datetime | None) -> dict:
    ctx = Ctx(db, sid, started_at)
    results = []
    for chk in task.get("checks", []):
        try:
            results.append(run_check(ctx, chk))
        except Exception as exc:  # noqa: BLE001 - a broken task definition must not crash the app
            results.append({"ok": False, "message": chk.get("message", "check"), "detail": f"Task definition error: {exc}"})
    return {"passed": bool(results) and all(r["ok"] for r in results), "results": results}


def resolve_route(db: Session, sid: int, route: str | None) -> str | None:
    """'/crm/lead/@lead:L-103' -> '/crm/lead/17'; '@member:M-1001' and '@group:CODE' work the same way."""
    if not route or "@" not in route:
        return route
    out = []
    for part in route.split("/"):
        if part.startswith("@") and ":" in part:
            kind, code = part[1:].split(":", 1)
            model = ENTITIES[kind]
            row = db.scalar(select(model).where(model.sandbox_id == sid, model.code == code))
            out.append(str(row.id) if row else "0")
        else:
            out.append(part)
    return "/".join(out)

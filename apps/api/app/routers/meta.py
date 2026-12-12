"""Home dashboard, notifications, branches, employees and org hierarchy."""
from __future__ import annotations

from collections import Counter, defaultdict
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import models as m
from ..db import get_db
from ..deps import current_user, require, sandbox_id

router = APIRouter(prefix="/api", tags=["meta"])


@router.get("/home")
def home(sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    today = date.today()
    emps = db.scalars(select(m.Employee).where(m.Employee.sandbox_id == sid)).all()
    celebrations = []
    for e in emps:
        if e.joined_on and e.joined_on.month == today.month and e.joined_on.year < today.year:
            celebrations.append({"name": e.name, "kind": "Work anniversary",
                                 "detail": f"{today.year - e.joined_on.year} years at KCPL", "branch": e.branch_code})
        elif e.is_self:
            celebrations.append({"name": e.name, "kind": "Welcome aboard", "detail": "New joinee - training in progress",
                                 "branch": e.branch_code})
    month_start = datetime.combine(today.replace(day=1), datetime.min.time())
    conv = db.scalars(select(m.LeadActivity).where(m.LeadActivity.sandbox_id == sid, m.LeadActivity.kind == "disposition",
                                                   m.LeadActivity.created_at >= month_start - timedelta(days=40))).all()
    by_emp = Counter(a.employee_id for a in conv if a.data.get("stage") == "converted" and a.employee_id)
    rec = db.execute(select(m.Receipt.collected_by, func.sum(m.Receipt.amount)).where(
        m.Receipt.sandbox_id == sid, m.Receipt.receipt_date >= today - timedelta(days=30)).group_by(m.Receipt.collected_by)).all()
    emp_by_id = {e.id: e for e in emps}
    achievers = [{"name": emp_by_id[k].name, "metric": f"{v} conversions", "designation": emp_by_id[k].designation}
                 for k, v in by_emp.most_common(3) if k in emp_by_id]
    achievers += [{"name": emp_by_id[k].name, "metric": f"₹{v:,.0f} collected", "designation": emp_by_id[k].designation}
                  for k, v in sorted(rec, key=lambda x: -(x[1] or 0))[:3] if k in emp_by_id]
    enrol = db.execute(select(m.Scheme.code, func.count(m.Enrollment.id)).join(m.ChitGroup, m.ChitGroup.scheme_id == m.Scheme.id)
                       .join(m.Enrollment, m.Enrollment.group_id == m.ChitGroup.id)
                       .where(m.Scheme.sandbox_id == sid, m.Enrollment.member_id.is_not(None))
                       .group_by(m.Scheme.code)).all()
    trending = [{"title": f"Scheme {c}", "detail": f"{n} members enrolled"} for c, n in sorted(enrol, key=lambda x: -x[1])[:4]]
    leads_week = db.scalar(select(func.count()).select_from(m.Lead).where(
        m.Lead.sandbox_id == sid, m.Lead.created_at >= datetime.now() - timedelta(days=7)))
    trending.append({"title": "New leads this week", "detail": f"{leads_week} leads from all campaigns"})
    stats = {
        "members": db.scalar(select(func.count()).select_from(m.Member).where(m.Member.sandbox_id == sid)),
        "groups": db.scalar(select(func.count()).select_from(m.ChitGroup).where(m.ChitGroup.sandbox_id == sid)),
        "collection_today": db.scalar(select(func.coalesce(func.sum(m.Receipt.amount), 0)).where(
            m.Receipt.sandbox_id == sid, m.Receipt.receipt_date == today, m.Receipt.status == "active")),
        "active_leads": db.scalar(select(func.count()).select_from(m.Lead).where(m.Lead.sandbox_id == sid, m.Lead.status == "active")),
    }
    return {"celebrations": celebrations[:6], "achievers": achievers, "trending": trending, "stats": stats}


@router.get("/notifications")
def notifications(sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    me = db.scalar(select(m.Employee).where(m.Employee.sandbox_id == sid, m.Employee.is_self.is_(True)))
    today = date.today()
    items = []
    due = db.scalar(select(func.count()).select_from(m.Lead).where(
        m.Lead.sandbox_id == sid, m.Lead.allocated_to == me.id, m.Lead.status == "active",
        m.Lead.next_followup_date <= today))
    if due:
        items.append({"text": f"{due} lead follow-ups are due today", "path": "/crm/list/active?followup=1", "kind": "CRM"})
    fresh = db.scalar(select(func.count()).select_from(m.Lead).where(
        m.Lead.sandbox_id == sid, m.Lead.allocated_to == me.id, m.Lead.status == "active", m.Lead.stage.is_(None),
        m.Lead.failed_attempts == 0))
    if fresh:
        items.append({"text": f"{fresh} new leads allocated to you", "path": "/crm/list/active?mine=1", "kind": "CRM"})
    unsettled = db.scalar(select(func.count()).select_from(m.Receipt).where(
        m.Receipt.sandbox_id == sid, m.Receipt.settled.is_(False), m.Receipt.status == "active"))
    if unsettled:
        items.append({"text": f"{unsettled} receipts are not settled", "path": "/collection/dailyunsettle", "kind": "Collection"})
    pend = db.scalar(select(func.count()).select_from(m.Guarantor).where(m.Guarantor.sandbox_id == sid, m.Guarantor.status == "pending"))
    if pend:
        items.append({"text": f"{pend} guarantors waiting for approval", "path": "/document-admin-list?pageFrom=navPage", "kind": "Documents"})
    auc = db.scalar(select(func.count()).select_from(m.Auction).where(m.Auction.sandbox_id == sid, m.Auction.status == "scheduled",
                                                                       m.Auction.auction_date <= today + timedelta(days=7)))
    if auc:
        items.append({"text": f"{auc} auctions in the next 7 days", "path": "/auction/auctioninformation/2", "kind": "Auction"})
    return {"items": items}


# ------------------------------------------------------------------ branches / employees / hierarchy
def branch_dict(b: m.Branch) -> dict:
    return {"id": b.id, "code": b.code, "name": b.name, "nation": b.nation, "state": b.state, "zone": b.zone,
            "subzone": b.subzone, "routes": b.routes, "address": b.address, "phone": b.phone, "active": b.active}


@router.get("/branches")
def branches(sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    return [branch_dict(b) for b in db.scalars(select(m.Branch).where(m.Branch.sandbox_id == sid).order_by(m.Branch.id))]


class BranchIn(BaseModel):
    code: str
    name: str
    zone: str
    subzone: str
    state: str = "Karnataka"
    address: str = ""
    phone: str = ""
    routes: list[str] = []


@router.post("/branches")
def create_branch(body: BranchIn, sid: int = Depends(sandbox_id), db: Session = Depends(get_db),
                  _u=Depends(require("settings", "create"))):
    code = body.code.strip().upper()
    if not code or len(code) > 6:
        raise HTTPException(422, "Branch code must be 1-6 letters")
    if db.scalar(select(m.Branch).where(m.Branch.sandbox_id == sid, m.Branch.code == code)):
        raise HTTPException(409, f"Branch {code} already exists")
    b = m.Branch(sandbox_id=sid, **{**body.model_dump(), "code": code, "routes": body.routes or [f"{code}-R1"]})
    db.add(b)
    db.commit()
    return branch_dict(b)


@router.get("/org-hierarchy")
def org(sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    tree: dict = defaultdict(lambda: defaultdict(lambda: defaultdict(lambda: defaultdict(list))))
    for b in db.scalars(select(m.Branch).where(m.Branch.sandbox_id == sid)):
        tree[b.nation][b.state][b.zone][b.subzone].append({"code": b.code, "name": b.name, "routes": b.routes})
    return tree


def emp_dict(e: m.Employee) -> dict:
    return {"id": e.id, "code": e.code, "name": e.name, "phone": e.phone, "email": e.email, "designation": e.designation,
            "department": e.department, "branch_code": e.branch_code, "zone": e.zone, "subzone": e.subzone,
            "route": e.route, "joined_on": e.joined_on, "is_self": e.is_self, "active": e.active}


@router.get("/employees")
def employees(sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    return [emp_dict(e) for e in db.scalars(select(m.Employee).where(m.Employee.sandbox_id == sid).order_by(m.Employee.id))]


class EmployeeIn(BaseModel):
    name: str
    phone: str
    email: str = ""
    designation: str
    department: str
    branch_code: str
    route: str = ""
    joined_on: date | None = None


@router.post("/employees")
def create_employee(body: EmployeeIn, sid: int = Depends(sandbox_id), db: Session = Depends(get_db),
                    _u=Depends(require("hr", "create"))):
    if not body.phone.isdigit() or len(body.phone) != 10:
        raise HTTPException(422, "Phone must be 10 digits")
    br = db.scalar(select(m.Branch).where(m.Branch.sandbox_id == sid, m.Branch.code == body.branch_code))
    if not br:
        raise HTTPException(404, "Branch not found")
    n = db.scalar(select(func.count()).select_from(m.Employee).where(m.Employee.sandbox_id == sid)) + 1
    e = m.Employee(sandbox_id=sid, code=f"EMP-{n:03d}", zone=br.zone, subzone=br.subzone, state=br.state,
                   **{**body.model_dump(), "joined_on": body.joined_on or date.today()})
    db.add(e)
    db.commit()
    return emp_dict(e)


@router.patch("/employees/{eid}")
def patch_employee(eid: int, body: dict, sid: int = Depends(sandbox_id), db: Session = Depends(get_db),
                   _u=Depends(require("hr", "edit"))):
    e = db.get(m.Employee, eid)
    if not e or e.sandbox_id != sid:
        raise HTTPException(404, "Employee not found")
    for k in ("name", "phone", "email", "designation", "department", "branch_code", "route", "active"):
        if k in body:
            setattr(e, k, body[k])
    db.commit()
    return emp_dict(e)


@router.get("/whoami-employee")
def whoami(sid: int = Depends(sandbox_id), db: Session = Depends(get_db), _u=Depends(current_user)):
    e = db.scalar(select(m.Employee).where(m.Employee.sandbox_id == sid, m.Employee.is_self.is_(True)))
    return emp_dict(e)

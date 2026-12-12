"""DSR / telecalling CRM (routes under #/crm/... in the web app)."""
from __future__ import annotations

import csv
import io
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from .. import models as m
from ..db import get_db
from ..deps import current_user, require, sandbox_id
from ..services import lead_rules as rules
from ..services.storage import resolve, save_upload

router = APIRouter(prefix="/api/crm", tags=["crm"])
STATUSES = ["unallocated", "active", "converted", "void", "inactive"]


def me_emp(db: Session, sid: int) -> m.Employee | None:
    return db.scalar(select(m.Employee).where(m.Employee.sandbox_id == sid, m.Employee.is_self.is_(True)))


def get_lead(db: Session, sid: int, lead_id: int) -> m.Lead:
    lead = db.get(m.Lead, lead_id)
    if not lead or lead.sandbox_id != sid:
        raise HTTPException(404, "Lead not found")
    return lead


def lead_dict(lead: m.Lead, camps: dict[int, m.Campaign], emps: dict[int, m.Employee]) -> dict:
    c = camps.get(lead.campaign_id)
    e = emps.get(lead.allocated_to) if lead.allocated_to else None
    return {
        "id": lead.id, "code": lead.code, "name": lead.name, "phone": lead.phone, "alt_phone": lead.alt_phone,
        "email": lead.email, "address": lead.address, "city": lead.city, "product": lead.product,
        "initiator": lead.initiator, "wing": lead.wing, "branch_code": lead.branch_code,
        "campaign_id": lead.campaign_id, "campaign": c.name if c else "", "channel": c.category if c else "",
        "allocated_to": lead.allocated_to, "allocated_name": e.name if e else "",
        "assigned_date": lead.assigned_date, "status": lead.status, "stage": lead.stage, "tag": lead.tag,
        "next_followup_date": lead.next_followup_date, "remarks": lead.remarks,
        "failed_attempts": lead.failed_attempts, "calls_remaining": max(0, rules.MAX_FAILED_ATTEMPTS - lead.failed_attempts),
        "converted_scheme": lead.converted_scheme, "last_activity_at": lead.last_activity_at,
        "created_at": lead.created_at,
    }


def lookups(db: Session, sid: int) -> tuple[dict[int, m.Campaign], dict[int, m.Employee]]:
    camps = {c.id: c for c in db.scalars(select(m.Campaign).where(m.Campaign.sandbox_id == sid))}
    emps = {e.id: e for e in db.scalars(select(m.Employee).where(m.Employee.sandbox_id == sid))}
    return camps, emps


# ------------------------------------------------------------------ meta
@router.get("/meta")
def meta(sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    schemes = db.scalars(select(m.Scheme.code).where(m.Scheme.sandbox_id == sid)).all()
    me = me_emp(db, sid)
    return {
        "not_connected_reasons": rules.NOT_CONNECTED_REASONS, "in_progress_tags": rules.IN_PROGRESS_TAGS,
        "lost_tags": rules.LOST_TAGS, "max_failed_attempts": rules.MAX_FAILED_ATTEMPTS,
        "max_allocation": rules.MAX_ALLOCATION, "inactive_after_days": rules.INACTIVE_AFTER_DAYS,
        "schemes": schemes, "me": {"id": me.id, "name": me.name} if me else None,
        "channels": ["Facebook", "DSR", "WhatsApp", "Instagram", "Online", "Snapchat"],
    }


# ------------------------------------------------------------------ dashboards
@router.get("/dashboard")
def dashboard(days: int = 7, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    rules.run_inactive_sweep(db, sid)
    db.commit()
    leads = db.scalars(select(m.Lead).where(m.Lead.sandbox_id == sid)).all()
    camps, _ = lookups(db, sid)
    now = datetime.now()
    start, prev_start = now - timedelta(days=days), now - timedelta(days=2 * days)

    def pct(status: str | None) -> dict:
        pool = [x for x in leads if status is None or x.status == status]
        cur = sum(1 for x in pool if x.created_at >= start)
        prev = sum(1 for x in pool if prev_start <= x.created_at < start)
        change = 0.0 if prev == 0 else round((cur - prev) * 100 / prev, 1)
        return {"count": len(pool), "change_pct": change}

    counts = {"all": pct(None), **{s: pct(s) for s in STATUSES}}
    # 7-day line: leads created per day per channel
    day_list = [(now - timedelta(days=i)).date() for i in range(days - 1, -1, -1)]
    series = []
    for d in day_list:
        row: dict = {"date": d.strftime("%d-%m")}
        for c in camps.values():
            row[c.category] = sum(1 for x in leads if x.campaign_id == c.id and x.created_at.date() == d)
        row["total"] = sum(1 for x in leads if x.created_at.date() == d)
        series.append(row)
    by_channel = Counter(camps[x.campaign_id].category for x in leads if x.campaign_id in camps)
    unalloc = Counter(x.campaign_id for x in leads if x.status == "unallocated")
    unallocated_campaigns = [
        {"id": c.id, "name": c.name, "channel": c.category, "priority": c.priority, "logo_color": c.logo_color,
         "unallocated": unalloc.get(c.id, 0), "created_date": c.created_date}
        for c in camps.values() if unalloc.get(c.id, 0) > 0
    ]
    return {"counts": counts, "series": series, "channels": [c.category for c in camps.values()],
            "by_channel": [{"name": k, "value": v} for k, v in by_channel.items()],
            "unallocated_campaigns": unallocated_campaigns}


@router.get("/my-dashboard")
def my_dashboard(sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    me = me_emp(db, sid)
    leads = db.scalars(select(m.Lead).where(m.Lead.sandbox_id == sid, m.Lead.allocated_to == me.id)).all()
    today = date.today()
    acts = db.scalars(select(m.LeadActivity).where(
        m.LeadActivity.sandbox_id == sid, m.LeadActivity.employee_id == me.id,
        m.LeadActivity.created_at >= datetime.combine(today, datetime.min.time()))).all()
    calls = [a for a in acts if a.kind == "disposition" and a.data.get("connected") in (True, False)]
    return {
        "status": Counter(x.status for x in leads),
        "tags": Counter(x.tag for x in leads if x.status == "active" and x.tag),
        "followups_due": sum(1 for x in leads if x.status == "active" and x.next_followup_date and x.next_followup_date <= today),
        "fresh": sum(1 for x in leads if x.status == "active" and not x.stage and x.failed_attempts == 0),
        "calls_today": len(calls), "connected_today": sum(1 for a in calls if a.data.get("connected") is True),
        "talk_time_today": sum(a.duration_sec for a in acts if a.kind in ("call",)),
        "converted_today": sum(1 for a in calls if a.data.get("stage") == "converted"),
    }


# ------------------------------------------------------------------ campaigns
@router.get("/campaigns")
def campaigns(sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    camps, _ = lookups(db, sid)
    leads = db.scalars(select(m.Lead).where(m.Lead.sandbox_id == sid)).all()
    stats: dict[int, Counter] = defaultdict(Counter)
    for x in leads:
        stats[x.campaign_id][x.status] += 1
        stats[x.campaign_id]["total"] += 1
        if x.status == "active" and x.tag in ("Hot", "Warm", "Cold"):
            stats[x.campaign_id][x.tag] += 1
    return [
        {"id": c.id, "code": c.code, "name": c.name, "category": c.category, "priority": c.priority,
         "created_date": c.created_date, "logo_color": c.logo_color, "description": c.description, "active": c.active,
         **{k: stats[c.id].get(k, 0) for k in ["total", "unallocated", "active", "converted", "void", "inactive", "Hot", "Warm", "Cold"]}}
        for c in sorted(camps.values(), key=lambda c: c.id, reverse=True)
    ]


def _parse_leads_csv(raw: bytes) -> list[dict]:
    text = raw.decode("utf-8-sig", errors="replace")
    rows = list(csv.DictReader(io.StringIO(text)))
    out = []
    for r in rows:
        r = {k.strip().lower(): (v or "").strip() for k, v in r.items() if k}
        if not r.get("name") or not r.get("phone"):
            continue
        out.append(r)
    return out


@router.post("/campaigns")
def create_campaign(
    name: str = Form(...), category: str = Form(...), priority: str = Form("Medium"),
    created_date: str = Form(None), description: str = Form(""), logo_color: str = Form("#072E77"),
    leads_file: UploadFile | None = File(None),
    sid: int = Depends(sandbox_id), db: Session = Depends(get_db), _u=Depends(require("crm", "create")),
):
    if not name.strip():
        raise HTTPException(422, "Campaign name is required")
    if priority not in ("High", "Medium", "Low"):
        raise HTTPException(422, "Priority must be High, Medium or Low")
    n = db.scalar(select(func.count()).select_from(m.Campaign).where(m.Campaign.sandbox_id == sid)) + 1
    camp = m.Campaign(sandbox_id=sid, code=f"CMP-{n:03d}", name=name.strip(), category=category, priority=priority,
                      created_date=date.fromisoformat(created_date[:10]) if created_date else date.today(),
                      description=description, logo_color=logo_color)
    db.add(camp)
    db.flush()
    added = 0
    if leads_file is not None and leads_file.filename:
        rows = _parse_leads_csv(leads_file.file.read())
        last = db.scalar(select(func.count()).select_from(m.Lead).where(m.Lead.sandbox_id == sid))
        for r in rows:
            last += 1
            lead = m.Lead(sandbox_id=sid, code=f"L-{100 + last}", campaign_id=camp.id, name=r["name"],
                          phone=r["phone"], email=r.get("email", ""), city=r.get("city", ""),
                          address=r.get("address", ""), product=r.get("product", ""),
                          initiator=r.get("initiator", category), status="unallocated")
            db.add(lead)
            db.flush()
            rules.log(db, lead, "status", f"Lead uploaded in campaign {camp.name}", None)
            added += 1
    db.commit()
    return {"id": camp.id, "code": camp.code, "leads_added": added}


class CampaignPatch(BaseModel):
    name: str | None = None
    priority: str | None = None
    active: bool | None = None
    description: str | None = None


@router.patch("/campaigns/{cid}")
def patch_campaign(cid: int, body: CampaignPatch, sid: int = Depends(sandbox_id), db: Session = Depends(get_db),
                   _u=Depends(require("crm", "edit"))):
    c = db.get(m.Campaign, cid)
    if not c or c.sandbox_id != sid:
        raise HTTPException(404, "Campaign not found")
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(c, k, v)
    db.commit()
    return {"ok": True}


# ------------------------------------------------------------------ leads
@router.get("/leads")
def list_leads(
    status: str | None = None, campaign_id: int | None = None, q: str | None = None, mine: bool = False,
    allocated_to: int | None = None, tag: str | None = None, followup_due: bool = False,
    page: int = 1, size: int = Query(25, le=500), sort: str = "code",
    sid: int = Depends(sandbox_id), db: Session = Depends(get_db),
):
    stmt = select(m.Lead).where(m.Lead.sandbox_id == sid)
    if status and status != "all":
        stmt = stmt.where(m.Lead.status == status)
    if campaign_id:
        stmt = stmt.where(m.Lead.campaign_id == campaign_id)
    if mine:
        me = me_emp(db, sid)
        stmt = stmt.where(m.Lead.allocated_to == me.id)
    if allocated_to:
        stmt = stmt.where(m.Lead.allocated_to == allocated_to)
    if tag:
        stmt = stmt.where(m.Lead.tag == tag)
    if followup_due:
        stmt = stmt.where(m.Lead.next_followup_date <= date.today())
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(m.Lead.name.ilike(like), m.Lead.phone.ilike(like), m.Lead.code.ilike(like)))
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    order = {"code": m.Lead.id, "-created": m.Lead.created_at.desc(), "followup": m.Lead.next_followup_date,
             "name": m.Lead.name}.get(sort, m.Lead.id)
    rows = db.scalars(stmt.order_by(order).offset((page - 1) * size).limit(size)).all()
    camps, emps = lookups(db, sid)
    return {"total": total, "items": [lead_dict(x, camps, emps) for x in rows]}


@router.get("/leads/{lead_id}")
def lead_detail(lead_id: int, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    lead = get_lead(db, sid, lead_id)
    camps, emps = lookups(db, sid)
    acts = db.scalars(select(m.LeadActivity).where(m.LeadActivity.lead_id == lead.id)
                      .order_by(m.LeadActivity.created_at.desc(), m.LeadActivity.id.desc())).all()
    return {
        "lead": lead_dict(lead, camps, emps),
        "activities": [{"id": a.id, "kind": a.kind, "text": a.text, "file_name": a.file_name,
                        "has_file": bool(a.file_path), "duration_sec": a.duration_sec, "data": a.data,
                        "created_by": a.created_by, "created_at": a.created_at} for a in acts],
    }


@router.get("/lookup")
def lookup_phone(phone: str, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    """Home dashboard phone-number search: finds leads and members with this number."""
    like = f"%{phone.strip()}%"
    leads = db.scalars(select(m.Lead).where(m.Lead.sandbox_id == sid, m.Lead.phone.ilike(like)).limit(10)).all()
    members = db.scalars(select(m.Member).where(m.Member.sandbox_id == sid, m.Member.phone.ilike(like)).limit(10)).all()
    return {"leads": [{"id": x.id, "code": x.code, "name": x.name, "phone": x.phone, "status": x.status} for x in leads],
            "members": [{"id": x.id, "code": x.code, "name": x.name, "phone": x.phone} for x in members]}


class LeadPatch(BaseModel):
    name: str | None = None
    phone: str | None = None
    alt_phone: str | None = None
    email: str | None = None
    address: str | None = None
    city: str | None = None
    product: str | None = None
    remarks: str | None = None
    wing: str | None = None


@router.patch("/leads/{lead_id}")
def patch_lead(lead_id: int, body: LeadPatch, sid: int = Depends(sandbox_id), db: Session = Depends(get_db),
               _u=Depends(require("crm", "edit"))):
    lead = get_lead(db, sid, lead_id)
    changes = body.model_dump(exclude_none=True)
    for k, v in changes.items():
        setattr(lead, k, v)
    if changes:
        rules.log(db, lead, "status", "Details updated: " + ", ".join(changes), me_emp(db, sid))
    db.commit()
    return {"ok": True}


class CallIn(BaseModel):
    duration_sec: int
    practice_session_id: int | None = None


@router.post("/leads/{lead_id}/call")
def log_call(lead_id: int, body: CallIn, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    """Simulated call: the dialer only runs a timer. No telephony, no real phone call."""
    lead = get_lead(db, sid, lead_id)
    act = rules.log(db, lead, "call", "Outgoing call (simulated)" if not body.practice_session_id else "Practice call with AI customer",
                    me_emp(db, sid), duration_sec=max(0, body.duration_sec),
                    data={"simulated": True, "practice_session_id": body.practice_session_id})
    db.commit()
    return {"id": act.id}


@router.post("/leads/{lead_id}/dispose")
def dispose_lead(lead_id: int, body: dict, sid: int = Depends(sandbox_id), db: Session = Depends(get_db),
                 _u=Depends(require("crm", "edit"))):
    lead = get_lead(db, sid, lead_id)
    result = rules.dispose(db, lead, body, me_emp(db, sid))
    db.commit()
    return result


class CommentIn(BaseModel):
    text: str


@router.post("/leads/{lead_id}/comment")
def add_comment(lead_id: int, body: CommentIn, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    if not body.text.strip():
        raise HTTPException(422, "Comment cannot be empty")
    lead = get_lead(db, sid, lead_id)
    rules.log(db, lead, "comment", body.text.strip(), me_emp(db, sid))
    db.commit()
    return {"ok": True}


@router.post("/leads/{lead_id}/attachment")
def add_attachment(lead_id: int, file: UploadFile = File(...), note: str = Form(""), kind: str = Form("attachment"),
                   duration_sec: int = Form(0), sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    lead = get_lead(db, sid, lead_id)
    if kind not in ("attachment", "voice"):
        raise HTTPException(422, "kind must be attachment or voice")
    name, rel = save_upload(sid, "voice" if kind == "voice" else "attachments", file)
    rules.log(db, lead, kind, note or ("Voice note" if kind == "voice" else f"Attachment: {name}"), me_emp(db, sid),
              file_name=name, file_path=rel, duration_sec=duration_sec)
    db.commit()
    return {"ok": True}


class MessageIn(BaseModel):
    channel: str
    text: str


@router.post("/leads/{lead_id}/message")
def send_message(lead_id: int, body: MessageIn, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    """WhatsApp / SMS / Email are SIMULATED: logged in the activity history, never actually sent."""
    if body.channel not in ("whatsapp", "sms", "email"):
        raise HTTPException(422, "Unknown channel")
    lead = get_lead(db, sid, lead_id)
    rules.log(db, lead, body.channel, f"[Simulated {body.channel.upper()} - not sent] {body.text}", me_emp(db, sid))
    db.commit()
    return {"ok": True, "simulated": True}


@router.get("/activities/{act_id}/file")
def activity_file(act_id: int, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    act = db.get(m.LeadActivity, act_id)
    if not act or act.sandbox_id != sid or not act.file_path:
        raise HTTPException(404, "File not found")
    return FileResponse(resolve(act.file_path), filename=act.file_name or "file")


# ------------------------------------------------------------------ allocation
@router.get("/employees")
def employees(nation: str | None = None, state: str | None = None, zone: str | None = None,
              subzone: str | None = None, branch: str | None = None, route: str | None = None,
              sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    stmt = select(m.Employee).where(m.Employee.sandbox_id == sid, m.Employee.active.is_(True))
    for col, val in [(m.Employee.state, state), (m.Employee.zone, zone), (m.Employee.subzone, subzone),
                     (m.Employee.branch_code, branch), (m.Employee.route, route)]:
        if val:
            stmt = stmt.where(col == val)
    emps = db.scalars(stmt.order_by(m.Employee.id)).all()
    leads = db.scalars(select(m.Lead).where(m.Lead.sandbox_id == sid, m.Lead.allocated_to.is_not(None))).all()
    stats: dict[int, Counter] = defaultdict(Counter)
    for x in leads:
        stats[x.allocated_to][x.status] += 1
        if x.status == "active" and x.stage == "in_progress":
            stats[x.allocated_to]["in_progress"] += 1
    return [{"id": e.id, "code": e.code, "name": e.name, "designation": e.designation, "department": e.department,
             "branch_code": e.branch_code, "zone": e.zone, "subzone": e.subzone, "state": e.state, "route": e.route,
             "phone": e.phone, "is_self": e.is_self,
             **{k: stats[e.id].get(k, 0) for k in ["active", "in_progress", "converted", "void", "inactive"]}}
            for e in emps]


class AllocateIn(BaseModel):
    lead_ids: list[int] = []
    campaign_id: int | None = None
    count: int | None = None
    employee_ids: list[int]


@router.post("/allocate")
def allocate(body: AllocateIn, sid: int = Depends(sandbox_id), db: Session = Depends(get_db),
             _u=Depends(require("crm", "create"))):
    ids = list(body.lead_ids)
    if not ids and body.campaign_id:
        stmt = (select(m.Lead.id).where(m.Lead.sandbox_id == sid, m.Lead.campaign_id == body.campaign_id,
                                        m.Lead.status == "unallocated").order_by(m.Lead.id))
        if body.count:
            stmt = stmt.limit(body.count)
        ids = list(db.scalars(stmt))
    if not ids:
        raise HTTPException(422, "No un-allocated leads selected")
    n = rules.allocate(db, sid, ids, body.employee_ids, me_emp(db, sid))
    db.commit()
    return {"allocated": n}


class MoveIn(BaseModel):
    lead_ids: list[int]
    target: str  # user | unallocated | inactive
    employee_id: int | None = None


@router.post("/move")
def move(body: MoveIn, sid: int = Depends(sandbox_id), db: Session = Depends(get_db),
         _u=Depends(require("crm", "edit"))):
    leads = db.scalars(select(m.Lead).where(m.Lead.sandbox_id == sid, m.Lead.id.in_(body.lead_ids))).all()
    me = me_emp(db, sid)
    if body.target == "user":
        if not body.employee_id:
            raise HTTPException(422, "Choose the employee to move leads to")
        n = rules.allocate(db, sid, [x.id for x in leads], [body.employee_id], me)
        db.commit()
        return {"moved": n}
    if body.target not in ("unallocated", "inactive"):
        raise HTTPException(422, "Unknown move target")
    for x in leads:
        x.status = body.target
        if body.target == "unallocated":
            x.allocated_to, x.assigned_date, x.stage, x.tag, x.failed_attempts = None, None, None, None, 0
        rules.log(db, x, "status", f"Moved to {body.target.replace('unallocated', 'Un-allocated').title()}", me)
    db.commit()
    return {"moved": len(leads)}


# ------------------------------------------------------------------ reports + dialer
@router.get("/daily-sales")
def daily_sales(day: str | None = None, sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    d = date.fromisoformat(day) if day else date.today()
    start = datetime.combine(d, datetime.min.time())
    acts = db.scalars(select(m.LeadActivity).where(
        m.LeadActivity.sandbox_id == sid, m.LeadActivity.created_at >= start,
        m.LeadActivity.created_at < start + timedelta(days=1), m.LeadActivity.employee_id.is_not(None))).all()
    _, emps = lookups(db, sid)
    rows: dict[int, Counter] = defaultdict(Counter)
    for a in acts:
        r = rows[a.employee_id]
        if a.kind == "call":
            r["talk_time"] += a.duration_sec
        if a.kind == "disposition":
            con = a.data.get("connected")
            if con is True:
                r["calls"] += 1
                r["connected"] += 1
                r[a.data.get("stage") or "?"] += 1
                if a.data.get("tag") in ("Hot", "Warm", "Cold"):
                    r[a.data["tag"]] += 1
            elif con is False:
                r["calls"] += 1
                r["not_connected"] += 1
    out = []
    for eid, r in rows.items():
        e = emps.get(eid)
        out.append({"employee_id": eid, "employee": e.name if e else "?", "branch": e.branch_code if e else "",
                    **{k: r.get(k, 0) for k in ["calls", "connected", "not_connected", "in_progress", "lost",
                                                "converted", "Hot", "Warm", "Cold", "talk_time"]}})
    return {"date": d, "rows": sorted(out, key=lambda x: -x["calls"])}


@router.get("/dialer/next")
def dialer_next(current: int | None = None, direction: str = "next", sid: int = Depends(sandbox_id),
                db: Session = Depends(get_db)):
    """'Action on number' prev / next: walks through my Active leads in code order."""
    me = me_emp(db, sid)
    ids = list(db.scalars(select(m.Lead.id).where(m.Lead.sandbox_id == sid, m.Lead.allocated_to == me.id,
                                                  m.Lead.status == "active").order_by(m.Lead.id)))
    if not ids:
        return {"lead_id": None}
    if current not in ids:
        return {"lead_id": ids[0]}
    i = ids.index(current) + (1 if direction == "next" else -1)
    return {"lead_id": ids[i % len(ids)]}


@router.get("/dialer/state")
def dialer_state(sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    me = me_emp(db, sid)
    start = datetime.combine(date.today(), datetime.min.time())
    talk = db.scalar(select(func.coalesce(func.sum(m.LeadActivity.duration_sec), 0)).where(
        m.LeadActivity.sandbox_id == sid, m.LeadActivity.employee_id == me.id, m.LeadActivity.kind == "call",
        m.LeadActivity.created_at >= start))
    rec = db.scalar(select(m.Record).where(m.Record.sandbox_id == sid, m.Record.entity == "dialer_state"))
    return {"talk_time_today": talk, "on_break": bool(rec and rec.data.get("on_break")),
            "break_started": rec.data.get("since") if rec else None}


class BreakIn(BaseModel):
    on_break: bool


@router.post("/dialer/break")
def dialer_break(body: BreakIn, sid: int = Depends(sandbox_id), db: Session = Depends(get_db),
                 _user=Depends(current_user)):
    rec = db.scalar(select(m.Record).where(m.Record.sandbox_id == sid, m.Record.entity == "dialer_state"))
    if rec is None:
        rec = m.Record(sandbox_id=sid, entity="dialer_state", data={})
        db.add(rec)
    rec.data = {"on_break": body.on_break, "since": datetime.now().isoformat() if body.on_break else None}
    db.commit()
    return {"on_break": body.on_break}

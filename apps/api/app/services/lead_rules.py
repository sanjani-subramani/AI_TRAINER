"""Business rules of the DSR / telecalling lead lifecycle (Section 7 of CLAUDE.md).

Un-allocated -> Active (allocation) -> Converted / Void / Inactive.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta

from fastapi import HTTPException
from sqlalchemy import or_, select, update
from sqlalchemy.orm import Session

from .. import models as m

MAX_FAILED_ATTEMPTS = 3          # after 3 failed call attempts the lead goes to Void (from the brief)
INACTIVE_AFTER_DAYS = 90         # ASSUMPTION: "3 months without progress" = 90 days since last activity
MAX_ALLOCATION = 200             # from Figma: "select up to 200"

NOT_CONNECTED_REASONS = [
    "Phone switched off", "Out of coverage area", "Busy on another call", "Did not answer",
    "Rejected the call", "Ringing, but no response", "Wrong number / Number not in service",
    "Customer unavailable / not near phone", "Called outside working hours", "Do Not Disturb (DND) activated",
]
IN_PROGRESS_TAGS = ["Hot", "Warm", "Cold", "Other"]
LOST_TAGS = ["Call not connected", "Already purchased", "Lost to competition", "Not interested"]
STAGES = ["in_progress", "lost", "converted"]


def log(db: Session, lead: m.Lead, kind: str, text: str, who: m.Employee | None, **kw) -> m.LeadActivity:
    act = m.LeadActivity(sandbox_id=lead.sandbox_id, lead_id=lead.id, kind=kind, text=text,
                         created_by=who.name if who else "System", employee_id=who.id if who else None, **kw)
    db.add(act)
    lead.last_activity_at = datetime.now()
    return act


def dispose(db: Session, lead: m.Lead, body: dict, who: m.Employee | None) -> dict:
    """Apply one 'Dispose lead' submission. Returns a summary used by the UI toast."""
    if lead.status not in ("active",):
        raise HTTPException(400, f"Only Active leads can be disposed (this lead is {lead.status})")
    connected = body.get("connected")
    duration = int(body.get("duration_sec") or 0)
    comment = (body.get("comment") or "").strip()

    if connected == "redial":
        log(db, lead, "disposition", "Redial requested", who, data={"connected": "redial"}, duration_sec=duration)
        return {"result": "redial", "calls_remaining": MAX_FAILED_ATTEMPTS - lead.failed_attempts}

    if connected == "no":
        reason = body.get("reason")
        if reason not in NOT_CONNECTED_REASONS:
            raise HTTPException(422, "Choose why the call was not connected")
        lead.failed_attempts += 1
        remaining = max(0, MAX_FAILED_ATTEMPTS - lead.failed_attempts)
        log(db, lead, "disposition", f"Not connected - {reason}", who,
            data={"connected": False, "reason": reason, "attempt": lead.failed_attempts, "comment": comment},
            duration_sec=duration)
        if lead.failed_attempts >= MAX_FAILED_ATTEMPTS:
            lead.status = "void"
            log(db, lead, "status", f"Moved to Void after {MAX_FAILED_ATTEMPTS} failed attempts", who)
        return {"result": "not_connected", "calls_remaining": remaining, "status": lead.status}

    if connected != "yes":
        raise HTTPException(422, "Answer 'Was call connected?' first")

    stage = body.get("stage")
    if stage not in STAGES:
        raise HTTPException(422, "Choose a stage: In progress, Lost or Converted")
    # ASSUMPTION: a connected call clears the failed-attempt counter.
    lead.failed_attempts = 0
    data: dict = {"connected": True, "stage": stage, "comment": comment}
    if stage == "in_progress":
        tag = body.get("tag")
        if tag not in IN_PROGRESS_TAGS:
            raise HTTPException(422, "Choose a tag: Hot, Warm, Cold or Other")
        nfd = body.get("next_followup_date")
        if not nfd:
            raise HTTPException(422, "Next follow up date is required for In progress")  # ASSUMPTION: mandatory
        fdate = date.fromisoformat(str(nfd)[:10])
        if fdate < date.today():
            raise HTTPException(422, "Next follow up date cannot be in the past")
        lead.stage, lead.tag, lead.next_followup_date = "in_progress", tag, fdate
        data.update(tag=tag, next_followup_date=fdate.isoformat())
        text = f"Connected - In progress - {tag}, follow up {fdate.strftime('%d-%m-%Y')}"
    elif stage == "lost":
        tag = body.get("tag")
        if tag not in LOST_TAGS:
            raise HTTPException(422, "Choose why the lead was lost")
        lead.stage, lead.tag, lead.next_followup_date = "lost", tag, None
        move_to = body.get("move_campaign_id")
        data.update(tag=tag)
        if move_to:
            camp = db.get(m.Campaign, int(move_to))
            if not camp or camp.sandbox_id != lead.sandbox_id:
                raise HTTPException(404, "Campaign not found")
            # Moving to another campaign puts the lead back in the un-allocated pool of that campaign.
            lead.moved_to_campaign_id, lead.campaign_id = camp.id, camp.id
            lead.status, lead.allocated_to, lead.stage, lead.tag = "unallocated", None, None, None
            data.update(moved_to=camp.name)
            text = f"Connected - Lost ({tag}) - moved to campaign {camp.name}"
        else:
            # ASSUMPTION: a Lost lead that is not moved goes to the Void list.
            lead.status = "void"
            text = f"Connected - Lost - {tag}"
    else:  # converted
        scheme = body.get("scheme")
        if not scheme:
            raise HTTPException(422, "Select the product (scheme code) the customer bought")
        lead.stage, lead.status, lead.converted_scheme, lead.tag = "converted", "converted", scheme, None
        lead.next_followup_date = None
        data.update(scheme=scheme)
        text = f"Connected - Converted - {scheme}"
    log(db, lead, "disposition", text, who, data=data, duration_sec=duration)
    if comment:
        log(db, lead, "comment", comment, who)
    return {"result": stage, "status": lead.status}


def run_inactive_sweep(db: Session, sandbox_id: int) -> int:
    """Active leads with no activity for INACTIVE_AFTER_DAYS become Inactive."""
    cutoff = datetime.now() - timedelta(days=INACTIVE_AFTER_DAYS)
    cutoff_date = date.today() - timedelta(days=INACTIVE_AFTER_DAYS)
    stmt = (update(m.Lead)
            .where(m.Lead.sandbox_id == sandbox_id, m.Lead.status == "active",
                   or_(m.Lead.last_activity_at < cutoff,
                       (m.Lead.last_activity_at.is_(None)) & (m.Lead.assigned_date < cutoff_date)))
            .values(status="inactive"))
    res = db.execute(stmt)
    return res.rowcount or 0


def allocate(db: Session, sandbox_id: int, lead_ids: list[int], employee_ids: list[int], by: m.Employee | None) -> int:
    if not employee_ids:
        raise HTTPException(422, "Pick at least one employee")
    if len(lead_ids) > MAX_ALLOCATION:
        raise HTTPException(422, f"You can allocate up to {MAX_ALLOCATION} leads at a time")
    emps = db.scalars(select(m.Employee).where(m.Employee.sandbox_id == sandbox_id, m.Employee.id.in_(employee_ids))).all()
    if not emps:
        raise HTTPException(404, "Employees not found")
    leads = db.scalars(select(m.Lead).where(m.Lead.sandbox_id == sandbox_id, m.Lead.id.in_(lead_ids))).all()
    for i, lead in enumerate(leads):
        emp = emps[i % len(emps)]
        lead.allocated_to, lead.status, lead.assigned_date = emp.id, "active", date.today()
        lead.failed_attempts = 0
        log(db, lead, "allocation", f"Allocated to {emp.name}", by)
    return len(leads)

"""'Do it while I watch': the docked coach observes what the trainee does on the real CRM screens.

Nothing in the CRM UI changes. The coach reads the trainee's OWN sandbox (rows the real endpoints already write:
campaigns, import logs, assignment history, call records, activity log, roles) and turns each new row into an event
with a deterministic verdict (good / warn / bad / info) and a tip. The same rows tick the live mission steps
(content/tasks/*.yaml `steps[].detect`). No AI model is involved: every verdict is plain code.
"""
from __future__ import annotations

from collections import Counter, defaultdict
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from ...core.serialize import aware
from ...models import (
    AppPermission,
    Campaign,
    CallRecord,
    CampaignLead,
    Lead,
    LeadActivity,
    LeadAssignmentHistory,
    LeadImportLog,
)
from ...models import TEMPLATE_SANDBOX
from ..campaigns import employee_names

OUTCOME = {"CONNECTED_INTERESTED": "Connected - Interested", "CONNECTED_NOT_INTERESTED": "Connected - Not Interested",
           "RNR": "RNR", "FOLLOW_UP": "Call Back / Follow Up Required", "WRONG_NUMBER": "Wrong Number",
           "LINE_BUSY": "Line Busy"}
SYSTEM_USERS = {"SYSTEM", "system", "lead-aging-job"}


def _after(value: datetime | None, since: datetime | None) -> bool:
    return value is not None and (since is None or aware(value) > aware(since))


def _names(db: Session, sandbox: str, model, ids: set[int], attr: str) -> dict[int, str]:
    if not ids:
        return {}
    return {r.id: getattr(r, attr) for r in db.scalars(select(model).where(model.sandbox_id == sandbox,
                                                                          model.id.in_(ids)))}


def _emp_names(db: Session, sandbox: str, ids: set[int]) -> dict[int, str]:
    if not ids:
        return {}
    names = employee_names(db, sandbox)
    return {i: (names.get(i) or {}).get("name") or "employee" for i in ids}


def events(db: Session, sandbox: str, since: datetime | None, focus_lead: str | None = None) -> list[dict]:
    """New actions in the sandbox after `since`, oldest first, each with a verdict and a tip."""
    out: list[dict] = []

    def add(at, kind, text, verdict="info", tip=None, key=None):
        out.append({"id": key or f"{kind}-{len(out)}", "at": aware(at), "kind": kind, "text": text,
                    "verdict": verdict, "tip": tip})

    for c in db.scalars(select(Campaign).where(Campaign.sandbox_id == sandbox)).all():
        if _after(c.created_at, since):
            add(c.created_at, "campaign_created", f"You created the campaign “{c.name}” ({c.priority.title()} priority).",
                "good", "Next: upload the lead file and read the import summary.", f"campaign-{c.id}")

    for log in db.scalars(select(LeadImportLog).where(LeadImportLog.sandbox_id == sandbox)).all():
        if _after(log.created_at, since):
            add(log.created_at, "leads_imported",
                f"Lead file imported: {log.imported} imported, {log.duplicates} duplicates, {log.skipped} skipped.",
                "good", "A duplicate is a phone number already in this campaign. A row with a bad phone, a bad email "
                        "or no name is skipped.", f"import-{log.id}")

    hist = [h for h in db.scalars(select(LeadAssignmentHistory).where(LeadAssignmentHistory.sandbox_id == sandbox))
            .all() if _after(h.assigned_at, since) and h.assigned_by_user_id not in SYSTEM_USERS]
    lead_names = _names(db, sandbox, Lead, {h.lead_id for h in hist}, "name")
    emp_names = _emp_names(db, sandbox, {h.to_employee_id for h in hist if h.to_employee_id}
                           | {h.from_employee_id for h in hist if h.from_employee_id})
    batches: dict[tuple, list[LeadAssignmentHistory]] = defaultdict(list)
    for h in hist:
        batches[(h.assigned_at.replace(microsecond=0) if h.assigned_at else None, h.old_status, h.new_status,
                 h.from_employee_id is None)].append(h)
    for (at, old, new, initial), rows in sorted(batches.items(), key=lambda kv: aware(kv[1][0].assigned_at)):
        first = rows[0]
        n = len(rows)
        who = lead_names.get(first.lead_id, "a lead") if n == 1 else f"{n} leads"
        if old == "UNALLOCATED" and new == "ACTIVE":
            per = Counter(h.to_employee_id for h in rows)
            even = max(per.values()) - min(per.values()) <= 1
            names = ", ".join(f"{emp_names.get(e, 'employee')} {c}" for e, c in per.items())
            add(first.assigned_at, "leads_assigned", f"You assigned {who} to {len(per)} employee(s): {names}.",
                "good" if even else "bad",
                "Round-robin deals leads in turn, so nobody gets more than one extra." if even else
                "The split is uneven. Round-robin should give each employee the same number (±1).",
                f"assign-{first.id}")
        elif new == "UNALLOCATED":
            ids = {h.lead_id for h in rows}
            left = db.scalars(select(CampaignLead).where(CampaignLead.sandbox_id == sandbox,
                                                         CampaignLead.campaign_id == first.campaign_id,
                                                         CampaignLead.lead_id.in_(ids))).all()
            cleared = all(m.assigned_employee_id is None and m.substatus is None for m in left)
            add(first.assigned_at, "status_move", f"You moved {who} from {old.title()} to Un-allocated.",
                "good" if cleared else "bad",
                "Correct: moving to Un-allocated clears the assignee and the sub-status." if cleared else
                "Some of these leads still have an assignee or sub-status.", f"move-{first.id}")
        elif old and new and old != new:
            add(first.assigned_at, "status_move", f"You moved {who} from {old.title()} to {new.title()}.", "good",
                "Status changes only happen through Move; every move is written to the lead's history.",
                f"move-{first.id}")
        elif first.from_employee_id and first.to_employee_id and first.from_employee_id != first.to_employee_id:
            add(first.assigned_at, "reassigned",
                f"You moved {who} ({(old or '').title()}) from {emp_names.get(first.from_employee_id, 'one employee')} "
                f"to {emp_names.get(first.to_employee_id, 'another employee')}.", "good",
                "A reassignment keeps the current status.", f"reassign-{first.id}")

    calls = [c for c in db.scalars(select(CallRecord).where(CallRecord.sandbox_id == sandbox)).all()
             if _after(c.created_at, since) and c.lead_id]
    call_leads = _names(db, sandbox, Lead, {c.lead_id for c in calls}, "name")
    for c in calls:
        name = call_leads.get(c.lead_id, "a lead")
        if focus_lead and name.lower() != focus_lead.lower():
            add(c.created_at, "call_started", f"You opened {name}.", "warn",
                f"This mission is about {focus_lead}. Pick that customer in your queue.", f"call-{c.id}")
        else:
            add(c.created_at, "call_started", f"You started a simulated call with {name}.",
                "good" if focus_lead else "info",
                "Right customer." if focus_lead else "Nothing is dialled. Talk, then press Dispose lead.",
                f"call-{c.id}")

    acts = [a for a in db.scalars(select(LeadActivity).where(LeadActivity.sandbox_id == sandbox)).all()
            if _after(a.created_at, since) and a.type in ("DISPOSITION", "COMMENT", "ATTACHMENT")]
    act_leads = _names(db, sandbox, Lead, {a.lead_id for a in acts}, "name")
    for a in acts:
        name = act_leads.get(a.lead_id, "a lead")
        if a.type == "COMMENT":
            add(a.created_at, "comment_added", f"You added a comment to {name}.", "good", None, f"act-{a.id}")
            continue
        if a.type == "ATTACHMENT":
            add(a.created_at, "attachment_added", f"You attached {a.file_name or 'a file'} to {name}.", "good", None,
                f"act-{a.id}")
            continue
        label = OUTCOME.get(a.outcome or "", a.outcome or "a disposition")
        verdict, tip = "good", None
        future = bool(a.follow_up_at and aware(a.follow_up_at) > aware(a.created_at))
        if a.outcome == "FOLLOW_UP":
            verdict, tip = ("good", "Follow-up date is in the future. The sub-status is now Not Now.") if future else \
                ("bad", "A call-back needs a follow-up date and time in the future.")
        elif a.outcome in ("RNR", "LINE_BUSY"):
            tip = "Sub-status is now RNR. The status stays Active: only Move changes the status."
        elif a.outcome == "CONNECTED_INTERESTED":
            tip = f"Interested: sub-status {a.substatus or 'HOT or WARM'}."
        elif a.outcome == "CONNECTED_NOT_INTERESTED":
            tip = "Sub-status is now Not Interested."
        elif a.outcome == "WRONG_NUMBER":
            verdict, tip = "info", "Wrong Number only saves your remark; the sub-status does not change."
        if verdict == "good" and not (a.text or "").strip():
            verdict, tip = "warn", "Saved, but add a short Disposition Remark next time: what the customer said."
        add(a.created_at, f"disposition:{a.outcome}", f"You disposed {name} as “{label}”.", verdict, tip,
            f"act-{a.id}")
        if a.outcome == "FOLLOW_UP" and future:
            out.append({**out[-1], "id": f"act-{a.id}-fu", "kind": "follow_up_future", "hidden": True})

    seeded = set(db.scalars(select(AppPermission.role_name).where(AppPermission.sandbox_id == TEMPLATE_SANDBOX)))
    new_roles: dict[str, list[AppPermission]] = defaultdict(list)
    for p in db.scalars(select(AppPermission).where(AppPermission.sandbox_id == sandbox)).all():
        if p.role_name not in seeded and _after(p.last_modified_on, since):
            new_roles[p.role_name].append(p)
    for role, perms in new_roles.items():
        names = sorted((p.perm_name or "").lower() for p in perms)
        add(max(aware(p.last_modified_on) for p in perms), "role_created",
            f"You saved the role “{role}” with {len(names)} permission(s).", "info",
            "For the mission it needs only execution-view and dashboard-view.", f"role-{role}")

    out.sort(key=lambda e: e["at"] or datetime.min)
    return out


def step_status(steps: list[dict], evts: list[dict]) -> list[dict]:
    """Tick mission steps from observed events. A bad event never ticks a step."""
    kinds = {e["kind"] for e in evts if e["verdict"] != "bad"}
    out = []
    for s in steps:
        d = s.get("detect")
        done = False
        if d is None:
            done = None  # not observable: the trainee ticks it by checking their work
        elif d.startswith("status_move:"):
            _, old, new = d.split(":")
            label = {"UNALLOCATED": "Un-allocated"}.get(new, new.title())
            done = any(e["kind"] == "status_move" and e["verdict"] != "bad"
                       and f"from {old.title()} to {label}" in e["text"] for e in evts)
        elif d.startswith("reassigned:"):
            st = d.split(":")[1].title()
            done = any(e["kind"] == "reassigned" and f"({st})" in e["text"] for e in evts)
        else:
            done = d in kinds
        out.append({"text": s["text"], "detect": d, "done": done})
    return out

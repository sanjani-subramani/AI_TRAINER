"""Checks for the 10 starter practice tasks (content/tasks/real_crm.yaml).

A trainee is graded on the RESULT in their own sandbox (rows created or changed after they pressed Start),
never on which buttons they clicked. Each check returns a list of feedback lines: {"ok": bool, "text": str}.
The task passes when every line is ok.
"""
from __future__ import annotations

import re
from collections import Counter, defaultdict
from datetime import datetime
from typing import Callable

from sqlalchemy import select
from sqlalchemy.orm import Session

from ...core.serialize import aware
from ...models import (
    TEMPLATE_SANDBOX,
    AppPermission,
    Campaign,
    CampaignLead,
    Employee,
    Lead,
    LeadActivity,
    LeadAssignmentHistory,
    LeadImportLog,
    TaskAttempt,
    TrainingLogin,
)
from .. import campaigns as camp
from ..stats import zone

Feedback = list[dict]


def line(ok: bool, text: str) -> dict:
    return {"ok": bool(ok), "text": text}


def _since(attempt: TaskAttempt) -> datetime:
    return aware(attempt.started_at)


def _after(value: datetime | None, since: datetime) -> bool:
    return value is not None and aware(value) >= since


def _digits(text: str | None) -> str:
    return re.sub(r"\D", "", text or "")[-10:]


def _my_employee(db: Session, sandbox: str, login: TrainingLogin) -> Employee | None:
    return db.scalar(select(Employee).where(Employee.sandbox_id == sandbox, Employee.employee_id == login.employee_id))


def _mapping(db: Session, sandbox: str, campaign_id: int, lead_id: int) -> CampaignLead | None:
    return db.get(CampaignLead, (sandbox, campaign_id, lead_id))


# ------------------------------------------------------------------ setup (task start)
def setup_history_question(db: Session, sandbox: str, login: TrainingLogin) -> dict:
    """Task 7: pick one of the trainee's Active leads that has an assignment entry, and remember the answer."""
    me = _my_employee(db, sandbox, login)
    if me is None:
        return {}
    rows = db.scalars(select(LeadAssignmentHistory).where(
        LeadAssignmentHistory.sandbox_id == sandbox, LeadAssignmentHistory.to_employee_id == me.id,
        LeadAssignmentHistory.from_employee_id.is_(None)).order_by(LeadAssignmentHistory.lead_id)).all()
    for h in rows:
        mapping = _mapping(db, sandbox, h.campaign_id, h.lead_id)
        if mapping is None or mapping.status != "ACTIVE" or mapping.assigned_employee_id != me.id:
            continue
        lead = db.get(Lead, (sandbox, h.lead_id))
        names = camp.employee_names(db, sandbox)
        by = next((v for v in names.values() if v["code"] == h.assigned_by_user_id), None)
        local = aware(h.assigned_at).astimezone(zone())
        return {"lead_id": h.lead_id, "campaign_id": h.campaign_id, "lead_name": lead.name if lead else "",
                "expected_name": (by or {}).get("name") or h.assigned_by_user_id,
                "expected_code": h.assigned_by_user_id, "expected_date": local.strftime("%d-%m-%Y")}
    return {}


SETUPS: dict[str, Callable[[Session, str, TrainingLogin], dict]] = {"history_answer": setup_history_question}


# ------------------------------------------------------------------ checks
def check_import_summary(db: Session, sandbox: str, login: TrainingLogin, attempt: TaskAttempt,
                         params: dict) -> Feedback:
    since = _since(attempt)
    new_campaigns = {c.id: c for c in db.scalars(select(Campaign).where(Campaign.sandbox_id == sandbox)).all()
                     if _after(c.created_at, since)}
    logs = [g for g in db.scalars(select(LeadImportLog).where(LeadImportLog.sandbox_id == sandbox)
                                  .order_by(LeadImportLog.id)).all()
            if _after(g.created_at, since) and g.campaign_id in new_campaigns and g.total_records > 0]
    out = [line(bool(new_campaigns), "A new campaign was created")]
    out.append(line(bool(logs), "A lead file was imported into the new campaign"))
    if not logs:
        return out
    last = logs[-1]
    numbers = [int(n) for n in re.findall(r"\d+", attempt.answer or "")]
    expected = [last.imported, last.duplicates, last.skipped]
    out.append(line(numbers[:3] == expected,
                    "Imported / duplicates / skipped typed correctly" if numbers[:3] == expected else
                    "The counts you typed do not match the import summary (imported / duplicates / skipped)"))
    return out


def check_round_robin(db: Session, sandbox: str, login: TrainingLogin, attempt: TaskAttempt, params: dict) -> Feedback:
    since = _since(attempt)
    want_leads, want_emps = int(params.get("leads", 6)), int(params.get("employees", 3))
    batches: dict[tuple, list[LeadAssignmentHistory]] = defaultdict(list)
    for h in db.scalars(select(LeadAssignmentHistory).where(LeadAssignmentHistory.sandbox_id == sandbox)).all():
        if _after(h.assigned_at, since) and h.to_employee_id is not None and (
                h.reason == "Initial Assignment" or (h.reason or "").startswith("Reassigned")):
            batches[(h.campaign_id, aware(h.assigned_at))].append(h)
    if not batches:
        return [line(False, "No leads were assigned after you started this task")]
    best = None
    for rows in batches.values():
        per = Counter(h.to_employee_id for h in rows)
        if len(rows) == want_leads and len(per) == want_emps:
            best = (rows, per)
            break
    if best is None:
        biggest = max(batches.values(), key=len)
        per = Counter(h.to_employee_id for h in biggest)
        return [line(False, f"Your assignment had {len(biggest)} lead(s) for {len(per)} employee(s); "
                            f"the task needs {want_leads} leads for {want_emps} employees in one go")]
    rows, per = best
    even = set(per.values()) == {want_leads // want_emps}
    active = all((_mapping(db, sandbox, h.campaign_id, h.lead_id) or CampaignLead(status="")).status == "ACTIVE"
                 for h in rows)
    return [
        line(True, f"{want_leads} leads assigned to {want_emps} employees in one go"),
        line(even, f"Round-robin: each employee got {want_leads // want_emps}" if even else
             "The leads are not shared evenly"),
        line(active, "The assigned leads are now Active" if active else "Some assigned leads are not Active"),
    ]


def check_disposition(db: Session, sandbox: str, login: TrainingLogin, attempt: TaskAttempt, params: dict) -> Feedback:
    since = _since(attempt)
    outcome, substatus = params.get("outcome"), params.get("substatus")
    acts = [a for a in db.scalars(select(LeadActivity).where(
        LeadActivity.sandbox_id == sandbox, LeadActivity.type == "DISPOSITION", LeadActivity.outcome == outcome)
        .order_by(LeadActivity.id)).all() if _after(a.created_at, since)]
    if not acts:
        return [line(False, "No disposition with this outcome was saved after you started the task")]
    out = [line(True, "Disposition saved with the right call outcome")]
    good = None
    for act in reversed(acts):
        mapping = _mapping(db, sandbox, act.campaign_id, act.lead_id)
        if mapping is not None and mapping.substatus == substatus:
            good = (act, mapping)
            break
    out.append(line(good is not None, f"The lead's sub-status is {substatus}" if good else
                    f"The lead's sub-status is not {substatus} any more"))
    if good is None:
        return out
    act, mapping = good
    if params.get("needs_follow_up"):
        future = act.follow_up_at is not None and aware(act.follow_up_at) > aware(act.created_at)
        out.append(line(future, "Follow-up date is in the future" if future else
                        "The follow-up date must be later than the time of the call"))
    if params.get("answer") == "phone":
        lead = db.get(Lead, (sandbox, act.lead_id))
        right = lead is not None and _digits(attempt.answer) == _digits(lead.phone) and len(_digits(lead.phone)) == 10
        out.append(line(right, "You typed the phone number of the RNR lead" if right else
                        "The phone number you typed is not the RNR lead's number"))
    return out


def check_status_move(db: Session, sandbox: str, login: TrainingLogin, attempt: TaskAttempt, params: dict) -> Feedback:
    since = _since(attempt)
    src, dst = params.get("from"), params.get("to")
    rows = [h for h in db.scalars(select(LeadAssignmentHistory).where(
        LeadAssignmentHistory.sandbox_id == sandbox, LeadAssignmentHistory.old_status == src,
        LeadAssignmentHistory.new_status == dst)).all() if _after(h.assigned_at, since)]
    if not rows:
        return [line(False, f"No lead was moved from {src} to {dst} after you started the task")]
    out = [line(True, f"{len(rows)} lead(s) moved from {src} to {dst}")]
    mappings = [_mapping(db, sandbox, h.campaign_id, h.lead_id) for h in rows]
    mappings = [m for m in mappings if m is not None]
    if params.get("same_employee"):
        ok = all(m.status == dst and m.assigned_employee_id is not None for m in mappings)
        out.append(line(ok, "They are back with their employee" if ok else "Some moved leads have no employee"))
    if params.get("cleared"):
        ok = all(m.status == dst and m.assigned_employee_id is None and m.substatus is None for m in mappings)
        out.append(line(ok, "Assignee and sub-status are cleared" if ok else
                        "Some moved leads still have an assignee or a sub-status"))
    return out


_DATE_PATTERNS = ("%d-%m-%Y", "%d/%m/%Y", "%d.%m.%Y", "%d %b %Y", "%d %B %Y")


def _dates_in(text: str) -> set[str]:
    found = set()
    for token in re.findall(r"\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{1,2} [A-Za-z]+ \d{4}", text or ""):
        for fmt in _DATE_PATTERNS:
            try:
                found.add(datetime.strptime(token, fmt).strftime("%d-%m-%Y"))
                break
            except ValueError:
                continue
    return found


def check_history_answer(db: Session, sandbox: str, login: TrainingLogin, attempt: TaskAttempt,
                         params: dict) -> Feedback:
    p = attempt.params or {}
    if not p:
        return [line(False, "There is no Active lead with an assignment entry in your practice data. "
                            "Reset your practice data and start the task again.")]
    answer = (attempt.answer or "").lower()
    name = (p.get("expected_name") or "").lower()
    code = (p.get("expected_code") or "").lower()
    who = bool(answer) and ((name and name in answer) or (code and code in answer))
    when = p.get("expected_date") in _dates_in(attempt.answer or "")
    return [line(who, "Right person" if who else "That is not who assigned the lead"),
            line(when, "Right date" if when else "That is not the date of the first assignment")]


def check_comment_and_attachment(db: Session, sandbox: str, login: TrainingLogin, attempt: TaskAttempt,
                                 params: dict) -> Feedback:
    since = _since(attempt)
    kinds: dict[tuple, set] = defaultdict(set)
    for a in db.scalars(select(LeadActivity).where(LeadActivity.sandbox_id == sandbox,
                                                   LeadActivity.type.in_(("COMMENT", "ATTACHMENT")))).all():
        if _after(a.created_at, since):
            kinds[(a.campaign_id, a.lead_id)].add(a.type)
    any_comment = any("COMMENT" in k for k in kinds.values())
    any_file = any("ATTACHMENT" in k for k in kinds.values())
    same = any(k == {"COMMENT", "ATTACHMENT"} for k in kinds.values())
    return [line(any_comment, "Comment added" if any_comment else "No comment added yet"),
            line(any_file, "Attachment added" if any_file else "No attachment added yet"),
            line(same, "Both are on the same lead" if same else "Add both to the same lead")]


def check_bulk_void_move(db: Session, sandbox: str, login: TrainingLogin, attempt: TaskAttempt,
                         params: dict) -> Feedback:
    since = _since(attempt)
    groups: dict[tuple, list[LeadAssignmentHistory]] = defaultdict(list)
    for h in db.scalars(select(LeadAssignmentHistory).where(
            LeadAssignmentHistory.sandbox_id == sandbox, LeadAssignmentHistory.old_status == "VOID")).all():
        if _after(h.assigned_at, since) and h.from_employee_id is not None and h.to_employee_id is not None \
                and h.to_employee_id != h.from_employee_id:
            groups[(h.campaign_id, h.from_employee_id)].append(h)
    if not groups:
        return [line(False, "No Void leads were moved from one employee to another after you started the task")]
    for (campaign_id, from_emp), rows in groups.items():
        left = db.scalars(select(CampaignLead).where(
            CampaignLead.sandbox_id == sandbox, CampaignLead.campaign_id == campaign_id,
            CampaignLead.status == "VOID", CampaignLead.assigned_employee_id == from_emp)).all()
        if not left:
            return [line(True, f"{len(rows)} Void lead(s) moved to another employee"),
                    line(True, "The first employee has no Void leads left in that campaign")]
    rows = max(groups.values(), key=len)
    return [line(True, f"{len(rows)} Void lead(s) moved to another employee"),
            line(False, "The first employee still has Void leads in that campaign: move all of them in one go")]


def check_new_role(db: Session, sandbox: str, login: TrainingLogin, attempt: TaskAttempt, params: dict) -> Feedback:
    want = {p.lower() for p in params.get("permissions", [])}
    seeded = set(db.scalars(select(AppPermission.role_name).where(AppPermission.sandbox_id == TEMPLATE_SANDBOX)))
    roles: dict[str, set] = defaultdict(set)
    for p in db.scalars(select(AppPermission).where(AppPermission.sandbox_id == sandbox)).all():
        if p.role_name not in seeded:
            roles[p.role_name].add((p.perm_name or "").lower())
    if not roles:
        return [line(False, "No new role found yet")]
    exact = [r for r, perms in roles.items() if perms == want]
    if exact:
        return [line(True, f"New role '{exact[0]}' created"), line(True, "It has only Execution view and Dashboard view")]
    name, perms = next(iter(roles.items()))
    extra, missing = sorted(perms - want), sorted(want - perms)
    msg = []
    if missing:
        msg.append("missing " + ", ".join(missing))
    if extra:
        msg.append("remove " + ", ".join(extra))
    return [line(True, f"New role '{name}' created"), line(False, "Permissions are not right: " + "; ".join(msg))]


CHECKS: dict[str, Callable[..., Feedback]] = {
    "import_summary": check_import_summary,
    "round_robin": check_round_robin,
    "disposition": check_disposition,
    "status_move": check_status_move,
    "history_answer": check_history_answer,
    "comment_and_attachment": check_comment_and_attachment,
    "bulk_void_move": check_bulk_void_move,
    "new_role": check_new_role,
}

"""Lead aging (sir's answer, 14-12-2026): a lead that has stayed in VOID for 3 months moves to INACTIVE automatically.

Moving a lead INTO Void stays manual (Move). This job only does VOID -> INACTIVE, once a day, in every sandbox,
and writes a lead_assignment_history row for each lead it moves.
"""
from __future__ import annotations

import calendar
import logging
import threading
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..core.ids import next_id
from ..core.serialize import now_utc
from ..models import CampaignLead, LeadAssignmentHistory

log = logging.getLogger(__name__)
VOID_MONTHS = 3
SYSTEM_USER = "SYSTEM"
# ASSUMPTION A-141: the real code has no reason text for an automatic move; the clone adds one to the usual template.
AUTO_REASON = "Status changed from VOID to INACTIVE (automatic: 3 months in Void)"


def months_before(when: datetime, months: int) -> datetime:
    y, m = divmod(when.month - 1 - months, 12)
    year, month = when.year + y, m + 1
    return when.replace(year=year, month=month, day=min(when.day, calendar.monthrange(year, month)[1]))


def _utc(d: datetime | None) -> datetime | None:
    return d.replace(tzinfo=timezone.utc) if d is not None and d.tzinfo is None else d


def age_void_leads(db: Session, now: datetime | None = None, sandbox: str | None = None) -> int:
    """Move every lead that has been VOID for 3 months or more to INACTIVE. Returns how many moved.
    sandbox: only that practice copy (tests); None = every sandbox, the template too."""
    now = now or now_utc()
    cutoff = months_before(now, VOID_MONTHS)
    moved = 0
    q = select(CampaignLead).where(CampaignLead.status == "VOID")
    if sandbox is not None:
        q = q.where(CampaignLead.sandbox_id == sandbox)
    for m in db.scalars(q).all():
        # When did it go to Void? The last history row that set VOID; seed data without one uses updated_at.
        since = db.scalar(select(func.max(LeadAssignmentHistory.assigned_at)).where(
            LeadAssignmentHistory.sandbox_id == m.sandbox_id, LeadAssignmentHistory.lead_id == m.lead_id,
            LeadAssignmentHistory.campaign_id == m.campaign_id, LeadAssignmentHistory.new_status == "VOID"))
        since = _utc(since) or _utc(m.updated_at)
        if since is None or since > cutoff:
            continue
        db.add(LeadAssignmentHistory(
            sandbox_id=m.sandbox_id, id=next_id(db, LeadAssignmentHistory, m.sandbox_id), lead_id=m.lead_id,
            campaign_id=m.campaign_id, from_employee_id=None, to_employee_id=None, assigned_by_user_id=SYSTEM_USER,
            assigned_at=now, unassigned_at=None, reason=AUTO_REASON, old_status="VOID", new_status="INACTIVE"))
        m.status, m.updated_by, m.updated_at = "INACTIVE", SYSTEM_USER, now
        db.flush()
        moved += 1
    return moved


def start_daily_job(session_factory, interval_seconds: int = 24 * 60 * 60) -> threading.Thread:
    """Runs age_void_leads at start-up and then once a day, in a background thread."""
    stop = threading.Event()

    def loop() -> None:
        while not stop.is_set():
            try:
                with session_factory() as db:
                    n = age_void_leads(db)
                    db.commit()
                if n:
                    log.info("Lead aging: %s lead(s) moved from VOID to INACTIVE", n)
            except Exception:  # noqa: BLE001 - never stop the API because of the job
                log.exception("Lead aging job failed")
            stop.wait(interval_seconds)

    t = threading.Thread(target=loop, name="lead-aging", daemon=True)
    t.stop = stop  # type: ignore[attr-defined]
    t.start()
    return t

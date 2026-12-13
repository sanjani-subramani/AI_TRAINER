"""Compliance Guard on the real data model: checks what a trainee writes to a customer on the Execution page
(simulated WhatsApp / SMS / Email, comments, disposition remarks) against the approved facts in apps/ai.

It warns and records; it never blocks the CRM action. When the AI service is down the text is simply not
checked (the response says so), so the CRM keeps working.
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from ...core.context import LoginContext
from ...core.errors import BusinessException
from ...core.serialize import now_utc
from ...models import ComplianceFlag
from . import ai_client


def check_text(text: str) -> tuple[list[dict], bool]:
    """(flags, checked). checked=False when the AI service could not be reached."""
    if not (text or "").strip():
        return [], True
    try:
        res = ai_client.call("/compliance/check", {"text": text}, timeout=10.0)
    except BusinessException:
        return [], False
    return list(res.get("flags") or []), True


def check_and_record(db: Session, ctx: LoginContext, text: str, source: str,
                     campaign_id: int | None = None, lead_id: int | None = None) -> dict:
    flags, checked = check_text(text)
    if flags and not ctx.viewing_other:
        now = now_utc()
        for f in flags:
            db.add(ComplianceFlag(user_name=ctx.user_name, sandbox_id=ctx.sandbox, source=source,
                                  campaign_id=campaign_id, lead_id=lead_id, rule=str(f.get("rule", ""))[:40],
                                  severity=str(f.get("severity", ""))[:10], quote=str(f.get("quote", ""))[:300],
                                  why=str(f.get("why", ""))[:300], created_at=now))
        db.commit()
    return {"flags": flags, "checked": checked}

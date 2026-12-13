"""Phase 7: Compliance Guard (check any text + report of flags raised in practice calls) and Call-to-Lesson
(approved, masked call transcript -> DRAFT lesson + DRAFT roleplay scenario, human approval required)."""
from __future__ import annotations

import re
from collections import Counter, defaultdict

import yaml
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from ..db import get_db
from ..deps import current_user, require
from ..services import ai_client, content

router = APIRouter(prefix="/api/trainer", tags=["phase7"])

RULE_LABEL = {
    "guaranteed-returns": "Promised guaranteed / fixed returns", "no-risk": "Said there is no risk", "sure-win": "Promised a sure win / prize",
    "doubling": "Said money will double", "otp-pin": "Asked for OTP / PIN / password", "personal-account": "Asked to pay into a personal account",
    "false-urgency": "False urgency", "tax-free": "Wrong tax claim", "unapproved-number": "Number not in approved facts",
    "unknown-scheme": "Unknown scheme code", "wrong-number": "Right number, wrong scheme",
}


# ------------------------------------------------------------------ compliance guard
class TextIn(BaseModel):
    text: str = Field(min_length=1, max_length=5000)


@router.post("/compliance/check")
def compliance_check(body: TextIn, _u=Depends(current_user)):
    r = ai_client.call("/compliance/check", {"text": body.text}, timeout=15)
    for f in r.get("flags", []):
        f["label"] = RULE_LABEL.get(f["rule"], f["rule"])
    return r


@router.get("/compliance/report")
def compliance_report(_u=Depends(require("trainer_supervise")), db: Session = Depends(get_db)):
    """Risky statements made during practice calls, per trainee and per rule (from the call engine's events)."""
    users = {u.id: u for u in db.scalars(select(m.User))}
    per_user: dict[int, Counter] = defaultdict(Counter)
    calls: Counter = Counter()
    for s in db.scalars(select(m.RoleplaySession)):
        calls[s.user_id] += 1
        for ev in (s.state or {}).get("events", []):
            for rule in ev.get("flags", []) if ev.get("type") == "signals" else []:
                per_user[s.user_id][rule] += 1
    rules = Counter()
    for c in per_user.values():
        rules.update(c)
    rows = []
    for uid, n in calls.items():
        u = users.get(uid)
        flags = per_user.get(uid, Counter())
        rows.append({"user_id": uid, "name": u.full_name if u else "?", "role": u.role if u else "", "calls": n,
                     "flags": sum(flags.values()), "high": sum(v for k, v in flags.items() if k in
                                                            ("guaranteed-returns", "no-risk", "sure-win", "doubling", "otp-pin", "personal-account", "wrong-number")),
                     "top": [{"rule": k, "label": RULE_LABEL.get(k, k), "count": v} for k, v in flags.most_common(3)]})
    return {"by_trainee": sorted(rows, key=lambda r: -r["flags"]),
            "by_rule": [{"rule": k, "label": RULE_LABEL.get(k, k), "count": v} for k, v in rules.most_common()]}


# ------------------------------------------------------------------ call-to-lesson
MASKS = [
    (re.compile(r"\b\d{4}\s?\d{4}\s?\d{4}\b"), "[AADHAAR]"),
    (re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b"), "[PAN]"),
    (re.compile(r"(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)"), "[PHONE]"),
    (re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.]+\b"), "[EMAIL]"),
    (re.compile(r"\b\d{9,18}\b"), "[ACCOUNT]"),
]


def mask(text: str) -> str:
    for rx, rep in MASKS:
        text = rx.sub(rep, text)
    return text


class C2LIn(BaseModel):
    transcript: str = Field(min_length=20, max_length=20000)
    title: str = Field(min_length=3, max_length=80)
    outcome: str = ""
    approved_for_training: bool = False


@router.post("/call-to-lesson/preview")
def c2l_preview(body: C2LIn, _u=Depends(require("trainer_admin", "create"))):
    if not body.approved_for_training:
        raise HTTPException(422, "Confirm that this call is approved for training use and that the customer's details may be used once masked.")
    r = ai_client.call("/call-to-lesson", {"transcript": mask(body.transcript), "title": body.title, "outcome": body.outcome}, timeout=30)
    for f in r.get("flags", []):
        f["label"] = RULE_LABEL.get(f["rule"], f["rule"])
    return r


@router.post("/call-to-lesson")
def c2l_save(body: C2LIn, user: m.User = Depends(require("trainer_admin", "create")), db: Session = Depends(get_db)):
    """Saves the lesson to content/en/uploads/ and the scenario to content/drafts/personas/ - both DRAFT."""
    r = c2l_preview(body, user)
    slug = r["slug"]
    lesson_path = content.ROOT / "en" / "uploads" / f"{slug}.md"
    scen_path = content.ROOT / "drafts" / "personas" / f"{slug}.yaml"
    if lesson_path.exists() or scen_path.exists():
        raise HTTPException(409, "A lesson with this title already exists - choose another title")
    lesson_path.parent.mkdir(parents=True, exist_ok=True)
    scen_path.parent.mkdir(parents=True, exist_ok=True)
    lesson_path.write_text(r["lesson_md"], encoding="utf-8")
    scen_path.write_text("# DRAFT scenario generated by Call-to-Lesson. Approve in Content admin before trainees can practise it.\n"
                         + yaml.safe_dump(r["persona"], allow_unicode=True, sort_keys=False), encoding="utf-8")
    reg = content.sync_registry(db)
    for p in (f"en/uploads/{slug}.md", f"drafts/personas/{slug}.yaml"):
        if p in reg:
            reg[p].source = "call-to-lesson"
    db.commit()
    return {"ok": True, "lesson": f"en/uploads/{slug}.md", "scenario": f"drafts/personas/{slug}.yaml", "flags": r["flags"]}


@router.get("/call-to-lesson")
def c2l_list(_u=Depends(require("trainer_admin")), db: Session = Depends(get_db)):
    content.sync_registry(db)
    return [{"id": c.id, "path": c.path, "kind": c.kind, "title": c.title, "status": c.status, "approved_by": c.approved_by,
             "updated_at": c.updated_at} for c in db.scalars(select(m.ContentItem).where(m.ContentItem.source == "call-to-lesson")
                                                             .order_by(m.ContentItem.updated_at.desc()))]

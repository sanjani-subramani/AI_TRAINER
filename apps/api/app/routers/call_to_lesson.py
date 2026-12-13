"""Compliance Guard and Call-to-Lesson on the real data model (clone only, CLAUDE.md section 7).

Call-to-Lesson: a supervisor or admin gives a call transcript (or a recording, transcribed on THIS machine only)
plus the call-record fields of the real dialer webhook (section 6.6). Personal data is masked first. It creates a
DRAFT lesson and a DRAFT practice-call customer under content/drafts/ (git-ignored). Nothing is shown to trainees
until an admin approves it in the Content tab; approval publishes it (see trainer.set_content_status).
"""
from __future__ import annotations

from datetime import datetime

import yaml
from fastapi import APIRouter, Body, Depends, File, Form, Query, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.auth import require_login
from ..core.context import LoginContext
from ..core.errors import AuthorizationError, BadRequest, BusinessException, ErrorCodes, NotFound, ok
from ..core.serialize import aware
from ..db import get_db
from ..models import CallRecord, ComplianceFlag, ContentItem
from ..services.execution import CALL_DIRECTIONS, CALL_STATUSES, OUTCOMES
from ..services.trainer import ai_client, compliance_guard, content
from ..services.trainer.masking import mask

router = APIRouter(prefix="/trainer", tags=["Compliance Guard and Call-to-Lesson (clone only)"])

DRAFTS = "drafts/call-to-lesson"
RECORDING_STATUSES = ("NOT_EXPECTED", "PENDING", "UPLOADED", "FAILED")


def _staff(ctx: LoginContext) -> None:
    if ctx.training_role not in ("supervisor", "admin"):
        raise AuthorizationError(f"{ctx.user_name} user does not have access to trainer staff tools")


# ------------------------------------------------------------------ Compliance Guard
@router.post("/compliance/check")
def compliance_check(body: dict = Body(...), ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """Check any wording before saying or sending it. Flags only against approved facts."""
    text = ((body or {}).get("text") or "").strip()
    if not text:
        raise BadRequest("text is required")
    if len(text) > 5000:
        raise BadRequest("text is too long (5000 characters max)")
    flags, checked = compliance_guard.check_text(text)
    if not checked:
        raise BusinessException(ErrorCodes.AI_SERVICE_UNAVAILABLE, ai_client.OFFLINE)
    return ok({"flags": flags, "ok": not flags})


@router.get("/compliance/flags")
def compliance_flags(user: str | None = Query(None), ctx: LoginContext = Depends(require_login),
                     db: Session = Depends(get_db)):
    """Own flags for a trainee; any trainee's (or everyone's) for supervisors and admins."""
    staff = ctx.training_role in ("supervisor", "admin")
    if user and user != ctx.user_name:
        _staff(ctx)
    q = select(ComplianceFlag).order_by(ComplianceFlag.id.desc())
    if user or not staff:
        q = q.where(ComplianceFlag.user_name == (user or ctx.user_name))
    rows = db.scalars(q.limit(200)).all()
    return ok([{"id": r.id, "userName": r.user_name, "source": r.source, "campaignId": r.campaign_id,
                "leadId": r.lead_id, "rule": r.rule, "severity": r.severity, "quote": r.quote, "why": r.why,
                "createdAt": aware(r.created_at)} for r in rows])


# ------------------------------------------------------------------ Call-to-Lesson
def _dt(value) -> datetime | None:
    if value in (None, ""):
        return None
    if isinstance(value, datetime):
        return aware(value)
    try:
        return aware(datetime.fromisoformat(str(value).replace("Z", "+00:00")))
    except ValueError:
        raise BadRequest(f"Invalid date-time: {value}") from None


def _call_meta(db: Session, ctx: LoginContext, body: dict) -> dict:
    """The section 6.6 call-record fields, from a stored call record or given directly. Phones are dropped."""
    if body.get("callRecordId"):
        rec = db.get(CallRecord, (ctx.sandbox, int(body["callRecordId"])))
        if rec is None:
            raise NotFound(f"Call record not found: {body['callRecordId']}")
        call = {"callDirection": rec.call_direction, "callStatus": rec.call_status, "startTime": aware(rec.start_time),
                "endTime": aware(rec.end_time), "durationSeconds": rec.duration_seconds,
                "recordingStatus": rec.recording_status, "campaignId": rec.campaign_id}
    else:
        given = body.get("call") or {}
        call = {k: given.get(k) for k in ("callDirection", "callStatus", "startTime", "endTime", "durationSeconds",
                                          "recordingStatus", "campaignId")}
    for key, allowed in (("callDirection", CALL_DIRECTIONS), ("callStatus", CALL_STATUSES),
                         ("recordingStatus", RECORDING_STATUSES)):
        if call.get(key):
            call[key] = str(call[key]).strip().upper()
            if call[key] not in allowed:
                raise BadRequest(f"Unknown {key} '{call[key]}'. Allowed: [{', '.join(allowed)}]")
    start, end = _dt(call.get("startTime")), _dt(call.get("endTime"))
    if call.get("durationSeconds") in (None, "") and start and end:
        call["durationSeconds"] = max(0, int((end - start).total_seconds()))  # derived when possible, as the webhook does
    call["startTime"] = start.isoformat() if start else None
    call["endTime"] = end.isoformat() if end else None
    return {k: v for k, v in call.items() if v not in (None, "")}


@router.post("/call-to-lesson/transcribe")
def transcribe(audio: UploadFile = File(...), language: str = Form("en"), ctx: LoginContext = Depends(require_login)):
    """A call recording -> masked text, using the LOCAL speech model only (never an online service).
    The audio is processed in memory and not stored. Label the lines Agent:/Customer: before generating."""
    _staff(ctx)
    data = audio.file.read()
    if not data:
        raise BadRequest("The recording is empty")
    if len(data) > 50 * 1024 * 1024:
        raise BadRequest("The recording is too large (50 MB max)")
    health = ai_client.get("/health") or {}
    stt = health.get("stt") or {}
    if stt.get("engine") != "faster-whisper" or not stt.get("faster_whisper_installed"):
        raise BusinessException(ErrorCodes.AI_SERVICE_UNAVAILABLE,
                                "Local speech-to-text is off. Start the AI service with STT_ENGINE=faster-whisper, "
                                "or paste a transcript instead. Recordings are never sent to an online service.")
    heard = ai_client.post_file("/stt", {"language": language}, data, audio.filename or "call.wav", timeout=600.0)
    return ok({"text": mask(heard.get("text") or ""), "engine": heard.get("engine"),
               "note": "Masked automatically. Add 'Agent:' / 'Customer:' at the start of each line, then generate."})


@router.post("/call-to-lesson")
def generate(body: dict = Body(...), ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    _staff(ctx)
    if ctx.viewing_other:
        raise AuthorizationError("Viewing a trainee's practice data is read-only")
    transcript = mask((body or {}).get("transcript") or "")
    if not transcript.strip():
        raise BadRequest("transcript is required")
    outcome = str((body or {}).get("outcome") or "").strip().upper()
    if outcome and outcome not in OUTCOMES:
        raise BadRequest(f"Unknown call outcome '{outcome}'. Allowed: {list(OUTCOMES)}")
    call = _call_meta(db, ctx, body or {})
    res = ai_client.call("/call-to-lesson", {"transcript": transcript, "title": (body or {}).get("title") or "",
                                             "outcome": outcome, "call": call})
    folder = content.root() / DRAFTS
    folder.mkdir(parents=True, exist_ok=True)
    slug = res["slug"]
    lesson_path, persona_path = folder / f"{slug}.md", folder / f"{slug}.persona.yaml"
    lesson_path.write_text(res["lesson_md"], encoding="utf-8")
    persona_path.write_text("# DRAFT practice-call customer generated by Call-to-Lesson. Needs admin approval.\n" +
                            yaml.safe_dump(res["persona"], allow_unicode=True, sort_keys=False), encoding="utf-8")
    items = content.sync_registry(db)
    for p in (lesson_path, persona_path):  # a regenerated draft goes back to draft
        item = items.get(content._rel(p))
        if item is not None:
            item.status, item.reviewed_by, item.reviewed_at = "draft", None, None
    db.commit()
    return ok({"slug": slug, "lessonPath": content._rel(lesson_path), "personaPath": content._rel(persona_path),
               "lessonMd": res["lesson_md"], "persona": res["persona"], "flags": res.get("flags", []),
               "objections": res.get("objections", []), "good": res.get("good", []), "missing": res.get("missing", []),
               "maskedTranscript": res.get("masked_transcript", ""), "call": call, "outcome": outcome,
               "status": "draft"})


@router.get("/call-to-lesson")
def list_drafts(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    _staff(ctx)
    items = content.sync_registry(db)
    db.commit()
    rows = [i for p, i in items.items() if p.startswith(DRAFTS + "/")]
    published = {i.path for i in db.scalars(select(ContentItem).where(ContentItem.path.like("%c2l-%")))}
    return ok([{"path": i.path, "title": i.title, "status": i.status, "reviewedBy": i.reviewed_by,
                "reviewedAt": aware(i.reviewed_at), "published": sorted(p for p in published if p != i.path
                                                                       and i.path.rsplit("/", 1)[-1].split(".")[0] in p)}
               for i in sorted(rows, key=lambda r: r.path)])

"""Voice practice calls inside Execution (clone only, prefix /trainer/practice-calls; CLAUDE.md section 7).

The trainee calls an AI customer about one of their own queue leads. The call is simulated: nothing is dialled.
Speech is turned into text on THIS machine (faster-whisper in apps/ai) or by the browser; typing always works.
Audio is never stored and never sent to an online service. After the call the trainee uses the real dispose
dialog; scoring then reads the disposition they actually saved and checks it matches what happened.
"""
from __future__ import annotations

from fastapi import APIRouter, Body, Depends, File, UploadFile
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.auth import require_login
from ..core.context import LoginContext
from ..core.errors import AuthorizationError, BadRequest, NotFound, ok
from ..core.serialize import aware, now_utc
from ..db import get_db
from ..models import LeadActivity, RoleplaySession
from ..services import execution
from ..services.trainer import ai_client, content

router = APIRouter(prefix="/trainer/practice-calls", tags=["Practice calls (clone only)"])

LANGS = ("en", "ta", "hi")


def _session(db: Session, ctx: LoginContext, session_id: int) -> RoleplaySession:
    rs = db.get(RoleplaySession, session_id)
    if rs is None or rs.user_name != ctx.user_name:
        raise NotFound("Practice call not found")
    return rs


def _writable(ctx: LoginContext) -> None:
    if ctx.viewing_other:
        raise AuthorizationError("Viewing a trainee's practice data is read-only")


def _out(rs: RoleplaySession, reply: str = "", **extra) -> dict:
    times = rs.reply_ms or []
    return {"id": rs.id, "personaId": rs.persona_id, "language": rs.language, "status": rs.status,
            "campaignId": rs.campaign_id, "leadId": rs.lead_id, "callRecordId": rs.call_record_id,
            "voiceConsent": rs.voice_consent, "reply": reply, "transcript": rs.transcript or [],
            "ended": (rs.state or {}).get("stage") == "ended" or rs.status != "active",
            "replyMs": times[-1] if times else None, "score": rs.score, "total": rs.total,
            "startedAt": aware(rs.started_at), **extra}


@router.get("/personas")
def list_personas(ctx: LoginContext = Depends(require_login)):
    keys = ("id", "name", "summary", "difficulty", "trainee_goal", "category", "practice_example", "languages")
    return ok([{k: p.get(k) for k in keys} for p in content.personas()])


@router.get("/speech")
def speech_options(ctx: LoginContext = Depends(require_login)):
    """Which speech-to-text the microphone button should use. 'server' = the local model in apps/ai (audio stays
    on this machine); otherwise the browser's own speech recognition, which may use the browser maker's online
    service - the consent text says so."""
    health = ai_client.get("/health") or {}
    stt = health.get("stt") or {}
    server = stt.get("engine") == "faster-whisper" and bool(stt.get("faster_whisper_installed"))
    return ok({"aiOnline": bool(health), "serverStt": server, "sttEngine": stt.get("engine"),
               "llm": health.get("llm"), "tts": "browser"})


@router.get("")
def my_calls(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    rows = db.scalars(select(RoleplaySession).where(RoleplaySession.user_name == ctx.user_name)
                      .order_by(RoleplaySession.id.desc())).all()
    return ok([{"id": r.id, "personaId": r.persona_id, "language": r.language, "status": r.status, "total": r.total,
                "startedAt": aware(r.started_at)} for r in rows[:50]])


@router.post("/start")
def start(body: dict = Body(...), ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """Start a practice call on one of the trainee's own Active leads. Returns the customer's first line."""
    _writable(ctx)
    persona_id = (body or {}).get("personaId")
    language = (body or {}).get("language", "en")
    if language not in LANGS:
        raise BadRequest("language must be one of: en, ta, hi")
    if not any(p.get("id") == persona_id for p in content.personas()):
        raise NotFound("Unknown customer type")
    campaign_id, lead_id = (body or {}).get("campaignId"), (body or {}).get("leadId")
    if campaign_id and lead_id:
        execution._working_mapping(db, ctx, int(campaign_id), int(lead_id))  # own lead only
    res, ms = ai_client.timed_call("/roleplay/start", {"persona_id": persona_id, "language": language})
    rs = RoleplaySession(user_name=ctx.user_name, persona_id=persona_id, language=language,
                         campaign_id=int(campaign_id) if campaign_id else None, lead_id=int(lead_id) if lead_id else None,
                         call_record_id=(body or {}).get("callRecordId"), status="active", state=res["state"],
                         transcript=list(res["state"].get("turns", [])), reply_ms=[ms],
                         voice_consent=bool((body or {}).get("voiceConsent")), started_at=now_utc())
    db.add(rs)
    db.commit()
    return ok(_out(rs, res.get("reply", ""), engine=res.get("engine", "script")))


def _take_turn(db: Session, rs: RoleplaySession, text: str, heard: dict | None = None) -> dict:
    if rs.status != "active" or (rs.state or {}).get("stage") == "ended":
        raise BadRequest("This practice call has ended. Dispose the lead, then see your score.")
    res, ms = ai_client.timed_call("/roleplay/turn", {"state": rs.state, "text": text})
    rs.state = res["state"]
    rs.transcript = list(res["state"].get("turns", []))
    rs.reply_ms = [*(rs.reply_ms or []), ms]
    if res.get("ended"):
        rs.status = "ended"
        rs.ended_at = now_utc()
    db.commit()
    return _out(rs, res.get("reply", ""), flags=res.get("flags", []), engine=res.get("engine", "script"),
                heard=heard)


@router.post("/{session_id}/turn")
def turn(session_id: int, body: dict = Body(...), ctx: LoginContext = Depends(require_login),
         db: Session = Depends(get_db)):
    """The trainee's words (typed, or recognised by the browser) -> the AI customer's reply."""
    _writable(ctx)
    text = ((body or {}).get("text") or "").strip()
    if not text:
        raise BadRequest("Say or type something first")
    return ok(_take_turn(db, _session(db, ctx, session_id), text))


@router.post("/{session_id}/audio")
def audio_turn(session_id: int, audio: UploadFile = File(...), ctx: LoginContext = Depends(require_login),
               db: Session = Depends(get_db)):
    """Push-to-talk: the recorded clip is turned into text by the local speech model, then used as a turn.
    The clip is kept in memory only and is not stored."""
    _writable(ctx)
    rs = _session(db, ctx, session_id)
    if not rs.voice_consent:
        raise BadRequest("Voice consent is needed before using the microphone")
    data = audio.file.read()
    if not data:
        raise BadRequest("The recording is empty")
    if len(data) > 10 * 1024 * 1024:
        raise BadRequest("The recording is too long (10 MB max)")
    heard, ms = _timed_stt(data, audio.filename or "clip.webm", rs.language)
    text = (heard.get("text") or "").strip()
    if not text:
        raise BadRequest("Nothing was heard. Hold the button while you speak, or type instead.")
    return ok(_take_turn(db, rs, text, heard={"text": text, "engine": heard.get("engine"), "sttMs": ms}))


def _timed_stt(data: bytes, name: str, language: str) -> tuple[dict, int]:
    import time

    start_t = time.perf_counter()
    out = ai_client.post_file("/stt", {"language": language}, data, name)
    return out, int((time.perf_counter() - start_t) * 1000)


@router.post("/tts")
def tts(body: dict = Body(...), ctx: LoginContext = Depends(require_login)):
    """Local text-to-speech when installed; the drawer falls back to the browser's voice otherwise."""
    text = ((body or {}).get("text") or "").strip()
    if not text:
        raise BadRequest("text is required")
    audio = ai_client.post_bytes("/tts", {"text": text, "language": (body or {}).get("language", "en")})
    return Response(content=audio, media_type="audio/wav")


@router.post("/{session_id}/end")
def end(session_id: int, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    _writable(ctx)
    rs = _session(db, ctx, session_id)
    if rs.status == "active":
        state = dict(rs.state or {})
        if state.get("stage") != "ended":
            state.update(stage="ended", outcome=state.get("outcome") or "agent_ended")
        rs.state = state
        rs.status = "ended"
        rs.ended_at = now_utc()
        db.commit()
    return ok(_out(rs))


def _saved_disposition(db: Session, ctx: LoginContext, rs: RoleplaySession) -> dict:
    """The disposition the trainee actually saved for this lead after the practice call started."""
    if not (rs.campaign_id and rs.lead_id):
        return {}
    act = db.scalar(select(LeadActivity).where(
        LeadActivity.sandbox_id == ctx.home_sandbox, LeadActivity.type == "DISPOSITION",
        LeadActivity.campaign_id == rs.campaign_id, LeadActivity.lead_id == rs.lead_id,
        LeadActivity.created_at >= rs.started_at).order_by(LeadActivity.id.desc()))
    if act is None:
        return {}
    return {"outcome": act.outcome, "interestLevel": act.substatus if act.outcome == "CONNECTED_INTERESTED" else None,
            "followUpInFuture": bool(act.follow_up_at and aware(act.follow_up_at) > aware(act.created_at)),
            "notes": act.text or "", "productInterest": act.product_interest}


OUTCOMES = ("CONNECTED_INTERESTED", "CONNECTED_NOT_INTERESTED", "RNR", "FOLLOW_UP", "WRONG_NUMBER", "LINE_BUSY")


def _trainer_decision(body: dict | None) -> dict:
    """Roleplay started from the trainer (no queue lead): the trainee picks the outcome in the trainer instead of
    the real dispose dialog. Same fields the dispose dialog saves."""
    d = (body or {}).get("decision") or {}
    outcome = str(d.get("outcome") or "").upper()
    if not outcome:
        return {}
    if outcome not in OUTCOMES:
        raise BadRequest("outcome must be one of: " + ", ".join(OUTCOMES))
    level = str(d.get("interestLevel") or "").upper() or None
    return {"outcome": outcome, "interestLevel": level if outcome == "CONNECTED_INTERESTED" else None,
            "followUpInFuture": bool(d.get("followUpInFuture")), "notes": str(d.get("notes") or "")[:1000],
            "productInterest": None}


@router.post("/{session_id}/score")
def score(session_id: int, body: dict | None = Body(None), ctx: LoginContext = Depends(require_login),
          db: Session = Depends(get_db)):
    """Score the call (greeting, correct facts, objections, compliance, next step) and check the saved
    disposition against what happened. Can be re-run after fixing the disposition. A call started from the trainer
    (no queue lead) is scored with the decision the trainee picked in the trainer."""
    _writable(ctx)
    rs = _session(db, ctx, session_id)
    disposition = _saved_disposition(db, ctx, rs) if rs.lead_id else _trainer_decision(body)
    res = ai_client.call("/roleplay/score", {"state": rs.state, "disposition": disposition})
    rs.state = res["state"]
    rs.disposition = disposition
    rs.score = res["score"]
    rs.total = float(res["score"]["total"])
    rs.status = "scored"
    rs.ended_at = rs.ended_at or now_utc()
    db.commit()
    times = [t for t in (rs.reply_ms or []) if t is not None]
    return ok({**_out(rs), "disposition": disposition,
               "replyTimes": {"count": len(times), "avgMs": round(sum(times) / len(times)) if times else None,
                              "maxMs": max(times) if times else None}})


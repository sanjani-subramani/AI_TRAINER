"""Voice roleplay (practice calls with an AI customer). The AI customer lives in apps/ai; this router stores
the session, transcript, disposition and score so readiness and the supervisor can see them.
Audio never leaves the browser: only the recognised text is sent here."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from ..db import get_db
from ..deps import current_user, sandbox_id
from ..roles import can
from ..services import ai_client

router = APIRouter(prefix="/api/roleplay", tags=["roleplay"])


def _out(s: m.RoleplaySession, names: dict[str, str] | None = None) -> dict:
    return {"id": s.id, "persona_id": s.persona_id, "persona_name": (names or {}).get(s.persona_id, s.persona_id),
            "language": s.language, "lead_id": s.lead_id, "status": s.status, "total": s.total,
            "created_at": s.created_at, "turns": len(s.transcript or [])}


def _names() -> dict[str, str]:
    try:
        return {p["id"]: p["name"] for p in ai_client.get("/roleplay/personas") or []}
    except (TypeError, KeyError):
        return {}


@router.get("/personas")
def personas(user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    ps = ai_client.get("/roleplay/personas")
    if ps is None:
        raise HTTPException(503, "The AI service is not running. Start it with scripts/start-all.ps1 (port 8100).")
    best: dict[str, float] = {}
    for s in db.scalars(select(m.RoleplaySession).where(m.RoleplaySession.user_id == user.id, m.RoleplaySession.status == "scored")):
        best[s.persona_id] = max(best.get(s.persona_id, 0), s.total or 0)
    return [{**p, "best": best.get(p["id"])} for p in ps]


class StartIn(BaseModel):
    persona_id: str
    language: str = "en"
    lead_id: int | None = None
    mode: str = "voice"  # voice | text


@router.post("/start")
def start(body: StartIn, user: m.User = Depends(current_user), sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    if body.language not in ("en", "ta", "hi"):
        raise HTTPException(422, "Language must be en, ta or hi")
    if body.mode == "voice" and not user.voice_consent:
        raise HTTPException(403, "Please accept the voice practice consent first (or use typing mode).")
    name = ""
    if body.lead_id:
        lead = db.get(m.Lead, body.lead_id)
        if lead and lead.sandbox_id == sid:
            name = lead.name
    r = ai_client.call("/roleplay/start", {"persona_id": body.persona_id, "language": body.language, "customer_name": name})
    s = m.RoleplaySession(user_id=user.id, persona_id=body.persona_id, language=body.language, lead_id=body.lead_id,
                          transcript=r["state"]["turns"], state=r["state"], status="live")
    db.add(s)
    db.commit()
    return {"session": _out(s), "reply": r["reply"], "transcript": s.transcript}


def _mine(db: Session, user: m.User, sid_: int) -> m.RoleplaySession:
    s = db.get(m.RoleplaySession, sid_)
    if not s or (s.user_id != user.id and not can(user.role, "trainer_supervise")):
        raise HTTPException(404, "Practice call not found")
    return s


class TurnIn(BaseModel):
    text: str


@router.post("/{session_id}/turn")
def turn(session_id: int, body: TurnIn, user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    s = _mine(db, user, session_id)
    if s.user_id != user.id:
        raise HTTPException(403, "Only the trainee can speak in their call")
    if s.status != "live":
        raise HTTPException(409, "This call has ended")
    r = ai_client.call("/roleplay/turn", {"state": s.state, "text": body.text[:1000]})
    s.state = r["state"]
    s.transcript = r["state"]["turns"]
    if r["ended"]:
        s.status = "ended"
    db.commit()
    return {"reply": r["reply"], "ended": r["ended"], "flags": r.get("flags", []), "engine": r.get("engine")}


class ScoreIn(BaseModel):
    disposition: dict


@router.post("/{session_id}/score")
def score(session_id: int, body: ScoreIn, user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    s = _mine(db, user, session_id)
    if s.user_id != user.id:
        raise HTTPException(403, "Only the trainee can submit the disposition")
    if s.status == "scored":
        raise HTTPException(409, "Already scored")
    r = ai_client.call("/roleplay/score", {"state": s.state, "disposition": body.disposition})
    s.state = r["state"]
    s.disposition = body.disposition
    s.score = r["score"]
    s.total = r["score"]["total"]
    s.status = "scored"
    db.commit()
    return {"session": _out(s), "score": s.score}


@router.get("/sessions")
def sessions(user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    names = _names()
    rows = db.scalars(select(m.RoleplaySession).where(m.RoleplaySession.user_id == user.id)
                      .order_by(m.RoleplaySession.created_at.desc()).limit(50))
    return [_out(s, names) for s in rows]


@router.get("/{session_id}")
def detail(session_id: int, user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    s = _mine(db, user, session_id)
    owner = db.get(m.User, s.user_id)
    return {**_out(s, _names()), "transcript": s.transcript, "disposition": s.disposition, "score": s.score,
            "trainee": owner.full_name if owner else ""}

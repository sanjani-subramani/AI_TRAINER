"""KCPL AI Trainer service. Run: uvicorn app.main:app --port 8100 (from apps/ai).

Separate process so the clone runs without a GPU. Every feature has a free, offline fallback.
"""
from __future__ import annotations

import warnings

warnings.filterwarnings("ignore", message=".*allowed_objects.*")

from fastapi import FastAPI, File, Form, HTTPException, UploadFile  # noqa: E402
from pydantic import BaseModel  # noqa: E402

from . import call_to_lesson, compliance, llm, rag, roleplay, speech, teachback  # noqa: E402
from .config import settings  # noqa: E402

app = FastAPI(title="KCPL AI Trainer service", version="1.0.0")


@app.get("/health")
def health():
    rag.INDEX.refresh()
    try:
        import faster_whisper  # type: ignore # noqa: F401
        whisper = True
    except ImportError:
        whisper = False
    return {
        "ok": True,
        "llm": llm.status(),
        "retrieval": "bm25+bge-m3" if rag.INDEX.embedder is not None else "bm25",
        "chunks": len(rag.INDEX.chunks),
        "stt": {"engine": settings.stt_engine, "faster_whisper_installed": whisper, "browser_fallback": True},
        "tts": {"engine": "browser speechSynthesis", "indic_parler_tts": speech.tts_available()},
        "roleplay": roleplay.health(),
    }


class AskIn(BaseModel):
    question: str
    language: str = "en"
    approved_paths: list[str] = []
    route: str = ""
    approved_only: bool = False


@app.post("/ask")
def ask(body: AskIn):
    return rag.answer(body.question, body.language, body.approved_paths if body.approved_only else None)


class SearchIn(BaseModel):
    question: str
    language: str = "en"
    k: int = 3


@app.post("/search")
def search(body: SearchIn):
    """Retrieval only (no LLM): which content would answer this question, approved or not. Used to tell a trainee
    that a lesson on this exists but is still waiting for approval."""
    hits = rag.INDEX.search(body.question, k=body.k, lang=body.language)
    return {"hits": [{"path": c.path, "title": c.title, "topic": c.topic, "score": round(s, 2)}
                     for s, c in hits if s >= settings.ask_min_score]}


class TeachBackIn(BaseModel):
    topic: str
    lesson: str
    text: str
    language: str = "en"


@app.post("/teachback/evaluate")
def teach(body: TeachBackIn):
    return teachback.evaluate(body.topic, body.lesson, body.text, body.language)


# ------------------------------------------------------------------ roleplay
@app.get("/roleplay/personas")
def personas():
    return [roleplay.public_persona(p) for p in roleplay.personas().values()]


class StartIn(BaseModel):
    persona_id: str
    language: str = "en"
    customer_name: str = ""


@app.post("/roleplay/start")
def rp_start(body: StartIn):
    try:
        return roleplay.start(body.persona_id, body.language, body.customer_name)
    except KeyError:
        raise HTTPException(404, "Unknown persona") from None


class TurnIn(BaseModel):
    state: dict
    text: str


@app.post("/roleplay/turn")
def rp_turn(body: TurnIn):
    if not body.text.strip():
        raise HTTPException(422, "Say or type something first")
    return roleplay.turn(body.state, body.text)  # type: ignore[arg-type]


class ScoreIn(BaseModel):
    state: dict
    disposition: dict = {}


@app.post("/roleplay/score")
def rp_score(body: ScoreIn):
    st = roleplay.end(body.state)  # type: ignore[arg-type]
    return {"state": st, "score": roleplay.score(st, body.disposition)}


# ------------------------------------------------------------------ compliance guard
class TextIn(BaseModel):
    text: str


class C2LIn(BaseModel):
    transcript: str
    title: str = ""
    outcome: str = ""
    call: dict = {}


@app.post("/call-to-lesson")
def call_to_lesson_route(body: C2LIn):
    try:
        return call_to_lesson.generate(body.transcript, body.title, body.outcome, body.call)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@app.post("/compliance/check")
def compliance_check(body: TextIn):
    flags = compliance.check(body.text)
    return {"flags": flags, "ok": not flags, "correct_facts": compliance.correct_facts_mentioned(body.text)}


# ------------------------------------------------------------------ optional server-side speech
@app.post("/stt")
def stt(audio: UploadFile = File(...), language: str = Form("en")):
    """Local speech-to-text (faster-whisper / IndicConformer). 501 when no local model is installed -
    the browser's Web Speech API is the default free fallback."""
    return speech.transcribe(audio.file.read(), language)


class TtsIn(BaseModel):
    text: str
    language: str = "en"


@app.post("/tts")
def tts(body: TtsIn):
    return speech.synthesize(body.text, body.language)

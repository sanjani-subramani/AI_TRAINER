"""KCPL AI Trainer service. Run: uvicorn app.main:app --port 8100 (from apps/ai).

Separate process so the clone runs without a GPU. Every feature has a free, offline fallback.
"""
from __future__ import annotations

from fastapi import FastAPI
from pydantic import BaseModel

from . import llm, rag, teachback
from .config import settings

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
        "tts": {"engine": "browser speechSynthesis", "indic_parler_tts": "optional - see apps/ai/README.md"},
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


class TeachBackIn(BaseModel):
    topic: str
    lesson: str
    text: str
    language: str = "en"


@app.post("/teachback/evaluate")
def teach(body: TeachBackIn):
    return teachback.evaluate(body.topic, body.lesson, body.text, body.language)

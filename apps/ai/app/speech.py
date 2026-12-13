"""Optional local speech models. None of these are required: the browser handles speech by default.

* STT: faster-whisper (MIT) for English / mixed speech; AI4Bharat IndicConformer (MIT) for Tamil / Hindi.
* TTS: AI4Bharat Indic Parler-TTS (Apache-2.0).
Install with `pip install -r requirements-optional.txt` (large downloads; a GPU is strongly recommended).
Audio given to these functions is processed on this machine only - nothing is sent to an online API.
"""
from __future__ import annotations

import io
import tempfile

from fastapi import HTTPException

from .config import settings

_whisper = None


def _load_whisper():
    global _whisper
    if _whisper is None:
        try:
            from faster_whisper import WhisperModel  # type: ignore
        except ImportError:
            return None
        _whisper = WhisperModel(settings.whisper_model, device="auto", compute_type="int8")
    return _whisper


def transcribe(data: bytes, language: str = "en") -> dict:
    if language in ("ta", "hi") and settings.stt_engine == "indicconformer":
        try:
            from transformers import AutoModel  # type: ignore # noqa: F401
        except ImportError:
            raise HTTPException(501, "IndicConformer is not installed (see apps/ai/README.md).") from None
        raise HTTPException(501, "IndicConformer adapter: run apps/ai/eval/compare_stt.py to evaluate it first.")
    if settings.stt_engine == "browser":
        # Default: no server-side model is loaded (set STT_ENGINE=faster-whisper to use the local model).
        raise HTTPException(501, "Server speech-to-text is switched off (STT_ENGINE=browser). The browser or typing is used.")
    model = _load_whisper()
    if model is None:
        raise HTTPException(501, "No local speech-to-text model installed. The browser's speech recognition is used instead.")
    with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as f:
        f.write(data)
        path = f.name
    segments, info = model.transcribe(path, language=language if language != "en" else None, vad_filter=True)
    return {"text": " ".join(s.text.strip() for s in segments), "language": info.language, "engine": "faster-whisper"}


def tts_available() -> bool:
    try:
        import parler_tts  # type: ignore # noqa: F401
        return True
    except ImportError:
        return False


def synthesize(text: str, language: str = "en") -> dict:
    if not tts_available():
        raise HTTPException(501, "Indic Parler-TTS is not installed. The browser's speechSynthesis is used instead.")
    raise HTTPException(501, "Indic Parler-TTS adapter is evaluated offline in apps/ai/eval/ before being enabled.")


_ = io  # keep import for future streaming use

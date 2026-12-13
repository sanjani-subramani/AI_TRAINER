# AI service (`apps/ai`)

Separate FastAPI process (port 8100) so the clone runs without a GPU. Every feature has a free offline fallback.

| Feature | Default (works now, free) | Optional upgrade (free, local) |
| --- | --- | --- |
| LLM (AI customer wording, teach-back grading, Ask wording) | none – rule-based / scripted, `LLM_MODEL=` empty | Ollama: `ollama pull qwen3:8b`, set `LLM_MODEL=qwen3:8b` in `.env`. Thinking is switched off (`LLM_REASONING_EFFORT=none`). The AI customer uses it in English only by default (`ROLEPLAY_LLM_LANGUAGES`) |
| Speech-to-text | browser Web Speech API (`STT_ENGINE=browser`) | `pip install -r requirements-optional.txt`, `STT_ENGINE=faster-whisper` (English/mixed). AI4Bharat IndicConformer for Tamil/Hindi: load from Hugging Face `ai4bharat/indic-conformer-600m-multilingual` (MIT) |
| Text-to-speech | browser `speechSynthesis` | AI4Bharat Indic Parler-TTS `ai4bharat/indic-parler-tts` (Apache-2.0) |
| Turn detection | push-to-talk | Silero VAD (MIT) |
| Ask the Trainer retrieval | BM25 keyword search over approved `content/en` | BGE-M3 embeddings (`sentence-transformers`) + pgvector |
| Compliance Guard, call scoring, Call-to-Lesson | rule-based (deterministic, explainable) | – |

Licences: only Apache-2.0 / MIT / BSD models in the product. Non-commercial models (e.g. IndicF5) may be used only in test scripts.
**Real call recordings never leave this machine** – no online API is called with them.

**What was installed and measured on the development laptop** (Intel i7-1360P, 16 GB RAM, no GPU), see `docs/TEST_REPORT.md`:
Ollama 0.40 + `qwen3:8b` (Apache-2.0): about 7 s per English customer reply, 20–25 s in Tamil/Hindi (so those use the
scripted lines). `qwen3:4b` was tried and dropped (it writes its reasoning into the reply). faster-whisper 1.2.1 "small"
(MIT) with PyAV 16.1.0: 3.7 % word error rate and about 1.8 s per clip on 5 **synthetic** English clips (Windows voice,
not real people). IndicConformer and Indic Parler-TTS were **not** installed. Re-measure with `python -m eval.reply_times`
and, once real recordings exist, `python -m eval.wer`.

## Run

```powershell
cd apps\ai; ..\..\.venv\Scripts\python -m uvicorn app.main:app --port 8100
```

Health check: http://127.0.0.1:8100/health (shows LLM and speech status).

## Endpoints

`/ask`, `/teachback/evaluate`, `/roleplay/personas`, `/roleplay/start`, `/roleplay/turn`, `/roleplay/score`, `/compliance/check`, `/call-to-lesson` (transcript + call-record fields), `/stt` (only with `STT_ENGINE=faster-whisper`), `/tts`, `/health`.
The clone backend (`apps/api`) calls these; the browser never calls the AI service directly.

## Evaluation (from `apps\ai`)

```powershell
..\..\.venv\Scripts\python -m eval.ask_accuracy
```
```powershell
..\..\.venv\Scripts\python -m eval.compliance_eval
```
```powershell
..\..\.venv\Scripts\python -m eval.roleplay_eval
```
```powershell
..\..\.venv\Scripts\python -m eval.make_scripts
```
```powershell
..\..\.venv\Scripts\python -m eval.wer --engine faster-whisper
```

Recording instructions: `tests/recordings/README.md`. Latest results: `docs/TEST_REPORT.md`.

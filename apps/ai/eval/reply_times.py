"""Measure the AI customer's real reply time in a practice call, per language, with the LLM on or off.

Run (from apps/ai):  ..\\..\\.venv\\Scripts\\python -m eval.reply_times            # uses LLM_MODEL (default qwen3:8b)
                     set LLM_MODEL= & ..\\..\\.venv\\Scripts\\python -m eval.reply_times   # scripted customer only
Prints one row per language: engine, replies, median / p90 / max milliseconds. Writes eval/reply_times.json.
The first LLM reply includes loading the model into memory ("cold"); it is reported separately.
"""
from __future__ import annotations

import json
import statistics
import time
from pathlib import Path

from app import llm, roleplay

LINES = {
    "en": ["Hello, good morning! This is Kiran calling from Kodachadri Chits about the form you filled.",
           "I understand your concern. I will confirm the details and call you back.",
           "You are welcome to visit our branch and see the office.",
           "Can I call you tomorrow at 11 am?"],
    "ta": ["வணக்கம், நான் கோடச்சாத்ரி சிட்ஸிலிருந்து கிரண் பேசுறேன்.",
           "உங்க கவலை புரியுது. விவரங்களை உறுதி செய்து திரும்ப அழைக்கிறேன்.",
           "எங்க கிளைக்கு வந்து பார்க்கலாம்.",
           "நாளை 11 மணிக்கு அழைக்கலாமா?"],
    "hi": ["नमस्ते, मैं कोडाचाद्री चिट्स से किरण बोल रहा हूँ।",
           "मैं आपकी चिंता समझता हूँ। मैं डिटेल्स कन्फर्म करके वापस कॉल करूँगा।",
           "आप हमारी ब्रांच आकर देख सकते हैं।",
           "क्या मैं कल 11 बजे कॉल करूँ?"],
}


def run(persona: str = "doubtful-safety") -> dict:
    out: dict = {"llm": llm.status(), "persona": persona, "languages": {}}
    for lang, lines in LINES.items():
        times, engines, cold = [], [], None
        for _ in range(2):  # two calls per language
            state = roleplay.start(persona, lang)["state"]
            for text in lines:
                t0 = time.perf_counter()
                res = roleplay.turn(state, text)
                ms = int((time.perf_counter() - t0) * 1000)
                state = res["state"]
                if cold is None and res.get("engine") == "llm":
                    cold = ms
                    continue
                times.append(ms)
                engines.append(res.get("engine", "script"))
                if res.get("ended"):
                    break
        times.sort()
        out["languages"][lang] = {
            "replies": len(times), "engines": sorted(set(engines)), "cold_first_ms": cold,
            "median_ms": int(statistics.median(times)) if times else None,
            "p90_ms": times[int(0.9 * (len(times) - 1))] if times else None, "max_ms": max(times) if times else None,
        }
    return out


if __name__ == "__main__":
    result = run()
    Path(__file__).with_name("reply_times.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False, indent=2))

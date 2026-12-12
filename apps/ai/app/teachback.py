"""Teach-back grading: the trainee explains a topic in their own words.

LLM grading when available; otherwise key-point coverage (the bold terms and headings of the lesson).
"""
from __future__ import annotations

import json
import re

from . import llm
from .rag import tokenize

PASS = 60


def key_points(lesson: str) -> list[str]:
    pts = re.findall(r"\*\*(.+?)\*\*", lesson)
    pts += [h.strip() for h in re.findall(r"^##\s+(.+)$", lesson, re.M)]
    seen, out = set(), []
    for p in pts:
        k = p.strip().strip(".:").lower()
        if k and k not in seen and len(k) < 60:
            seen.add(k)
            out.append(p.strip().strip(".:"))
    return out[:12]


def evaluate(topic: str, lesson: str, text: str, language: str = "en") -> dict:
    if len(text.split()) < 8:
        return {"score": 0, "passed": False, "feedback": "Please explain in at least two or three full sentences.",
                "missing": [], "engine": "rules"}
    pts = key_points(lesson)
    if llm.available():
        prompt = ("Grade a trainee's teach-back. LESSON:\n" + lesson[:3000] + "\n\nTRAINEE SAID:\n" + text[:1500] +
                  "\n\nReturn JSON only: {\"score\": 0-100, \"missing\": [short key ideas they missed], "
                  "\"wrong\": [anything they said that is incorrect or risky], \"feedback\": \"2 short encouraging sentences\"}")
        out = llm.chat([{"role": "user", "content": prompt}], temperature=0, max_tokens=300)
        try:
            j = json.loads(re.search(r"\{.*\}", out or "", re.S).group(0))
            score = int(j["score"])
            wrong = j.get("wrong") or []
            return {"score": score, "passed": score >= PASS and not wrong, "feedback": j.get("feedback", ""),
                    "missing": j.get("missing", []), "wrong": wrong, "engine": "llm"}
        except (AttributeError, KeyError, ValueError, TypeError):
            pass
    said = set(tokenize(text))
    covered, missing = [], []
    for p in pts:
        toks = [t for t in tokenize(p) if len(t) > 2]
        (covered if toks and sum(t in said for t in toks) >= max(1, len(toks) // 2) else missing).append(p)
    score = round(100 * len(covered) / len(pts)) if pts else 70
    score = min(100, score + 10) if len(text.split()) > 40 else score
    fb = ("Good explanation - you covered the key ideas." if score >= PASS
          else "You are on the right track. Try to also mention: " + ", ".join(missing[:4]) + ".")
    return {"score": score, "passed": score >= PASS, "feedback": fb, "missing": missing, "covered": covered,
            "engine": "rules"}

"""Masks personal data in call transcripts before anything else sees them (CLAUDE.md section 3 and section 7).

Aadhaar, PAN, Indian phone numbers, emails, long account numbers and self-introduced names. The AI service masks
again (defence in depth). Masking is pattern-based: a supervisor must still read the draft before approving it.
"""
from __future__ import annotations

import re

MASKS = [
    (re.compile(r"\b\d{4}\s?\d{4}\s?\d{4}\b"), "[AADHAAR]"),
    (re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b", re.I), "[PAN]"),
    (re.compile(r"(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)"), "[PHONE]"),
    (re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.]+\b"), "[EMAIL]"),
    (re.compile(r"\b\d{9,18}\b"), "[ACCOUNT]"),
]
NAME_AFTER = re.compile(r"\b((?i:my name is|this is|i am|i'm|naan|mera naam)\s+)([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)")


def mask(text: str) -> str:
    out = text or ""
    for rx, rep in MASKS:
        out = rx.sub(rep, out)
    return NAME_AFTER.sub(lambda m: m.group(1) + "[NAME]", out)

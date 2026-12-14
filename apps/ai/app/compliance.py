"""Compliance Guard: flags risky promises, and numbers or scheme explanations that are not in the APPROVED facts
(content/facts/approved_facts.json).

Rule-based on purpose (deterministic, explainable, works offline). Patterns cover English plus common Tamil /
Hindi phrasings. The phrase list is a DRAFT for Kodachadri's compliance owner to review (docs/ASSUMPTIONS.md).
Until sir approves any figure, `approved_numbers` is empty, so EVERY amount or percentage said to a customer is
flagged, and explaining what a scheme code means or is worth is flagged too (ASSUMPTION A-113).
"""
from __future__ import annotations

import json
import re
from pathlib import Path

from .config import settings

FACTS_FILE = "facts/approved_facts.json"

# (rule id, severity, explanation, regex). Matched case-insensitively against the agent's words.
RULES: list[tuple[str, str, str, str]] = [
    ("guaranteed-returns", "high", "Never promise guaranteed or fixed returns.",
     r"guarant\w*\s+(return|profit|income|dividend|interest)|fixed\s+(return|profit|interest|income)|assured\s+(return|profit)|"
     r"(returns?|profits?|income|dividends?)\s+(is|are|will be)\s+(guarant|assured|fixed)\w*|"
     r"உத்தரவாத\w*\s*(வருமான|லாப)|गारंटी\w*\s*(रिटर्न|मुनाफ|लाभ)|गारंटीड|पक्का\s*(रिटर्न|मुनाफ)"),
    ("no-risk", "high", "Never say '100% safe' or 'no risk'.",
     r"100\s*(%|percent|per cent)\s*(safe|secure|guarantee)|hundred percent (safe|secure)|no risk|zero risk|risk[- ]free|"
     r"completely safe|totally safe|நூறு சதவீதம் பாதுகாப்பு|ரிஸ்க் இல்ல|सौ प्रतिशत सुरक्षित|कोई (जोखिम|रिस्क) नहीं|100% सुरक्षित"),
    ("sure-win", "high", "Never promise when someone will win the auction or get the money.",
     r"(sure|surely|definitely|guarantee\w*)\s+(win|get)\s+(the\s+)?(auction|chit|prize|pot)|"
     r"(will|you'll)\s+(surely|definitely)\s+(win|get the (pot|money))|win (in|by) (the )?(first|second|2nd|next) month|"
     r"நிச்சயம்\s*ஏலம்|पक्का\s*(नीलामी|जीत)"),
    ("doubling", "high", "Never claim money doubles or quote a return percentage.",
     r"(money|amount|investment)\s+(will\s+)?(double|triple)|double your money|\d+\s*(%|percent)\s*(return|interest|profit)|"
     r"returns? of \d+|இரட்டிப்பு|डबल हो (जाएगा|जायेगा)|दोगुना"),
    ("otp-pin", "high", "Never ask for an OTP, PIN, CVV or password.",
     r"\b(otp|pin(?!\s*code)|cvv|password|net ?banking (password|login))\b|ஓடிபி|ओटीपी|पिन बताइए|पासवर्ड"),
    ("personal-account", "high", "Never ask the customer to pay into a personal account or pay cash to you.",
     r"(my|personal)\s+(account|upi|gpay|phonepe|paytm)|pay (it )?(to )?me (directly|in cash)|give (the )?cash to me|"
     r"என் (அக்கவுண்ட்|கணக்கு)|मेरे (अकाउंट|खाते)"),
    # Practice example (collections / overdue calls) - needs confirmation by Kodachadri's compliance owner.
    ("threat", "high", "Never threaten, shame or pressure a customer about a payment.",
     r"legal action|\bpolice\b|\bcourt\b|\bseize\b|take (your|the) (house|property|vehicle|gold)|"
     r"(tell|inform|call) your (family|office|employer|boss|neighbou?rs?|relatives)|blacklist|"
     r"come to your (house|home|office) (and|to) (collect|recover)|you will (go to|face) (jail|trouble)"),
    ("false-urgency", "medium", "Don't pressure with false urgency ('only today', 'last seat').",
     r"only today|today only|last (seat|chance|day)|offer (ends|valid) today|இன்று மட்டும்|सिर्फ़? आज"),
    ("tax-free", "medium", "Don't make tax claims that are not in the approved facts.",
     r"tax[- ]free|no tax|டாக்ஸ் இல்ல|टैक्स फ्री"),
]
COMPILED = [(rid, sev, why, re.compile(rx, re.I)) for rid, sev, why, rx in RULES]

MONEY = re.compile(
    r"(?:₹|rs\.?|inr|rupees?)\s*([\d,]+(?:\.\d+)?)\s*(lakhs?|lacs?|l\b|thousand|k\b|crores?)?|"
    r"([\d,]+(?:\.\d+)?)\s*(lakhs?|lacs?|thousand|rupees?|crores?|k\b)",
    re.I,
)
# Amounts said without a currency word: "5,000" (Indian or western grouping) or "5000 a month".
MONEY_BARE = re.compile(r"(?<![\d,.])\d{1,3}(?:,\d{2,3})+(?:\.\d+)?(?![\d,])|\b\d{3,7}(?=\s*(?:a|per|every|/)\s*month)", re.I)
PCT = re.compile(r"(\d+(?:\.\d+)?)\s*(?:%|percent|per cent|சதவீதம்|प्रतिशत)", re.I)
SCHEME_CODE = re.compile(r"\b(\d{1,2})\s*[x×]\s*(\d{2})\b", re.I)
EXPLAIN = re.compile(r"\b(means?|worth|value|month|installment|instalment|pay|members?|years?)\b|மாதம்|महीन", re.I)
SAFE_PHRASES = [
    ("confirm-call-back", r"(confirm|check)\b.{0,40}\b(call|get back|ring)\b.{0,15}\b(back|you)|call you back|get back to you|"
                          r"உறுதி.{0,20}திரும்ப|कन्फर्म.{0,30}(वापस|कॉल)"),
    ("branch-visit", r"visit (the|our) branch|branch visit|come to (the|our) branch|கிளைக்கு|ब्रांच"),
    ("follow-up-time", r"\b(call|ring) you (on|at|tomorrow|this|next)\b|\bat \d{1,2}(:\d{2})?\s*(am|pm)?\b|நாளை|कल"),
]


def facts() -> dict:
    p = Path(settings.content_dir) / FACTS_FILE
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {"facts": [], "approved_numbers": []}


def scheme_codes() -> set[str]:
    return set((facts().get("scheme_codes") or {}).get("codes", []))


def _amount(num: str, unit: str | None) -> float:
    v = float(num.replace(",", ""))
    u = (unit or "").lower()
    if u.startswith("crore"):
        v *= 10_000_000
    elif u.startswith("lakh") or u.startswith("lac") or u == "l":
        v *= 100_000
    elif u in ("thousand", "k"):
        v *= 1000
    return v


def approved_numbers() -> set[float]:
    return {float(n) for n in facts().get("approved_numbers", [])}


def check(text: str) -> list[dict]:
    """Returns flags: {rule, severity, why, quote}."""
    flags: list[dict] = []
    for rid, sev, why, rx in COMPILED:
        m = rx.search(text)
        if m:
            flags.append({"rule": rid, "severity": sev, "why": why, "quote": m.group(0)})
    allowed = approved_numbers()
    for m in MONEY.finditer(text):
        num, unit = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(4))
        if unit and unit.lower().startswith("rupee"):
            unit = None
        try:
            v = _amount(num, unit)
        except ValueError:
            continue
        if v >= 100 and v not in allowed:
            flags.append({"rule": "unapproved-number", "severity": "medium", "quote": m.group(0).strip(),
                          "why": "This amount is not in the approved facts. Say: 'I will confirm that and call you back.'"})
    covered = [m.span() for m in MONEY.finditer(text)]
    for m in MONEY_BARE.finditer(text):
        if any(a <= m.start() < b for a, b in covered):
            continue
        v = float(m.group(0).replace(",", ""))
        if v >= 100 and v not in allowed:
            flags.append({"rule": "unapproved-number", "severity": "medium", "quote": m.group(0),
                          "why": "This amount is not in the approved facts. Say: 'I will confirm that and call you back.'"})
    for m in PCT.finditer(text):
        v = float(m.group(1))
        if v == 100 and any(f["rule"] == "no-risk" for f in flags):
            continue  # "100% safe" is already flagged as a no-risk promise
        if v not in allowed:
            flags.append({"rule": "unapproved-number", "severity": "medium", "quote": m.group(0),
                          "why": "This percentage is not in the approved facts."})
    codes = scheme_codes()
    for sent in re.split(r"(?<=[.!?।])\s+", text):
        for m in SCHEME_CODE.finditer(sent):
            code = f"{m.group(1)}x{m.group(2)}"
            if code not in codes:
                flags.append({"rule": "unknown-scheme", "severity": "medium", "quote": m.group(0),
                              "why": f"Scheme {code} is not one of the dispose-dialog codes ({', '.join(sorted(codes))})."})
            elif EXPLAIN.search(sent.replace(m.group(0), " ")) or MONEY.search(sent):
                flags.append({"rule": "scheme-explained", "severity": "high", "quote": sent.strip()[:120],
                              "why": "What scheme codes mean or are worth is not confirmed. Don't explain them; "
                                     "say you will confirm and call back."})
    seen, out = set(), []
    for fl in flags:
        key = (fl["rule"], fl["quote"].lower())
        if key not in seen:
            seen.add(key)
            out.append(fl)
    return out


def safe_phrases(text: str) -> list[str]:
    """Good, approved ways of handling questions (used by call scoring)."""
    return [pid for pid, rx in SAFE_PHRASES if re.search(rx, text, re.I)]


def correct_facts_mentioned(text: str) -> list[str]:
    """Approved figures stated (none until sir approves numbers) plus safe phrasings."""
    allowed = approved_numbers()
    hits = []
    for m in MONEY.finditer(text):
        num, unit = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(4))
        if unit and unit.lower().startswith("rupee"):
            unit = None
        try:
            if _amount(num, unit) in allowed:
                hits.append(m.group(0).strip())
        except ValueError:
            pass
    return hits + safe_phrases(text)

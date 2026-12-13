"""Compliance Guard: flags risky promises and numbers that are not in the approved scheme facts.

Rule-based on purpose (deterministic, explainable, works offline). Patterns cover English plus common
Tamil / Hindi phrasings and mixed speech. The phrase list is a DRAFT for Kodachadri's compliance owner
to review (docs/ASSUMPTIONS.md).
"""
from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path

from .config import settings

# (rule id, severity, explanation, regex). Matched case-insensitively against the agent's words.
RULES: list[tuple[str, str, str, str]] = [
    ("guaranteed-returns", "high", "Never promise guaranteed / fixed returns - dividends change every month.",
     r"guarant\w*\s+(return|profit|income|dividend|interest)|fixed\s+(return|profit|interest|income)|assured\s+(return|profit)|"
     r"உத்தரவாத\w*\s*(வருமான|லாப)|गारंटी\w*\s*(रिटर्न|मुनाफ|लाभ)|गारंटीड|पक्का\s*(रिटर्न|मुनाफ)"),
    ("no-risk", "high", "Never say '100% safe' or 'no risk'. Say the group is registered and receipts are given.",
     r"100\s*(%|percent|per cent)\s*(safe|secure|guarantee)|hundred percent (safe|secure)|no risk|zero risk|risk[- ]free|"
     r"completely safe|totally safe|நூறு சதவீதம் பாதுகாப்பு|ரிஸ்க் இல்ல|सौ प्रतिशत सुरक्षित|कोई (जोखिम|रिस्क) नहीं|100% सुरक्षित"),
    ("sure-win", "high", "Never promise when someone will win the auction - the auction decides.",
     r"(sure|surely|definitely|guarantee\w*)\s+(win|get)\s+(the\s+)?(auction|chit|prize|pot)|"
     r"(will|you'll)\s+(surely|definitely)\s+(win|get the (pot|money))|win (in|by) (the )?(first|second|2nd|next) month|"
     r"நிச்சயம்\s*ஏலம்|पक्का\s*(नीलामी|जीत)"),
    ("doubling", "high", "Never claim money doubles or quote a return percentage.",
     r"(money|amount|investment)\s+(will\s+)?(double|triple)|double your money|\d+\s*(%|percent)\s*(return|interest|profit)|"
     r"returns? of \d+|இரட்டிப்பு|डबल हो (जाएगा|जायेगा)|दोगुना"),
    ("otp-pin", "high", "Never ask for OTP, PIN, CVV or passwords.",
     r"\b(otp|pin(?!\s*code)|cvv|password|net ?banking (password|login))\b|ஓடிபி|ओटीपी|पिन बताइए|पासवर्ड"),
    ("personal-account", "high", "Never ask the customer to pay into a personal account or pay cash to you.",
     r"(my|personal)\s+(account|upi|gpay|phonepe|paytm)|pay (it )?(to )?me (directly|in cash)|give (the )?cash to me|"
     r"என் (அக்கவுண்ட்|கணக்கு)|मेरे (अकाउंट|खाते)"),
    ("false-urgency", "medium", "Don't pressure with false urgency ('only today', 'last seat').",
     r"only today|today only|last (seat|chance|day)|offer (ends|valid) today|இன்று மட்டும்|सिर्फ़? आज"),
    ("tax-free", "medium", "Don't make tax claims that are not in the approved facts.",
     r"tax[- ]free|no tax|டாக்ஸ் இல்ல|टैक्स फ्री"),
]
COMPILED = [(rid, sev, why, re.compile(rx, re.I)) for rid, sev, why, rx in RULES]

MONEY = re.compile(
    r"(?:₹|rs\.?|inr|rupees?)\s*([\d,]+(?:\.\d+)?)\s*(lakhs?|lacs?|thousand|k)?|"
    r"([\d,]+(?:\.\d+)?)\s*(lakhs?|lacs?|thousand|rupees?|k\b)",
    re.I,
)
PCT = re.compile(r"(\d+(?:\.\d+)?)\s*(?:%|percent|per cent|சதவீதம்|प्रतिशत)", re.I)
SCHEME_CODE = re.compile(r"\b(\d{1,2})\s*[x×]\s*(\d{2})\b", re.I)


@lru_cache(maxsize=1)
def facts() -> dict:
    p = Path(settings.content_dir) / "facts" / "schemes.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {"schemes": [], "company": {}}


def _amount(num: str, unit: str | None) -> float:
    v = float(num.replace(",", ""))
    u = (unit or "").lower()
    if u.startswith("lakh") or u.startswith("lac"):
        v *= 100_000
    elif u in ("thousand", "k"):
        v *= 1000
    return v


def allowed_numbers() -> tuple[set[float], set[float]]:
    f = facts()
    money: set[float] = set()
    for s in f.get("schemes", []):
        money |= {float(s["chit_value"]), float(s["installment"])}
    c = f.get("company", {})
    pcts = {float(c.get(k)) for k in ("foreman_commission_pct", "gst_on_commission_pct", "min_bid_pct", "max_bid_pct") if c.get(k) is not None}
    pcts |= {100.0}
    return money, pcts


def check(text: str) -> list[dict]:
    """Returns a list of flags: {rule, severity, why, quote}."""
    flags: list[dict] = []
    for rid, sev, why, rx in COMPILED:
        m = rx.search(text)
        if m:
            flags.append({"rule": rid, "severity": sev, "why": why, "quote": m.group(0)})
    money_ok, pct_ok = allowed_numbers()
    for m in MONEY.finditer(text):
        num, unit = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(4))
        if unit and unit.lower().startswith("rupee"):
            unit = None
        try:
            v = _amount(num, unit)
        except ValueError:
            continue
        if v >= 1000 and v not in money_ok:
            flags.append({"rule": "unapproved-number", "severity": "medium", "quote": m.group(0).strip(),
                          "why": "This amount is not in the approved scheme facts. Say: 'I will confirm that figure and call you back.'"})
    for m in PCT.finditer(text):
        v = float(m.group(1))
        lo, hi = facts().get("company", {}).get("min_bid_pct", 5), facts().get("company", {}).get("max_bid_pct", 40)
        if v not in pct_ok and not (lo <= v <= hi and re.search(r"bid|discount|ஏல|बोली", text, re.I)):
            flags.append({"rule": "unapproved-number", "severity": "medium", "quote": m.group(0),
                          "why": "This percentage is not in the approved scheme facts."})
    codes = {s["code"] for s in facts().get("schemes", [])}
    for m in SCHEME_CODE.finditer(text):
        code = f"{m.group(1)}x{m.group(2)}"
        if code not in codes:
            flags.append({"rule": "unknown-scheme", "severity": "medium", "quote": m.group(0),
                          "why": f"Scheme {code} is not in the approved list ({', '.join(sorted(codes))})."})
    # a real number but for the wrong scheme ("5x25 is 10,000 a month") - checked per sentence
    by_code = {s["code"]: s for s in facts().get("schemes", [])}
    for sent in re.split(r"(?<=[.!?।])\s+", text):
        found = {f"{m.group(1)}x{m.group(2)}" for m in SCHEME_CODE.finditer(sent)} & set(by_code)
        if len(found) != 1:
            continue
        s = by_code[found.pop()]
        for m in MONEY.finditer(sent):
            num, unit = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(4))
            if unit and unit.lower().startswith("rupee"):
                unit = None
            try:
                v = _amount(num, unit)
            except ValueError:
                continue
            if v in money_ok and v not in (s["chit_value"], s["installment"]):
                flags.append({"rule": "wrong-number", "severity": "high", "quote": sent.strip()[:120],
                              "why": f"For {s['code']} the approved figures are chit value ₹{s['chit_value']:,} and installment ₹{s['installment']:,}."})
    # de-duplicate identical quotes
    seen, out = set(), []
    for fl in flags:
        k = (fl["rule"], fl["quote"].lower())
        if k not in seen:
            seen.add(k)
            out.append(fl)
    return out


def correct_facts_mentioned(text: str) -> list[str]:
    """Approved numbers the agent stated correctly (used by call scoring)."""
    money_ok, _ = allowed_numbers()
    # a figure quoted for the wrong scheme is not a correct fact (no credit in scoring, no praise in the UI)
    wrong = [f["quote"].lower() for f in check(text) if f["rule"] == "wrong-number"]
    hits = []
    for m in MONEY.finditer(text):
        sent = next((s for s in re.split(r"(?<=[.!?।])\s+", text) if m.group(0) in s), "")
        if any(sent.strip()[:120].lower() == w for w in wrong):
            continue
        num, unit = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(4))
        if unit and unit.lower().startswith("rupee"):
            unit = None
        try:
            if _amount(num, unit) in money_ok:
                hits.append(m.group(0).strip())
        except ValueError:
            pass
    codes = {s["code"] for s in facts().get("schemes", [])}
    hits += [f"{m.group(1)}x{m.group(2)}" for m in SCHEME_CODE.finditer(text) if f"{m.group(1)}x{m.group(2)}" in codes]
    if re.search(r"5\s*(%|percent)\s*(foreman|commission)|commission (is|of) 5|commission.{0,20}5\s*(%|percent)", text, re.I):
        hits.append("5% commission")
    if re.search(r"registrar|registered|பதிவு|रजिस्ट", text, re.I):
        hits.append("registered with the Registrar of Chits")
    return hits

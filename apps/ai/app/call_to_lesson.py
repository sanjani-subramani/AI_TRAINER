"""Call-to-Lesson: a masked call transcript + its call record -> a DRAFT micro-lesson + a DRAFT practice-call customer.

Rule-based and offline (no LLM needed), so it never invents numbers: every number in the lesson is either quoted
from the transcript (and checked by the Compliance Guard) or absent. A human must approve both outputs.

Transcript format, one turn per line:   Agent: ...   /   Customer: ...
(also accepted: "A:", "C:", "Telecaller:", "Executive:", "Member:", "Caller:").
"""
from __future__ import annotations

import re

from . import compliance

AGENT = re.compile(r"^\s*(agent|a|telecaller|executive|exec|staff|me)\s*[:\-]\s*", re.I)
CUSTOMER = re.compile(r"^\s*(customer|c|member|caller|client|prospect)\s*[:\-]\s*", re.I)

# Masking - done again here even though the API masks first (defence in depth).
MASKS = [
    (re.compile(r"\b\d{4}\s?\d{4}\s?\d{4}\b"), "[AADHAAR]"),
    (re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b"), "[PAN]"),
    (re.compile(r"(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)"), "[PHONE]"),
    (re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.]+\b"), "[EMAIL]"),
    (re.compile(r"\b\d{9,18}\b"), "[ACCOUNT]"),
    (re.compile(r"\b(?i:my name is|this is|i am|i'm|naan|mera naam)\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)"), None),
]

OBJECTION_HINTS = re.compile(
    r"\b(safe|trust|cheat|fraud|risk|scam|guarantee|too (much|high|costly)|expensive|afford|charges?|commission|"
    r"busy|later|call back|not interested|already|other company|competition|why|how do i know|problem|complain|"
    r"refund|late|delay)\b|பாதுகாப்பு|நம்ப|அதிகம்|பிஸி|भरोसा|सुरक्षित|ज़्यादा|बिज़ी|बाद में", re.I)
GOOD_AGENT = {
    "greeting": re.compile(r"\b(good (morning|afternoon|evening)|hello|hi|namaste|vanakkam)\b|வணக்கம்|नमस्ते", re.I),
    "introduction": re.compile(r"\b(calling from|from kodachadri|kcpl|my name is|this is)\b", re.I),
    "confirms instead of guessing": re.compile(r"\b(confirm|check and (call|get back)|get back to you|exact details)\b", re.I),
    "asks about needs": re.compile(r"\b(how much|what amount|comfortable|budget|plan to|need|goal|purpose)\b.*\?", re.I),
    "empathy / apology": re.compile(r"\b(sorry|apologi[sz]e|understand|i hear you|that must)\b", re.I),
    "clear next step": re.compile(r"\b(call you|send|whatsapp|visit|branch|tomorrow|saturday|monday|follow[- ]?up|appointment)\b", re.I),
}


def mask(text: str) -> str:
    out = text
    for rx, rep in MASKS:
        if rep is None:
            out = rx.sub(lambda m: m.group(0)[: m.start(1) - m.start(0)] + "[NAME]", out)
        else:
            out = rx.sub(rep, out)
    return out


def parse(transcript: str) -> list[dict]:
    turns: list[dict] = []
    for raw in transcript.splitlines():
        line = raw.strip()
        if not line:
            continue
        if AGENT.match(line):
            turns.append({"who": "agent", "text": AGENT.sub("", line).strip()})
        elif CUSTOMER.match(line):
            turns.append({"who": "customer", "text": CUSTOMER.sub("", line).strip()})
        elif turns:  # continuation of the previous turn
            turns[-1]["text"] += " " + line
    return [t for t in turns if t["text"]]


GENERIC = {"about", "would", "there", "their", "which", "these", "think", "really", "could", "should", "because", "money",
           "every", "understand", "chits", "chit", "payment", "sorry", "don't", "worry", "sure", "please", "company", "kodachadri"}
FALLBACK_RESOLVE = ["confirm", "call you back", "branch", "visit", "understand", "what time", "comfortable"]
OUTCOME_LABEL = {"CONNECTED_INTERESTED": "Connected - Interested", "CONNECTED_NOT_INTERESTED": "Connected - Not Interested",
                 "RNR": "RNR (Ring No Response)", "FOLLOW_UP": "Call Back / Follow Up Required",
                 "WRONG_NUMBER": "Wrong Number", "LINE_BUSY": "Line Busy"}
CALL_FIELDS = ("callDirection", "callStatus", "durationSeconds", "recordingStatus", "startTime")


def _slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:40] or "call"


def _keywords(text: str) -> list[str]:
    words = [w for w in re.findall(r"[a-zA-Z]{5,}", text.lower()) if w not in GENERIC]
    seen: list[str] = []
    for w in words:
        if w not in seen:
            seen.append(w)
    return seen[:5] or FALLBACK_RESOLVE


def generate(transcript: str, title: str = "", outcome: str = "", call: dict | None = None) -> dict:
    turns = parse(mask(transcript))
    if len([t for t in turns if t["who"] == "agent"]) < 2 or len([t for t in turns if t["who"] == "customer"]) < 2:
        raise ValueError("Need at least 2 agent and 2 customer lines, each starting with 'Agent:' or 'Customer:'.")
    agent_text = " ".join(t["text"] for t in turns if t["who"] == "agent")
    flags = compliance.check(agent_text)
    title = title.strip() or "Lesson from a real call"
    slug = "c2l-" + _slug(title)
    outcome = (outcome or "").strip().upper()
    outcome_label = OUTCOME_LABEL.get(outcome, outcome)
    call = {k: v for k, v in (call or {}).items() if k in CALL_FIELDS and v not in (None, "")}

    # objections = customer lines that push back, each paired with the agent's next reply
    objections = []
    for i, t in enumerate(turns):
        if t["who"] == "customer" and OBJECTION_HINTS.search(t["text"]):
            reply = next((x["text"] for x in turns[i + 1:] if x["who"] == "agent"), "")
            reply_flags = compliance.check(reply) if reply else []
            objections.append({"said": t["text"], "reply": reply, "reply_ok": bool(reply) and not reply_flags})
    objections = objections[:4]
    good = [name for name, rx in GOOD_AGENT.items() if rx.search(agent_text)]
    missing = [name for name in GOOD_AGENT if name not in good]

    # ---------------------------------------------------------- lesson (Markdown)
    md = [
        "---", f"id: {slug}", f"title: {title}", "topic: objection-handling", "order: 900", "minutes: 2",
        "source: call-to-lesson (masked real call)", "---",
        "<!-- DRAFT generated by Call-to-Lesson from a masked transcript. An admin must review and approve it. -->",
        f"# {title}", "",
        "This lesson comes from a real call. Names, phone numbers, Aadhaar, PAN, emails and account numbers are masked.", "",
    ]
    if call or outcome:
        md += ["## The call", "", "| Field | Value |", "| --- | --- |"]
        md += [f"| {k} | {v} |" for k, v in call.items()]
        if outcome:
            md.append(f"| Disposition saved | {outcome_label} |")
        md.append("")
    md += ["## What the customer worried about", ""]
    if objections:
        md += ["| Customer said | What the agent replied | Good reply? |", "| --- | --- | --- |"]
        for o in objections:
            md.append(f"| \"{o['said'][:140]}\" | \"{(o['reply'] or '(no reply)')[:160]}\" | {'Yes' if o['reply_ok'] else 'Needs work'} |")
    else:
        md.append("No clear objection in this call.")
    md += ["", "## What went well", ""]
    md += [f"- {g.capitalize()}" for g in good] or ["- (nothing stood out - use this call as a 'what not to do' example)"]
    md += ["", "## What to do better", ""]
    md += [f"- Remember the **{x}** step." for x in missing] or ["- Nothing missing from the basic call steps."]
    if flags:
        md += ["", "## Compliance - never say this", ""]
        md += [f"- \"{f['quote']}\" – {f['why']}" for f in flags]
    md += ["", "> No scheme amounts are approved yet: never quote a figure. Say you will confirm the details and call back.", ""]
    lesson_md = "\n".join(md)

    # ---------------------------------------------------------- roleplay scenario (persona YAML structure, English only)
    first_customer = next(t["text"] for t in turns if t["who"] == "customer")
    persona = {
        "id": slug,
        "name": title[:40],
        "difficulty": "medium" if len(objections) <= 2 else "hard",
        "summary": f"Customer from a real call. Main worries: {', '.join(o['said'][:50] for o in objections[:2]) or 'none recorded'}.",
        "trainee_goal": "Handle the same worries better than the original call, with correct facts and a clear next step.",
        "expected_disposition": {"accepted": ["FOLLOW_UP", "CONNECTED_INTERESTED"],
                                 "not_accepted": ["FOLLOW_UP", "CONNECTED_NOT_INTERESTED"], "interest_level": ["WARM", "HOT"]},
        "system_prompt": ("You are the customer from this call. Raise the same worries. Never mention numbers. "
                          "Reply in 1-2 short sentences."),
        "opening": {"en": first_customer[:160]},
        "need": {"en": next((t["text"][:160] for t in turns if t["who"] == "customer" and t["text"] != first_customer), "Tell me more.")},
        "objections": [
            {"id": f"o{k + 1}", "say": {"en": o["said"][:160]}, "push": {"en": "You didn't really answer that."},
             "resolved_by": _keywords(o["reply"]) if o["reply_ok"] else FALLBACK_RESOLVE}
            for k, o in enumerate(objections)
        ] or [{"id": "o1", "say": {"en": "Why should I trust you?"}, "push": {"en": "Still not sure."},
               "resolved_by": FALLBACK_RESOLVE}],
        "convinced": {"en": "Okay, that makes sense."},
        "ask_next": {"en": "So what happens next?"},
        "accept": {"en": "Fine, confirm the details and call me back."},
        "confused": {"en": "Sorry, who is calling?"},
        "risky_reaction": {"en": "That sounds too good to be true."},
        "hangup": {"en": "No, I'm not interested. Bye."},
        "patience": 4,
    }
    return {"slug": slug, "lesson_md": lesson_md, "call": call, "outcome": outcome, "persona": persona, "flags": flags, "turns": len(turns),
            "objections": objections, "good": good, "missing": missing, "masked_transcript": "\n".join(
                f"{'Agent' if t['who'] == 'agent' else 'Customer'}: {t['text']}" for t in turns)}

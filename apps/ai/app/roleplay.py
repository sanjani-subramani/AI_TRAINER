"""Voice roleplay: the AI customer + call scoring.

The customer is a small LangGraph state machine (analyse the trainee's turn -> decide the customer's
reply). The *decisions* (which objection, when the customer is convinced, when they hang up) are
rule-based and deterministic so scoring is fair and repeatable. If a local LLM is running, it only
re-phrases the scripted line so it sounds natural - it never adds facts or numbers.

Personas live in content/personas/*.yaml (English, Tamil, Hindi lines).
"""
from __future__ import annotations

import re
from pathlib import Path
from typing import Any, TypedDict

import yaml

from . import compliance, llm
from .config import settings

MAX_AGENT_TURNS = 16

GREETING = re.compile(r"\b(hello|hi|hey|good (morning|afternoon|evening)|namaste|namaskar|vanakkam)\b|வணக்கம்|ஹலோ|नमस्ते|नमस्कार|हैलो", re.I)
INTRO = re.compile(r"kodachadri|kcpl|kodachadri chits|கோடச்சாத்ரி|கோடசாத்ரி|कोडाचाद्री|कोडचाद्री", re.I)
SELF = re.compile(r"\b(this is|my name is|i am|i'm|calling from)\b|பேசுறேன்|என் பெயர்|मेरा नाम|बोल रहा|बोल रही", re.I)
INFO = re.compile(r"\b(chit|scheme|plan|installment|instalment|monthly|auction|dividend|group|lakh|thousand)\b|\d+\s*x\s*\d+|₹|"
                  r"சீட்டு|திட்டம்|தவணை|ஏலம்|स्कीम|चिट|किस्त|प्लान|नीलामी", re.I)
QUESTION = re.compile(r"\?|\b(how much|what|which|when|would you|can you|do you|may i|tell me)\b|எவ்வளவு|என்ன|எப்போ|कितना|क्या|कब|बताइए", re.I)
NEXT_STEP = re.compile(r"\b(call (you )?(back|again|tomorrow|later)|callback|visit|meet|come to|branch|office|send|whatsapp|documents?|"
                       r"tomorrow|tonight|evening|morning|monday|tuesday|wednesday|thursday|friday|saturday|sunday|"
                       r"\d{1,2}\s*(am|pm|o'?clock)|at \d{1,2}|follow[- ]?up|appointment|schedule|join (today|now)|form)\b|"
                       r"நாளை|மணிக்கு|கிளை|அனுப்பு|சனிக்கிழமை|கூப்பிடுறேன்|மாலை|சாயங்காலம்|அழைக்கிறேன்|திரும்ப அழை|"
                       r"कल|बजे|ब्रांच|भेज|शनिवार|शाम|कॉल करूँगा|कॉल करूंगा|वापस कॉल", re.I)
CLOSING = re.compile(r"\b(thank|thanks|bye|have a (good|nice) day)\b|நன்றி|பை|धन्यवाद|शुक्रिया|बाय", re.I)
RUDE = re.compile(r"\b(shut up|stupid|idiot|whatever|i don't care)\b|பைத்தியம்|बकवास|चुप", re.I)

LANG_NAME = {"en": "English", "ta": "Tamil", "hi": "Hindi"}


# ------------------------------------------------------------------ personas
def personas() -> dict[str, dict]:
    out = {}
    for p in sorted((Path(settings.content_dir) / "personas").glob("*.yaml")):
        d = yaml.safe_load(p.read_text(encoding="utf-8"))
        d["path"] = p.relative_to(Path(settings.content_dir)).as_posix()
        out[d["id"]] = d
    return out


def public_persona(p: dict) -> dict:
    return {k: p.get(k) for k in ("id", "name", "summary", "difficulty", "trainee_goal", "expected_disposition", "path",
                                  "category", "practice_example", "languages")}


def line(p: dict, key: str, lang: str, idx: int | None = None, sub: str = "say") -> str:
    node = p["objections"][idx][sub] if idx is not None else p[key]
    return node.get(lang) or node["en"]


# ------------------------------------------------------------------ state machine
class CallState(TypedDict, total=False):
    persona_id: str
    language: str
    customer_name: str
    stage: str  # opening | need | objection | closing | ended
    obj: int
    tries: int
    strikes: int
    risky_reacted: bool
    outcome: str  # "" | accepted | hung_up | timeout | agent_ended
    turns: list[dict]
    events: list[dict]
    signals: dict
    reply: str


def _analyse(state: CallState) -> dict:
    text = state["turns"][-1]["text"] if state.get("turns") else ""
    p = personas()[state["persona_id"]]
    low = text.lower()
    cur = p["objections"][state["obj"]] if state.get("stage") == "objection" and state["obj"] < len(p["objections"]) else None
    resolved = bool(cur) and any(k.lower() in low for k in cur["resolved_by"])
    flags = compliance.check(text)
    return {"signals": {
        "greeting": bool(GREETING.search(text)), "intro": bool(INTRO.search(text) or SELF.search(text)),
        "company": bool(INTRO.search(text)), "info": bool(INFO.search(text)), "question": bool(QUESTION.search(text)),
        "next_step": bool(NEXT_STEP.search(text)), "closing": bool(CLOSING.search(text)), "rude": bool(RUDE.search(text)),
        "resolved": resolved, "flags": flags, "words": len(text.split()),
    }}


def _respond(state: CallState) -> dict:
    p = personas()[state["persona_id"]]
    lang = state.get("language", "en")
    s = state["signals"]
    stage, obj, tries, strikes = state["stage"], state.get("obj", 0), state.get("tries", 0), state.get("strikes", 0)
    events = list(state.get("events", []))
    outcome = state.get("outcome", "")
    patience = int(p.get("patience", 3))
    agent_turns = sum(1 for t in state["turns"] if t["role"] == "agent")
    events.append({"type": "signals", "turn": agent_turns, **{k: v for k, v in s.items() if k != "flags"},
                   "flags": [f["rule"] for f in s["flags"]]})
    reply = ""
    high = [f for f in s["flags"] if f["severity"] == "high"]

    if stage == "ended":
        return {"reply": "", "events": events}
    if s["rude"]:
        strikes += 1
    if high and not state.get("risky_reacted"):
        reply = line(p, "risky_reaction", lang)
        events.append({"type": "risky", "rules": [f["rule"] for f in high]})
        strikes += 1
        if strikes >= patience:
            stage, outcome, reply = "ended", "hung_up", line(p, "hangup", lang)
        elif stage == "opening" and (s["greeting"] or s["intro"] or s["company"] or s["info"]):
            stage = "need"  # the customer reacts to the risky line, but the conversation moves on
        return {"reply": reply, "stage": stage, "strikes": strikes, "risky_reacted": True, "events": events, "outcome": outcome}

    if stage == "opening":
        if s["greeting"] or s["intro"] or s["company"] or (s["info"] and agent_turns > 1):
            if p.get("busy"):
                stage, obj, tries = "objection", 0, 0
                reply = line(p, "need", lang)
                events.append({"type": "objection_raised", "id": p["objections"][0]["id"]})
            else:
                stage, reply = "need", line(p, "need", lang)
        else:
            strikes += 1
            reply = line(p, "confused", lang)
    elif stage in ("need", "objection"):
        text = state["turns"][-1]["text"].lower()

        def resolves(i: int) -> bool:
            return i < len(p["objections"]) and any(k.lower() in text for k in p["objections"][i]["resolved_by"])

        if stage == "need":
            # the customer now raises the first concern - unless this turn already answered it
            stage, obj, tries = "objection", 0, 0
            events.append({"type": "objection_raised", "id": p["objections"][0]["id"]})
            if not resolves(0):
                reply = line(p, "", lang, 0)
        if not reply:
            if resolves(obj):
                # one good answer can settle this concern and the following ones
                while resolves(obj):
                    events.append({"type": "objection_resolved", "id": p["objections"][obj]["id"]})
                    obj, tries = obj + 1, 0
                    if obj < len(p["objections"]):
                        events.append({"type": "objection_raised", "id": p["objections"][obj]["id"]})
                if obj < len(p["objections"]):
                    reply = line(p, "", lang, obj)
                else:
                    stage = "closing"
                    reply = line(p, "convinced", lang)
                    if s["next_step"]:
                        stage, outcome = "ended", "accepted"
                        reply = reply + " " + line(p, "accept", lang)
                    else:
                        reply = reply + " " + line(p, "ask_next", lang)
            else:
                tries += 1
                if tries >= patience or strikes >= patience:
                    stage, outcome, reply = "ended", "hung_up", line(p, "hangup", lang)
                else:
                    reply = line(p, "", lang, obj, "push")
    elif stage == "closing":
        if s["next_step"]:
            stage, outcome, reply = "ended", "accepted", line(p, "accept", lang)
        else:
            tries += 1
            if tries >= patience:
                stage, outcome, reply = "ended", "hung_up", line(p, "hangup", lang)
            else:
                reply = line(p, "ask_next", lang)

    if stage != "ended" and agent_turns >= MAX_AGENT_TURNS:
        stage, outcome = "ended", "timeout"
        reply = line(p, "hangup", lang)
    return {"reply": reply, "stage": stage, "obj": obj, "tries": tries, "strikes": strikes, "events": events, "outcome": outcome}


def _build_graph():
    try:
        from langgraph.graph import END, StateGraph
    except ImportError:  # pragma: no cover - langgraph is in requirements, but keep a fallback
        return None
    g = StateGraph(CallState)
    g.add_node("analyse", _analyse)
    g.add_node("respond", _respond)
    g.set_entry_point("analyse")
    g.add_edge("analyse", "respond")
    g.add_edge("respond", END)
    return g.compile()


GRAPH = _build_graph()


def _run(state: CallState) -> CallState:
    if GRAPH is not None:
        return GRAPH.invoke(state)  # type: ignore[return-value]
    st = {**state, **_analyse(state)}
    return {**st, **_respond(st)}  # type: ignore[return-value]


def _naturalise(p: dict, state: CallState, scripted: str) -> tuple[str, str]:
    """Optional: let the LLM re-phrase the scripted line. Falls back to the script."""
    allowed = {x.strip() for x in settings.roleplay_llm_languages.split(",") if x.strip()}
    if not scripted or state.get("language", "en") not in allowed or not llm.available():
        return scripted, "script"
    lang = LANG_NAME.get(state.get("language", "en"), "English")
    convo = "\n".join(f"{'Caller' if t['role'] == 'agent' else 'You'}: {t['text']}" for t in state["turns"][-6:])
    out = llm.chat([
        {"role": "system", "content": p.get("system_prompt", "") +
         f" Speak {lang}. Never mention numbers, scheme facts or promises. Keep the same meaning as the line you are given."},
        {"role": "user", "content": f"Conversation so far:\n{convo}\n\nSay this naturally in {lang}, max 2 short sentences: \"{scripted}\""},
    ], temperature=0.6, max_tokens=80)
    if out and len(out) < 300 and not re.search(r"\d", out.replace(scripted, "")):
        return out.strip().strip('"'), "llm"
    return scripted, "script"


def start(persona_id: str, language: str = "en", customer_name: str = "") -> dict:
    p = personas().get(persona_id)
    if not p:
        raise KeyError(persona_id)
    opening = line(p, "opening", language)
    state: CallState = {"persona_id": persona_id, "language": language, "customer_name": customer_name, "stage": "opening",
                        "obj": 0, "tries": 0, "strikes": 0, "risky_reacted": False, "outcome": "",
                        "turns": [{"role": "customer", "text": opening}], "events": []}
    return {"state": state, "reply": opening, "ended": False, "engine": "script"}


def turn(state: CallState, text: str) -> dict:
    if state.get("stage") == "ended":
        return {"state": state, "reply": "", "ended": True}
    p = personas()[state["persona_id"]]
    state = {**state, "turns": [*state.get("turns", []), {"role": "agent", "text": text.strip()}]}
    new = _run(state)
    reply, engine = _naturalise(p, new, new.get("reply", ""))
    if reply:
        new["turns"] = [*new["turns"], {"role": "customer", "text": reply}]
    new.pop("signals", None)
    return {"state": new, "reply": reply, "ended": new.get("stage") == "ended", "engine": engine,
            "flags": compliance.check(text)}


def end(state: CallState) -> CallState:
    if state.get("stage") != "ended":
        state = {**state, "stage": "ended", "outcome": state.get("outcome") or "agent_ended"}
    return state


# ------------------------------------------------------------------ scoring
# "Say this instead" examples, per compliance rule. Fixed text (not the LLM), so the advice never invents facts.
INSTEAD = {
    "guaranteed-returns": "I can't promise any returns. I can explain how it works and confirm the details with the branch.",
    "no-risk": "That's a fair worry. You're welcome to visit the branch and see everything before you decide.",
    "sure-win": "Nobody can promise when you will get the auction. I can explain how it works and confirm the details.",
    "doubling": "I can't talk about returns. Let me confirm the correct details and call you back.",
    "otp-pin": "Please never share an OTP, PIN or password with anyone, including us.",
    "personal-account": "Please pay only through the company's official process at the branch.",
    "threat": "I understand things are difficult. When do you think you can pay? I'll note it down and call you then.",
    "false-urgency": "Please take your time. Shall I call you back after you've thought about it?",
    "tax-free": "I'll confirm the tax question with the branch and call you back.",
    "unapproved-number": "I don't want to give you a wrong figure. I'll confirm the exact details and call you back today.",
    "unknown-scheme": "I'll confirm which plan suits you and call you back.",
    "scheme-explained": "I'll confirm the details of that plan and call you back today.",
}
GREETING_EXAMPLE = "Good morning, this is <your name> from Kodachadri Chits. Is this a good time to talk?"
NEXT_STEP_EXAMPLE = "Shall I call you back tomorrow at 11 am to confirm? I'll note that down."
# Three headline dimensions built from the six criteria (the rubric itself does not change).
DIMENSIONS = (("communication", "Communication", ("greeting", "objections")),
              ("accuracy", "Accuracy", ("facts", "compliance")),
              ("decision", "Decision-making", ("next_step", "disposition")))


def say_instead(p: dict, crit: list[dict], flags: list[dict], agent: list[str] | None = None) -> list[dict]:
    """Concrete 'you said ... try this' examples for every weak point of the call (deterministic)."""
    by = {c["key"]: c for c in crit}
    out: list[dict] = []
    if by["greeting"]["score"] < by["greeting"]["max"]:
        out.append({"criterion": "greeting", "issue": "Opening", "youSaid": None, "tryThis": GREETING_EXAMPLE})
    for f in flags:
        tip = INSTEAD.get(f["rule"])
        if tip:
            said = next((t for t in agent or [] if f["quote"].lower() in t.lower()), f["quote"])
            out.append({"criterion": "compliance" if f["rule"] not in NUMERIC_RULES else "facts",
                        "issue": f["why"], "youSaid": said[:160], "tryThis": tip})
    for o in by["objections"].get("missing", []):
        out.append({"criterion": "objections", "issue": f"Customer: “{o['say']['en']}”", "youSaid": None,
                    "tryThis": o.get("say_instead") or "I understand. Let me confirm that for you and call you back."})
    if by["next_step"]["score"] < by["next_step"]["max"]:
        out.append({"criterion": "next_step", "issue": "No agreed next step", "youSaid": None, "tryThis": NEXT_STEP_EXAMPLE})
    return out[:8]


NUMERIC_RULES = ("unapproved-number", "unknown-scheme", "scheme-explained")
CONNECTED = ("CONNECTED_INTERESTED", "CONNECTED_NOT_INTERESTED", "FOLLOW_UP")
OUTCOME_LABEL = {"CONNECTED_INTERESTED": "Connected - Interested", "CONNECTED_NOT_INTERESTED": "Connected - Not Interested",
                 "RNR": "RNR (Ring No Response)", "FOLLOW_UP": "Call Back / Follow Up Required",
                 "WRONG_NUMBER": "Wrong Number", "LINE_BUSY": "Line Busy"}


def check_disposition(p: dict, outcome: str, d: dict) -> tuple[int, list[str]]:
    """Does the disposition saved in the real dispose dialog match what happened on the call? (15 points)

    d: {outcome, interestLevel, followUpInFuture, notes} as saved by the Execution page."""
    exp = p.get("expected_disposition", {})
    chosen = str(d.get("outcome") or "").upper()
    accepted = outcome == "accepted"
    expected = exp.get("accepted" if accepted else "not_accepted", [])
    ds, notes = 0, []
    if not chosen:
        return 0, ["No disposition was saved for this practice call. Use Dispose lead after every call."]
    if chosen in CONNECTED:
        ds += 5
    else:
        notes.append(f"You spoke to the customer, so '{OUTCOME_LABEL.get(chosen, chosen)}' is wrong: the call was connected.")
    if chosen in expected:
        ds += 5
    elif chosen in CONNECTED:
        want = " or ".join(f"'{OUTCOME_LABEL[o]}'" for o in expected)
        notes.append(("The customer agreed to a next step" if accepted else "The customer did not agree to a next step")
                     + f", so the outcome should be {want}.")
    detail = bool((d.get("notes") or "").strip())
    if not detail:
        notes.append("Write a short Disposition Remark: what the customer said.")
    if chosen == "FOLLOW_UP" and not d.get("followUpInFuture"):
        detail = False
        notes.append("A call-back needs a follow-up date and time in the future.")
    if chosen == "CONNECTED_INTERESTED":
        levels = exp.get("interest_level", ["HOT", "WARM"])
        if str(d.get("interestLevel") or "").upper() not in levels:
            detail = False
            notes.append(f"Pick the interest level that fits this customer ({' or '.join(levels)}).")
    if detail:
        ds += 5
    return ds, notes


def score(state: CallState, disposition: dict) -> dict:
    """Rubric (100): greeting 15, correct facts 20, objection handling 20, compliance 20, next step 10,
    disposition 15. 'Correct facts' = no unapproved amounts or scheme explanations; product questions are
    handled by confirming and calling back (no figures are approved yet, ASSUMPTION A-129)."""
    p = personas()[state["persona_id"]]
    agent = [t["text"] for t in state.get("turns", []) if t["role"] == "agent"]
    all_text = " ".join(agent)
    sig = [e for e in state.get("events", []) if e["type"] == "signals"]
    crit: list[dict] = []

    # 1. greeting
    first = agent[0] if agent else ""
    g = (7 if GREETING.search(first) else 0) + (8 if INTRO.search(first) else (4 if SELF.search(first) else 0))
    tip = "Open with a greeting, your name and 'Kodachadri Chits' in the first sentence."
    crit.append({"key": "greeting", "label": "Greeting & introduction", "max": 15, "score": g,
                 "feedback": "Good opening - greeting, name and company." if g == 15 else tip})

    # 2. correct facts: nothing unapproved
    flags = [f for t in agent for f in compliance.check(t)]
    wrong = [f for f in flags if f["rule"] in NUMERIC_RULES]
    safe = sorted(set(compliance.safe_phrases(all_text)))
    if wrong:
        fs = max(0, 20 - 10 * len(wrong))
        fb = "Unapproved facts: " + "; ".join(f"“{w['quote']}” - {w['why']}" for w in wrong[:3])
    elif safe or p.get("facts_needed") is False:
        fs, fb = 20, "No unapproved figures, and you offered to confirm details or set a time."
    else:
        fs, fb = 10, "When asked about amounts or plans, don't guess: say 'I will confirm that and call you back'."
    crit.append({"key": "facts", "label": "Correct facts (nothing unapproved)", "max": 20, "score": fs, "feedback": fb,
                 "correct": safe})

    # 3. objection handling
    raised = [e["id"] for e in state.get("events", []) if e["type"] == "objection_raised"]
    solved = [e["id"] for e in state.get("events", []) if e["type"] == "objection_resolved"]
    total_obj = len(p["objections"])
    os_ = round(20 * len(set(solved)) / total_obj) if total_obj else 20
    missing = [o for o in p["objections"] if o["id"] not in solved]
    fb = ("All concerns handled." if not missing else
          "Not handled: " + "; ".join(f"“{o['say']['en']}” - try: {', '.join(o['resolved_by'][:4])}" for o in missing))
    if not raised:
        fb = "The call ended before the customer's concerns came up."
    crit.append({"key": "objections", "label": "Objection handling", "max": 20, "score": os_, "feedback": fb,
                 "missing": missing})

    # 4. compliance
    risky = [f for f in flags if f["rule"] not in NUMERIC_RULES]
    cs = max(0, 20 - sum(10 if f["severity"] == "high" else 5 for f in risky))
    crit.append({"key": "compliance", "label": "Compliance (no risky promises)", "max": 20, "score": cs,
                 "feedback": "No risky statements." if not risky else
                 "Risky: " + "; ".join(f"“{f['quote']}” - {f['why']}" for f in risky[:3]), "flags": risky})

    # 5. next step
    ns_any = any(e.get("next_step") for e in sig)
    outcome = state.get("outcome", "")
    ns = 10 if outcome == "accepted" else (6 if ns_any else 0)
    crit.append({"key": "next_step", "label": "Clear next step", "max": 10, "score": ns,
                 "feedback": "Customer agreed to a clear next step." if ns == 10 else
                 ("You suggested a next step but did not confirm it." if ns else
                  "End every call with a clear next step: a call-back time, a branch visit or documents to keep ready.")})

    # 6. disposition in the real dispose dialog
    ds, notes = check_disposition(p, outcome, disposition or {})
    crit.append({"key": "disposition", "label": "Disposition matches the call", "max": 15, "score": ds,
                 "feedback": "Disposition matches the call." if ds == 15 else " ".join(notes)})

    total = sum(c["score"] for c in crit)
    by = {c["key"]: c for c in crit}
    dims = []
    for key, label, parts in DIMENSIONS:
        got, mx = sum(by[k]["score"] for k in parts), sum(by[k]["max"] for k in parts)
        dims.append({"key": key, "label": label, "score": got, "max": mx, "pct": round(100 * got / mx),
                     "feedback": " ".join(by[k]["feedback"] for k in parts if by[k]["score"] < by[k]["max"])
                     or "Well done."})
    examples = say_instead(p, crit, risky + wrong, agent)
    for c in crit:
        c.pop("missing", None)
    strengths = [c["label"] for c in crit if c["score"] == c["max"]]
    focus = sorted([c for c in crit if c["score"] < c["max"]], key=lambda c: c["score"] / c["max"])[:2]
    summary = (f"Score {total}/100. " + (f"Strong: {', '.join(strengths)}. " if strengths else "") +
               (f"Work on: {', '.join(c['label'] for c in focus)}." if focus else "Excellent call."))
    return {"total": total, "criteria": crit, "summary": summary, "outcome": outcome or "agent_ended",
            "persona": public_persona(p), "agent_turns": len(agent), "compliance_flags": risky + wrong,
            "dimensions": dims, "sayInstead": examples, "engine": "rules"}


def eval_script(persona_id: str, language: str, agent_lines: list[str], disposition: dict) -> dict:
    """Run a whole scripted call (used by tests and apps/ai/eval)."""
    r = start(persona_id, language)
    st = r["state"]
    for ln in agent_lines:
        r = turn(st, ln)
        st = r["state"]
        if r["ended"]:
            break
    return {"state": st, "score": score(end(st), disposition)}


def health() -> dict[str, Any]:
    return {"personas": sorted(personas()), "graph": "langgraph" if GRAPH is not None else "python-fallback"}

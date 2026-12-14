"""AI Trainer workspace (clone only, prefix /trainer): home screen, guided missions with live checkmarks, the
docked coach that watches the trainee's sandbox, the Voice Tutor, the trainer-only payment exercise, the
diagnostic assessment and the exportable progress report.

Everything that decides right or wrong here is deterministic code. The small local model is only used by the AI
service to phrase Tutor answers and customer lines; every response says which engine produced it.
"""
from __future__ import annotations

import csv
import io
import re
from datetime import date, datetime, timedelta

import yaml
from fastapi import APIRouter, Body, Depends, File, Form, Query, UploadFile
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.auth import require_login
from ..core.context import LoginContext
from ..core.errors import AuthorizationError, BadRequest, NotFound, ok
from ..core.serialize import aware, now_utc
from ..db import get_db
from ..models import AnswerLog, RoleplaySession, TaskAttempt
from ..services.trainer import ai_client, content, readiness, watch
from .trainer import _can_view_trainee, _login, _practice_role, _public_q, _retest_questions, _task_out

router = APIRouter(prefix="/trainer", tags=["AI Trainer workspace (clone only)"])

PRACTICE_LABEL = "Practice example - needs confirmation"
TOPIC_LABELS = {
    "lead-lifecycle": "Lead statuses", "campaign-import": "Campaigns & import", "assignment": "Assigning leads",
    "dispose-flow": "Calls & dispositions", "status-moves": "Moving leads", "activity-log": "Activity log",
    "roles-permissions": "Roles & permissions", "member-kyc": "Members & KYC", "compliance": "Compliance",
    "scheme-codes": "Scheme codes", "call-etiquette": "Call etiquette", "objection-handling": "Objections",
    "crm-basics": "CRM basics", "collections": "Collections", "overdue": "Overdue payments",
    "auctions": "Auctions", "payments": "Payments",
}


def _label(topic: str) -> str:
    return TOPIC_LABELS.get(topic, topic.replace("-", " ").capitalize())


def _practice_topics() -> set[str]:
    return {q["topic"] for q in content.all_questions() if q.get("practice_example")}


def _writable(ctx: LoginContext) -> None:
    if ctx.viewing_other:
        raise AuthorizationError("Viewing a trainee's practice data is read-only")


# ------------------------------------------------------------------ home
def _lesson_for(topic: str) -> str | None:
    return next((x["id"] for x in content.lessons() if x.get("topic") == topic), None)


def _recommend(r: dict, tasks: list[dict], practice_role: str) -> dict:
    """One clear next step, in a fixed order: diagnostic first, then risky mistakes, then missions, then calls."""
    if r["quiz"]["answers"] == 0:
        return {"kind": "assessment", "title": "Take the 5-minute check-up",
                "why": "It finds what you already know, so your training skips the easy parts.", "action": "diagnostic"}
    risky = [t for t in r["weakTopics"] if t["risky"] and t["confidentWrong"] and not t.get("practice")]
    if risky:
        t = risky[0]
        return {"kind": "lesson", "title": f"Fix a risky mistake: {_label(t['topic'])}",
                "why": "You answered a compliance question confidently but wrongly. Let's fix that first.",
                "topic": t["topic"], "lessonId": _lesson_for(t["topic"])}
    started = [t for t in tasks if t["status"] in ("started", "failed")]
    todo = started or [t for t in tasks if t["status"] != "passed"]
    if todo:
        t = todo[0]
        return {"kind": "mission", "title": f"Mission {t['order']}: {t['title']}",
                "why": "Continue where you left off." if started else "Practise it on the real screens while I watch.",
                "missionId": t["id"], "needsRole": t["practiceRole"] if t["practiceRole"] != practice_role else None}
    if r["roleplay"]["personas"] < readiness.ROLEPLAY_PERSONAS or r["roleplay"]["avg"] < readiness.ROLEPLAY_OK:
        return {"kind": "roleplay", "title": "Practise a customer call",
                "why": f"Score {readiness.ROLEPLAY_OK}+ with {readiness.ROLEPLAY_PERSONAS} different customers."}
    weak = [t for t in r["weakTopics"] if not t.get("practice")]
    if weak:
        return {"kind": "lesson", "title": f"Strengthen {_label(weak[0]['topic'])}",
                "why": "A short lesson, then a 2-question retest.", "topic": weak[0]["topic"],
                "lessonId": _lesson_for(weak[0]["topic"])}
    return {"kind": "done", "title": "You're ready for sign-off",
            "why": "Ask your supervisor to review your progress report."}


@router.get("/home")
def home(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    login = _login(db, ctx)
    r = readiness.compute(db, login)
    attempts = {a.task_id: a for a in db.scalars(select(TaskAttempt).where(TaskAttempt.user_name == login.user_name))}
    tasks = [_task_out(t, attempts.get(t["id"])) for t in content.tasks()]
    role = _practice_role(db, login)
    practice = _practice_topics()
    topics = [{"topic": t["topic"], "label": _label(t["topic"]), "mastery": round(t["mastery"] * 100),
               "answered": t["answered"], "ok": t["ok"], "risky": t["risky"], "practice": t["topic"] in practice}
              for t in r["quiz"]["topics"]]
    hour = datetime.now().hour
    greet = "Good morning" if hour < 12 else "Good afternoon" if hour < 17 else "Good evening"
    db.commit()
    return ok({"greeting": f"{greet}, {(login.display_name or login.user_name).split()[0]}",
               "displayName": login.display_name, "trainingRole": login.training_role, "practiceRole": role,
               "next": _recommend(r, tasks, role),
               "progress": {"overall": r["overall"], "riskAdjusted": r["riskAdjusted"],
                            "missions": {"passed": r["tasks"]["passed"], "total": r["tasks"]["total"]},
                            "lessons": r["lessons"], "calls": r["roleplay"], "ready": r["ready"],
                            "readyForSignoff": r["readyForSignoff"]},
               "mastery": topics})


# ------------------------------------------------------------------ missions + watching coach
def _mission(task_id: str) -> dict:
    t = content.task(task_id)
    if not t:
        raise NotFound("Mission not found")
    return t


def _mission_out(db: Session, ctx: LoginContext, t: dict, att: TaskAttempt | None, evts: list[dict]) -> dict:
    steps = watch.step_status(t.get("steps") or [], evts) if att else \
        [{"text": s["text"], "detect": s.get("detect"), "done": False} for s in t.get("steps") or []]
    passed = bool(att and att.status == "passed")
    steps.append({"text": "Type your answer and press Check my work" if t.get("question") else "Press Check my work",
                  "detect": "check", "done": passed})
    observable = [s for s in steps if s["done"] is not None]
    done = sum(1 for s in observable if s["done"])
    return {**_task_out(t, att), "steps": steps, "progress": round(100 * done / len(observable)) if observable else 0,
            "allHints": len(t.get("hints", []))}


def _focus_lead(att: TaskAttempt | None) -> str | None:
    return ((att.params or {}).get("lead_name") if att else None) or None


@router.get("/missions/{task_id}")
def mission(task_id: str, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    t = _mission(task_id)
    login = _login(db, ctx)
    att = db.scalar(select(TaskAttempt).where(TaskAttempt.user_name == login.user_name, TaskAttempt.task_id == task_id))
    evts = watch.events(db, login.home_sandbox, aware(att.started_at), _focus_lead(att)) if att else []
    return ok(_mission_out(db, ctx, t, att, evts))


def _parse_since(since: str | None) -> datetime | None:
    if not since:
        return None
    try:
        return aware(datetime.fromisoformat(since.replace("Z", "+00:00")))
    except ValueError as exc:
        raise BadRequest("since must be an ISO date-time") from exc


@router.get("/watch")
def watch_me(since: str | None = Query(None), missionId: str | None = Query(None),  # noqa: N803 (API name)
             ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """What the trainee did on the real screens since `since` (default: the last 10 minutes), each action with a
    verdict and tip; plus the live steps of the mission they are on. Polled by the docked coach."""
    login = _login(db, ctx)
    start = _parse_since(since) or (now_utc() - timedelta(minutes=10))
    att = None
    if missionId:
        _mission(missionId)
        att = db.scalar(select(TaskAttempt).where(TaskAttempt.user_name == login.user_name,
                                                  TaskAttempt.task_id == missionId))
        if att and aware(att.started_at) > start:
            start = aware(att.started_at)
    evts = watch.events(db, login.home_sandbox, start, _focus_lead(att))
    out = {"now": now_utc(), "events": [e for e in evts if not e.get("hidden")], "engine": "rules"}
    if missionId:
        all_evts = watch.events(db, login.home_sandbox, aware(att.started_at), _focus_lead(att)) if att else []
        out["mission"] = _mission_out(db, ctx, _mission(missionId), att, all_evts)
    return ok(out)


# ------------------------------------------------------------------ Voice Tutor
FOLLOW_UP = re.compile(r"^(and|but|what about|how about|why|so|then|also)\b|\b(it|that|this|they|them|those|he|she)\b",
                       re.I)


def _tutor_query(question: str, history: list) -> str:
    """Short or pronoun-led follow-ups ('and if they refuse?') are searched together with the previous question."""
    prev = next((h.get("question") for h in reversed(history or []) if isinstance(h, dict) and h.get("question")), None)
    if prev and (len(question.split()) <= 6 or FOLLOW_UP.search(question)):
        return f"{prev} {question}"
    return question


@router.post("/tutor/ask")
def tutor_ask(body: dict = Body(...), ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """Ask about CRM operations or (labelled) practice examples. Answers come only from approved lessons plus the
    practice-example lessons, with sources; otherwise "I don't know", and a note if a draft lesson covers it."""
    question = ((body or {}).get("question") or "").strip()
    if not question:
        raise BadRequest("question is required")
    if len(question) > 500:
        raise BadRequest("Please keep the question under 500 characters")
    history = (body or {}).get("history") or []
    query = _tutor_query(question, history)
    content.sync_registry(db)
    lessons = {x["path"]: x for x in content.lessons()}
    practice_paths = {p for p, x in lessons.items() if x.get("practice_example")}
    allowed = sorted(content.approved_paths(db) | practice_paths)
    res = ai_client.call("/ask", {"question": query, "language": "en", "route": (body or {}).get("route", ""),
                                  "approved_paths": allowed, "approved_only": True})
    sources = res.get("sources") or []
    for s in sources:
        s["practiceExample"] = s.get("path") in practice_paths
    practice = bool(sources) and any(s["practiceExample"] for s in sources)
    pending = None
    if not res.get("answered"):
        hits = (ai_client.call("/search", {"question": query, "k": 2}) or {}).get("hits", [])
        draft = next((h for h in hits if h["path"] not in allowed and not h["path"].startswith("facts/")), None)
        if draft:
            pending = {"title": draft["title"], "path": draft["path"]}
    db.commit()
    return ok({"answer": res.get("answer", ""), "answered": bool(res.get("answered")), "sources": sources,
               "engine": res.get("engine", "rules"), "practiceExample": practice,
               "label": PRACTICE_LABEL if practice else None, "pendingApproval": pending,
               "followUp": query != question,
               "suggestions": _suggestions(res.get("topic") or "", bool(res.get("answered")))})


@router.post("/tutor/transcribe")
def tutor_transcribe(audio: UploadFile = File(...), consent: bool = Form(False),
                     ctx: LoginContext = Depends(require_login)):
    """Push-to-talk for the Tutor: the clip is turned into text by the local speech model (apps/ai) on this
    machine. The clip is kept in memory only and is never stored or sent online."""
    if not consent:
        raise BadRequest("Voice consent is needed before using the microphone")
    data = audio.file.read()
    if not data:
        raise BadRequest("The recording is empty")
    if len(data) > 10 * 1024 * 1024:
        raise BadRequest("The recording is too long (10 MB max)")
    import time

    start = time.perf_counter()
    heard = ai_client.post_file("/stt", {"language": "en"}, data, audio.filename or "clip.webm")
    text = (heard.get("text") or "").strip()
    if not text:
        raise BadRequest("Nothing was heard. Press the microphone, speak, then press it again, or type instead.")
    return ok({"text": text, "engine": heard.get("engine"), "ms": int((time.perf_counter() - start) * 1000)})


SUGGEST = {
    "dispose-flow": ["What does RNR mean?", "When do I use Call Back / Follow Up?"],
    "assignment": ["What is round-robin?", "What happens if a lead is already assigned?"],
    "lead-lifecycle": ["What happens when a lead moves to Un-allocated?", "When does Void become Inactive?"],
    "collections": ["What should I never say on a collection call?", "How do I end a collection call?"],
    "overdue": ["What if the member asks about a penalty?", "How do I handle an overdue member?"],
    "auctions": ["Can I promise someone will win the auction?", "What if they ask how much they will get?"],
    "payments": ["How do I pick the right customer for a payment?", "Which date do I record?"],
}


def _suggestions(topic: str, answered: bool) -> list[str]:
    if answered and topic in SUGGEST:
        return SUGGEST[topic]
    return ["How do I dispose a lead as RNR?", "How do I handle an overdue member?", "Can I promise an auction win?"]


# ------------------------------------------------------------------ payment exercise (inside the trainer only)
def _payment_doc() -> dict:
    path = content.root() / "practice-examples" / "payments.yaml"
    return yaml.safe_load(path.read_text(encoding="utf-8")) if path.exists() else {"customers": [], "scenarios": []}


def _scenario_out(sc: dict, today: date) -> dict:
    when = today - timedelta(days=int(sc.get("days_ago", 0)))
    amount = f"₹{int(sc['amount']):,}"
    return {"id": sc["id"], "label": PRACTICE_LABEL, "receiptDate": when.isoformat(), "amountText": amount,
            "story": sc["story"].format(amount=amount, days=sc.get("days_ago", 0))}


@router.get("/payment-exercise")
def payment_exercise(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """Made-up practice (needs confirmation): record a payment for the right customer, amount and date. Payment
    entry is not part of the real CRM, so this lives only inside the trainer."""
    doc = _payment_doc()
    if not doc["scenarios"]:
        raise NotFound("No payment practice examples")
    done = db.scalars(select(AnswerLog).where(AnswerLog.user_name == ctx.user_name,
                                              AnswerLog.quiz_id == "payment-exercise")).all()
    sc = doc["scenarios"][len(done) % len(doc["scenarios"])]
    today = datetime.now().date()
    return ok({**_scenario_out(sc, today), "today": today.isoformat(), "attempts": len(done),
               "passed": sum(1 for a in done if a.correct),
               "customers": [{k: c[k] for k in ("id", "name", "phone", "branch")} for c in doc["customers"]]})


@router.post("/payment-exercise/check")
def payment_check(body: dict = Body(...), ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    _writable(ctx)
    body = body or {}
    sc = next((s for s in _payment_doc()["scenarios"] if s["id"] == body.get("scenarioId")), None)
    if sc is None:
        raise NotFound("Unknown practice example")
    today = datetime.now().date()
    expected_date = today - timedelta(days=int(sc.get("days_ago", 0)))
    try:
        amount = float(str(body.get("amount", "")).replace(",", "").replace("₹", "").strip())
    except ValueError:
        amount = None
    try:
        when = date.fromisoformat(str(body.get("date", ""))[:10])
    except ValueError:
        when = None
    customers = {c["id"]: c for c in _payment_doc()["customers"]}
    chosen = customers.get(body.get("customerId"))
    right = customers[sc["customer"]]
    checks = [
        {"field": "customer", "ok": chosen is not None and chosen["id"] == right["id"],
         "text": "Right customer (member ID and phone match)" if chosen and chosen["id"] == right["id"] else
         (f"Wrong customer: you picked {chosen['name']} ({chosen['id']}). Check the member ID and phone, not just the name."
          if chosen else "Pick a customer")},
        {"field": "amount", "ok": amount is not None and abs(amount - float(sc["amount"])) < 0.005,
         "text": "Amount matches the receipt" if amount is not None and abs(amount - float(sc["amount"])) < 0.005 else
         "The amount must match the receipt exactly (don't round it)"},
        {"field": "date", "ok": when == expected_date,
         "text": "Date is the day the money was received" if when == expected_date else
         ("Use the date on the receipt, not today's date" if when == today else
          "The date must be the day the money was received (the receipt date)")},
    ]
    passed = all(c["ok"] for c in checks)
    db.add(AnswerLog(user_name=ctx.user_name, quiz_id="payment-exercise", question_id=sc["id"], topic="payments",
                     risky=False, chosen=None, correct=passed, confidence="sure", source="exercise",
                     created_at=now_utc()))
    db.commit()
    done = db.scalars(select(AnswerLog).where(AnswerLog.user_name == ctx.user_name,
                                              AnswerLog.quiz_id == "payment-exercise")).all()
    return ok({"passed": passed, "checks": checks, "label": PRACTICE_LABEL, "engine": "rules",
               "totals": {"attempts": len(done), "passed": sum(1 for a in done if a.correct)}})


# ------------------------------------------------------------------ assessment
@router.get("/assessment/diagnostic")
def diagnostic(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """One question per topic (main set first), so the trainee's mastery map has a starting point."""
    seen: dict[str, dict] = {}
    for q in content.all_questions():
        cur = seen.get(q["topic"])
        if cur is None or (cur.get("set", "a") != "a" and q.get("set", "a") == "a"):
            seen[q["topic"]] = q
    practice = _practice_topics()
    qs = sorted(seen.values(), key=lambda q: (q["topic"] in practice, q["topic"]))
    return ok({"id": "diagnostic", "title": "Check-up", "questions": [
        {**_public_q(q), "practiceExample": bool(q.get("practice_example")), "topicLabel": _label(q["topic"])}
        for q in qs]})


@router.get("/assessment")
def assessment(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """Mastery per topic, weak areas (risky confident-wrong first), each with its lesson and a short retest."""
    login = _login(db, ctx)
    r = readiness.compute(db, login)
    practice = _practice_topics()
    lessons_by_topic = {x.get("topic"): x for x in content.lessons()}
    topics = [{**t, "label": _label(t["topic"]), "pct": round(t["mastery"] * 100), "practice": t["topic"] in practice}
              for t in r["quiz"]["topics"]]
    weak = []
    for t in r["weakTopics"]:
        if not t["answered"]:
            continue
        lsn = lessons_by_topic.get(t["topic"])
        weak.append({"topic": t["topic"], "label": _label(t["topic"]), "pct": round(t["mastery"] * 100),
                     "risky": t["risky"], "practice": t["topic"] in practice,
                     "reason": "You were sure but wrong" if t["confidentWrong"] else
                     "You guessed right but were unsure" if t["unsureRight"] and t["ok"] else "Not mastered yet",
                     "lessonId": lsn["id"] if lsn else None, "lessonTitle": lsn["title"] if lsn else None,
                     "retest": [_public_q(q) for q in _retest_questions(db, login.user_name, [t["topic"]])]})
    weak.sort(key=lambda w: w["practice"])  # real CRM topics first; made-up practice examples after (stable sort)
    return ok({"answered": r["quiz"]["answers"], "topics": topics, "weak": weak[:6],
               "untested": [_label(t["topic"]) for t in r["quiz"]["topics"] if not t["answered"]]})


# ------------------------------------------------------------------ progress report (view + export)
def _report(db: Session, login) -> dict:
    r = readiness.compute(db, login)
    calls = db.scalars(select(RoleplaySession).where(RoleplaySession.user_name == login.user_name,
                                                     RoleplaySession.status == "scored")
                       .order_by(RoleplaySession.id.desc())).all()
    personas = {p["id"]: p for p in content.personas()}
    practice = _practice_topics()
    return {**r, "generatedAt": now_utc(),
            "topicsLabelled": [{"topic": t["topic"], "label": _label(t["topic"]), "pct": round(t["mastery"] * 100),
                                "answered": t["answered"], "ok": t["ok"], "risky": t["risky"],
                                "confidentWrong": t["confidentWrong"], "practice": t["topic"] in practice}
                               for t in r["quiz"]["topics"]],
            "calls": [{"id": c.id, "persona": personas.get(c.persona_id, {}).get("name", c.persona_id),
                       "practiceExample": bool(personas.get(c.persona_id, {}).get("practice_example")),
                       "language": c.language, "total": c.total,
                       "dimensions": (c.score or {}).get("dimensions", []), "at": aware(c.started_at)}
                      for c in calls[:20]]}


@router.get("/report")
def my_report(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    return ok(_report(db, _login(db, ctx)))


@router.get("/trainees/{user_name}/report")
def trainee_report(user_name: str, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    return ok(_report(db, _can_view_trainee(db, ctx, user_name)))


@router.get("/trainees/{user_name}/report.csv")
def trainee_report_csv(user_name: str, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """The progress report as a CSV file (opens in Excel). Supervisors and admins only."""
    rep = _report(db, _can_view_trainee(db, ctx, user_name))
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["KCPL AI Trainer progress report (TRAINING MODE - practice data)"])
    w.writerow(["Trainee", rep["name"], rep["userName"]])
    w.writerow(["Generated", rep["generatedAt"].isoformat() if hasattr(rep["generatedAt"], "isoformat")
                else rep["generatedAt"]])
    w.writerow(["Overall readiness %", rep["overall"], "Risk-adjusted %", rep["riskAdjusted"]])
    w.writerow(["Sign-off", (rep["signoff"] or {}).get("decision", "none"), (rep["signoff"] or {}).get("by", "")])
    w.writerow([])
    w.writerow(["Section", "Item", "Result", "Detail"])
    for g in rep["gate"]:
        w.writerow(["Readiness gate", g["item"], "OK" if g["ok"] else "Not yet", ""])
    for t in rep["tasks"]["items"]:
        w.writerow(["Mission", t["title"], t["status"], f"checks {t['checks']}, hints {t['hintsUsed']}"])
    for t in rep["topicsLabelled"]:
        w.writerow(["Topic mastery" + (" (practice example)" if t["practice"] else ""), t["label"], f"{t['pct']}%",
                    f"answered {t['answered']}; confident-wrong {t['confidentWrong']}" + ("; risky" if t["risky"] else "")])
    for c in rep["calls"]:
        dims = "; ".join(f"{d['label']} {d['pct']}%" for d in c["dimensions"])
        w.writerow(["Practice call" + (" (practice example)" if c["practiceExample"] else ""), c["persona"],
                    c["total"], dims])
    name = re.sub(r"[^A-Za-z0-9_-]", "_", user_name)
    return Response(content=buf.getvalue().encode("utf-8-sig"), media_type="text/csv",
                    headers={"Content-Disposition": f'attachment; filename="progress-{name}.csv"'})

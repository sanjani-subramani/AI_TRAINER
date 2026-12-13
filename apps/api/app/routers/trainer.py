"""AI Trainer: lessons, quizzes + remedial tutor, practice tasks, tours, Ask, readiness, supervisor and content admin."""
from __future__ import annotations

import random
import re
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from ..db import get_db
from ..deps import current_user, require, sandbox_id
from ..roles import ROLES
from ..services import ai_client, content, readiness
from ..services.task_engine import check_task, resolve_route

router = APIRouter(prefix="/api/trainer", tags=["trainer"])


def _status_map(db: Session) -> dict[str, str]:
    return {c.path: c.status for c in content.sync_registry(db).values()}


def _for_role(item: dict, role: str) -> bool:
    roles = item.get("roles", ["all"])
    return "all" in roles or role in roles or role in ("admin", "supervisor")


# ------------------------------------------------------------------ overview
@router.get("/overview")
def overview(user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    st = _status_map(db)
    done = {p.lesson_id for p in db.scalars(select(m.LessonProgress).where(m.LessonProgress.user_id == user.id))}
    lessons = [{"id": x["id"], "title": x["title"], "topic": x.get("topic"), "minutes": x.get("minutes", 2),
                "done": x["id"] in done, "status": st.get(x["path"], "draft"), "risky": bool(x.get("risky"))}
               for x in content.lessons(user.language) if _for_role(x, user.role)
               # lessons made from real calls (Call-to-Lesson) are hidden until a human approves them
               and not (x["id"].startswith("c2l-") and st.get(x["path"]) != "approved")]
    quizzes = [{"id": z["id"], "title": z["title"], "questions": sum(1 for q in z["questions"] if q.get("set", "a") == "a"),
                "status": st.get(z["path"], "draft")} for z in content.quizzes() if _for_role(z, user.role)]
    return {"lessons": lessons, "quizzes": quizzes, "readiness": readiness.compute(db, user),
            "role_label": ROLES.get(user.role, {}).get("label", user.role)}


# ------------------------------------------------------------------ lessons
@router.get("/lessons/{lesson_id}")
def get_lesson(lesson_id: str, lang: str | None = None, user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    lsn = content.lesson(lesson_id, lang or user.language)
    if not lsn:
        raise HTTPException(404, "Lesson not found")
    return {**lsn, "status": _status_map(db).get(lsn["path"], "draft")}


@router.post("/lessons/{lesson_id}/complete")
def complete_lesson(lesson_id: str, user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    if not db.scalar(select(m.LessonProgress).where(m.LessonProgress.user_id == user.id, m.LessonProgress.lesson_id == lesson_id)):
        db.add(m.LessonProgress(user_id=user.id, lesson_id=lesson_id))
        db.commit()
    return {"ok": True}


# ------------------------------------------------------------------ quiz, remedial tutor, retest
def _public_q(q: dict) -> dict:
    return {"id": q["id"], "topic": q["topic"], "q": q["q"], "options": q["options"], "risky": bool(q.get("risky")),
            "quiz_id": q.get("quiz_id")}


@router.get("/quizzes/{quiz_id}")
def get_quiz(quiz_id: str, user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    z = content.quiz(quiz_id)
    if not z:
        raise HTTPException(404, "Quiz not found")
    qs = [{**q, "quiz_id": quiz_id} for q in z["questions"] if q.get("set", "a") == "a"]
    return {"id": quiz_id, "title": z["title"], "status": _status_map(db).get(z["path"], "draft"),
            "questions": [_public_q(q) for q in qs]}


@router.get("/retest")
def retest(topics: str, user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    """New questions on the weak topics: prefers questions the trainee has never seen."""
    wanted = [t for t in topics.split(",") if t]
    seen = {a.question_id for a in db.scalars(select(m.AnswerLog).where(m.AnswerLog.user_id == user.id))}
    pool = [q for q in content.all_questions() if q["topic"] in wanted]
    fresh = [q for q in pool if q["id"] not in seen]
    rng = random.Random(f"{user.id}-{len(seen)}")
    picked: list[dict] = []
    for t in wanted:
        cand = [q for q in fresh if q["topic"] == t] or [q for q in pool if q["topic"] == t]
        rng.shuffle(cand)
        picked += cand[:2]
    return {"id": "retest", "title": "Retest: " + ", ".join(wanted), "questions": [_public_q(q) for q in picked]}


class Answer(BaseModel):
    choice: int
    confidence: str = "sure"


class QuizSubmit(BaseModel):
    answers: dict[str, Answer]
    mode: str = "quiz"


@router.post("/quizzes/{quiz_id}/submit")
def submit_quiz(quiz_id: str, body: QuizSubmit, user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    bank = {q["id"]: q for q in content.all_questions()}
    results = []
    for qid, ans in body.answers.items():
        q = bank.get(qid)
        if not q:
            continue
        ok = ans.choice == q["answer"]
        db.add(m.AnswerLog(user_id=user.id, quiz_id=q["quiz_id"], question_id=qid, topic=q["topic"], correct=ok,
                           confidence=ans.confidence if ans.confidence in ("sure", "unsure") else "sure",
                           risky=bool(q.get("risky")), mode=body.mode))
        results.append({"id": qid, "topic": q["topic"], "correct": ok, "answer": q["answer"], "your": ans.choice,
                        "confidence": ans.confidence, "explain": q.get("explain", ""), "risky": bool(q.get("risky")),
                        "flag": "confident_wrong" if (not ok and ans.confidence == "sure") else
                        ("lucky_guess" if ok and ans.confidence == "unsure" else "")})
    db.commit()
    score = sum(r["correct"] for r in results)
    weak_topics = sorted({r["topic"] for r in results if not r["correct"] or r["flag"] == "lucky_guess"},
                         key=lambda t: -sum(1 for r in results if r["topic"] == t and r["flag"] == "confident_wrong" and r["risky"]))
    lessons_by_topic = {x.get("topic"): x["id"] for x in content.lessons()}
    return {"score": score, "total": len(results), "pct": round(score * 100 / len(results)) if results else 0,
            "results": results,
            "remedial": [{"topic": t, "lesson_id": lessons_by_topic.get(t)} for t in weak_topics]}


class TeachBackIn(BaseModel):
    topic: str
    text: str


@router.post("/teachback")
def teach_back(body: TeachBackIn, user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    """Trainee explains the topic in their own words (typed or spoken). Graded by the AI service."""
    lsn = next((x for x in content.lessons() if x.get("topic") == body.topic), None)
    if not lsn:
        raise HTTPException(404, "No lesson for this topic")
    res = ai_client.call("/teachback/evaluate", {"topic": body.topic, "lesson": lsn["body"], "text": body.text,
                                                  "language": user.language})
    db.add(m.TeachBack(user_id=user.id, topic=body.topic, text=body.text, score=res["score"],
                       feedback=res["feedback"], passed=res["passed"]))
    db.commit()
    return res


# ------------------------------------------------------------------ practice tasks
def _task_out(t: dict, att: m.TaskAttempt | None, db: Session, sid: int) -> dict:
    return {"id": t["id"], "title": t["title"], "goal": t["goal"], "topic": t.get("topic"), "roles": t.get("roles", []),
            "route": resolve_route(db, sid, t.get("route")), "hint_count": len(t.get("hints", [])),
            "status": att.status if att else "not_started", "tries": att.tries if att else 0,
            "hints_used": att.hints_used if att else 0, "last_result": att.last_result if att else [],
            "started_at": att.started_at if att else None}


@router.get("/tasks")
def list_tasks(route: str | None = None, user: m.User = Depends(current_user), sid: int = Depends(sandbox_id),
               db: Session = Depends(get_db)):
    atts = {a.task_id: a for a in db.scalars(select(m.TaskAttempt).where(m.TaskAttempt.user_id == user.id))}
    out = []
    for t in content.tasks():
        if not _for_role(t, user.role):
            continue
        item = _task_out(t, atts.get(t["id"]), db, sid)
        if route and item["route"] and not route.startswith(item["route"].split("?")[0]):
            item["elsewhere"] = True
        out.append(item)
    return out


def _attempt(db: Session, user: m.User, task_id: str) -> m.TaskAttempt:
    att = db.scalar(select(m.TaskAttempt).where(m.TaskAttempt.user_id == user.id, m.TaskAttempt.task_id == task_id))
    if att is None:
        att = m.TaskAttempt(user_id=user.id, task_id=task_id, status="started", started_at=datetime.now(),
                            last_result=[], tries=0, hints_used=0)
        db.add(att)
        db.flush()
    return att


@router.post("/tasks/{task_id}/start")
def start_task(task_id: str, user: m.User = Depends(current_user), sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    t = content.task(task_id)
    if not t:
        raise HTTPException(404, "Task not found")
    att = _attempt(db, user, task_id)
    if att.status != "passed":
        att.started_at = datetime.now()
        att.status = "started"
    db.commit()
    return _task_out(t, att, db, sid)


@router.post("/tasks/{task_id}/check")
def check(task_id: str, user: m.User = Depends(current_user), sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    t = content.task(task_id)
    if not t:
        raise HTTPException(404, "Task not found")
    att = _attempt(db, user, task_id)
    res = check_task(db, sid, t, att.started_at)
    att.tries += 1
    att.last_result = res["results"]
    if res["passed"]:
        att.status = "passed"
        att.passed_at = att.passed_at or datetime.now()
    elif att.status != "passed":
        att.status = "failed"
    db.commit()
    return {**res, "task": _task_out(t, att, db, sid)}


@router.get("/tasks/{task_id}/hint")
def hint(task_id: str, n: int = 0, user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    t = content.task(task_id)
    if not t:
        raise HTTPException(404, "Task not found")
    hints = t.get("hints", [])
    if not hints:
        return {"hint": "No hints for this task.", "n": 0, "more": False}
    att = _attempt(db, user, task_id)
    att.hints_used = max(att.hints_used, n + 1)
    db.commit()
    i = min(n, len(hints) - 1)
    return {"hint": hints[i], "n": i, "more": i < len(hints) - 1}


# ------------------------------------------------------------------ tours
@router.get("/tours")
def get_tours(route: str | None = None, lang: str = "en", _u=Depends(current_user)):
    out = []
    for t in content.tours():
        if route and not content.route_matches(t["route"], route):
            continue
        steps = [{"target": s["target"], "title": s["title"].get(lang) or s["title"]["en"],
                  "body": s["body"].get(lang) or s["body"]["en"]} for s in t["steps"]]
        out.append({"id": t["id"], "title": t["title"], "route": t["route"], "steps": steps})
    return out


# ------------------------------------------------------------------ Ask the Trainer
class AskIn(BaseModel):
    question: str
    route: str = ""
    language: str | None = None


@router.post("/ask")
def ask(body: AskIn, user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    if not body.question.strip():
        raise HTTPException(422, "Type a question")
    approved = content.approved_paths(db)
    res = ai_client.call("/ask", {"question": body.question, "language": body.language or user.language,
                                  "approved_paths": sorted(approved), "route": body.route})
    for s in res.get("sources", []):
        s["status"] = "approved" if s.get("path") in approved else "draft"
    log = m.AskLog(user_id=user.id, question=body.question, answer=res["answer"], sources=res.get("sources", []),
                   answered=res.get("answered", True), topic=res.get("topic", ""), route=body.route)
    db.add(log)
    db.commit()
    return {**res, "log_id": log.id}


class FeedbackIn(BaseModel):
    helpful: bool


@router.post("/ask/{log_id}/feedback")
def ask_feedback(log_id: int, body: FeedbackIn, user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    log = db.get(m.AskLog, log_id)
    if not log or log.user_id != user.id:
        raise HTTPException(404, "Not found")
    log.helpful = body.helpful
    db.commit()
    return {"ok": True}


# ------------------------------------------------------------------ readiness + supervisor
@router.get("/readiness")
def my_readiness(user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    return readiness.compute(db, user)


@router.get("/trainees")
def trainees(_u=Depends(require("trainer_supervise")), db: Session = Depends(get_db)):
    out = []
    for u in db.scalars(select(m.User).where(m.User.active.is_(True))):
        if not ROLES.get(u.role, {}).get("trainee"):
            continue
        r = readiness.compute(db, u)
        out.append({"id": u.id, "username": u.username, "name": u.full_name, "role": u.role,
                    "role_label": ROLES[u.role]["label"], "branch": u.branch_code, "overall": r["overall"],
                    "risk_adjusted": r["risk_adjusted"], "tasks": r["tasks"], "quiz_pct": r["quiz"]["pct"],
                    "roleplay_avg": r["roleplay"]["avg"], "weak_topics": [w["topic"] for w in r["weak_topics"]][:4],
                    "risky_confident_wrong": r["risky"]["confident_wrong"], "ready": r["ready_for_live_calls"],
                    "signoff": r["signoff"]})
    return out


@router.get("/trainees/{uid}")
def trainee_detail(uid: int, _u=Depends(require("trainer_supervise")), db: Session = Depends(get_db)):
    u = db.get(m.User, uid)
    if not u:
        raise HTTPException(404, "Trainee not found")
    tasks = {a.task_id: a for a in db.scalars(select(m.TaskAttempt).where(m.TaskAttempt.user_id == uid))}
    sessions = db.scalars(select(m.RoleplaySession).where(m.RoleplaySession.user_id == uid)
                          .order_by(m.RoleplaySession.created_at.desc())).all()
    tb = db.scalars(select(m.TeachBack).where(m.TeachBack.user_id == uid).order_by(m.TeachBack.created_at.desc())).all()
    history = db.scalars(select(m.Signoff).where(m.Signoff.trainee_id == uid).order_by(m.Signoff.created_at.desc())).all()
    return {
        "user": {"id": u.id, "name": u.full_name, "role": u.role, "branch": u.branch_code},
        "readiness": readiness.compute(db, u),
        "tasks": [{"id": t["id"], "title": t["title"], "status": tasks[t["id"]].status if t["id"] in tasks else "not_started",
                   "tries": tasks[t["id"]].tries if t["id"] in tasks else 0,
                   "hints_used": tasks[t["id"]].hints_used if t["id"] in tasks else 0}
                  for t in readiness.role_tasks(u.role)],
        "roleplays": [{"id": s.id, "persona": s.persona_id, "language": s.language, "total": s.total, "status": s.status,
                       "created_at": s.created_at, "score": s.score} for s in sessions],
        "teachbacks": [{"topic": t.topic, "score": t.score, "passed": t.passed, "text": t.text, "feedback": t.feedback,
                        "at": t.created_at} for t in tb[:10]],
        "signoffs": [{"decision": s.decision, "note": s.note, "at": s.created_at} for s in history],
    }


class SignoffIn(BaseModel):
    decision: str  # approved | not_yet | revoked
    note: str = ""


@router.post("/trainees/{uid}/signoff")
def signoff(uid: int, body: SignoffIn, sup: m.User = Depends(require("trainer_supervise", "edit")), db: Session = Depends(get_db)):
    u = db.get(m.User, uid)
    if not u:
        raise HTTPException(404, "Trainee not found")
    if body.decision not in ("approved", "not_yet", "revoked"):
        raise HTTPException(422, "decision must be approved, not_yet or revoked")
    snap = readiness.compute(db, u)
    if body.decision == "approved":
        blockers = [g["item"] for g in snap["gate"] if not g["ok"] and g["item"] != "Supervisor sign-off"]
        if blockers and not body.note.strip():
            raise HTTPException(422, "Trainee has not met: " + "; ".join(blockers) + ". Add a note to approve anyway.")
    db.add(m.Signoff(trainee_id=uid, supervisor_id=sup.id, decision=body.decision, note=body.note, readiness_snapshot=snap))
    db.commit()
    return {"ok": True}


# ------------------------------------------------------------------ admin: content + insights
@router.get("/content")
def content_list(_u=Depends(require("trainer_admin")), db: Session = Depends(get_db)):
    reg = content.sync_registry(db)
    return [{"id": c.id, "path": c.path, "kind": c.kind, "lang": c.lang, "title": c.title, "status": c.status,
             "approved_by": c.approved_by, "source": c.source, "updated_at": c.updated_at} for c in reg.values()]


@router.get("/content/raw")
def content_raw(path: str, _u=Depends(require("trainer_admin"))):
    full = (content.ROOT / path).resolve()
    if content.ROOT.resolve() not in full.parents or not full.exists():
        raise HTTPException(404, "Not found")
    return {"path": path, "text": full.read_text(encoding="utf-8")}


class StatusIn(BaseModel):
    status: str


@router.post("/content/{cid}/status")
def content_status(cid: int, body: StatusIn, user: m.User = Depends(require("trainer_admin", "edit")), db: Session = Depends(get_db)):
    c = db.get(m.ContentItem, cid)
    if not c:
        raise HTTPException(404, "Not found")
    if body.status not in ("draft", "approved"):
        raise HTTPException(422, "status must be draft or approved")
    c.status = body.status
    c.approved_by = user.full_name if body.status == "approved" else ""
    if c.kind == "scenario":  # Call-to-Lesson scenario: only an approved one becomes a live practice persona
        live = content.ROOT / "personas" / Path(c.path).name
        if body.status == "approved":
            live.write_text((content.ROOT / c.path).read_text(encoding="utf-8"), encoding="utf-8")
        elif live.exists() and live.name.startswith("c2l-"):
            live.unlink()
    c.updated_at = datetime.now()
    db.commit()
    return {"ok": True}


@router.post("/content/upload")
def content_upload(file: UploadFile = File(...), lang: str = Form("en"), user: m.User = Depends(require("trainer_admin", "create")),
                   db: Session = Depends(get_db)):
    """Upload a new lesson (.md). It is saved under content/<lang>/uploads/ as DRAFT."""
    name = Path(file.filename or "lesson.md").name
    if not name.endswith(".md"):
        raise HTTPException(400, "Upload a Markdown (.md) lesson")
    if lang not in ("en", "ta", "hi", "kn"):
        raise HTTPException(422, "Unknown language")
    raw = file.file.read(200_000).decode("utf-8", errors="replace")
    safe = re.sub(r"[^a-z0-9-]", "-", Path(name).stem.lower())[:50] or "lesson"
    folder = content.ROOT / lang / "uploads"
    folder.mkdir(parents=True, exist_ok=True)
    if not raw.startswith("---"):
        raw = f"---\nid: {safe}\ntitle: {safe.replace('-', ' ').title()}\ntopic: uploaded\nroles: [all]\nminutes: 2\n---\n" + raw
    (folder / f"{safe}.md").write_text(raw, encoding="utf-8")
    reg = content.sync_registry(db)
    item = reg.get(f"{lang}/uploads/{safe}.md")
    if item:
        item.source = "upload"
        db.commit()
    return {"ok": True, "path": f"{lang}/uploads/{safe}.md"}


@router.get("/insights")
def insights(_u=Depends(require("trainer_supervise")), db: Session = Depends(get_db)):
    """Most-confusing topics: wrong quiz answers, failed task checks and questions the trainer could not answer."""
    wrong = Counter(a.topic for a in db.scalars(select(m.AnswerLog).where(m.AnswerLog.correct.is_(False))))
    cw = Counter(a.topic for a in db.scalars(select(m.AnswerLog).where(m.AnswerLog.correct.is_(False), m.AnswerLog.confidence == "sure")))
    tasks = {t["id"]: t for t in content.tasks()}
    task_fail: Counter = Counter()
    for a in db.scalars(select(m.TaskAttempt)):
        if a.tries > 1 or a.status == "failed":
            task_fail[tasks.get(a.task_id, {}).get("topic", a.task_id)] += max(1, a.tries - 1)
    asks = db.scalars(select(m.AskLog).order_by(m.AskLog.created_at.desc())).all()
    unanswered = [{"question": a.question, "at": a.created_at, "route": a.route} for a in asks if not a.answered][:20]
    ask_topics = Counter(a.topic for a in asks if a.topic)
    topics = set(wrong) | set(task_fail) | set(ask_topics)
    rows = sorted([{"topic": t, "wrong_answers": wrong[t], "confident_wrong": cw[t], "task_retries": task_fail[t],
                    "questions_asked": ask_topics[t], "score": wrong[t] + 2 * cw[t] + task_fail[t] + ask_topics[t]}
                   for t in topics], key=lambda r: -r["score"])
    by_route: dict[str, int] = defaultdict(int)
    for a in asks:
        by_route[a.route or "-"] += 1
    return {"topics": rows, "unanswered": unanswered,
            "asks_by_screen": sorted([{"route": k, "count": v} for k, v in by_route.items()], key=lambda r: -r["count"])[:10]}

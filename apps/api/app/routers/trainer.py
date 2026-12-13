"""AI Trainer API (clone only, prefix /trainer): lessons, quiz with Sure/Unsure, Remedial Tutor and retest,
teach-back, practice tasks checked against the sandbox, tours, Ask the Trainer, readiness, supervisor sign-off,
content approval and the "Practise as" role switch (ASSUMPTION A-126)."""
from __future__ import annotations

import random

from fastapi import APIRouter, Body, Depends, Query
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.auth import require_login
from ..core.security import create_access_token
from ..core.context import LoginContext
from ..core.errors import AuthorizationError, BadRequest, NotFound, ok
from ..core.serialize import aware, now_utc
from ..db import get_db
from ..models import (
    AnswerLog,
    AskLog,
    ContentItem,
    Employee,
    LessonProgress,
    Signoff,
    TaskAttempt,
    TeachBack,
    TourProgress,
    TrainingLogin,
)
from ..services.permissions import permissions_for_role
from ..services.trainer import ai_client, content, readiness
from ..services.trainer.task_checks import CHECKS, SETUPS

router = APIRouter(prefix="/trainer", tags=["AI Trainer (clone only)"])

# "Practise as" labels -> the CRM role names seeded from the real CSV / CLAUDE.md 6.3.
PRACTICE_ROLES = {"Telecaller": "CRM_DIALER", "Supervisor": "Supervisor", "Admin": "Admin"}


# ------------------------------------------------------------------ helpers
def _login(db: Session, ctx: LoginContext) -> TrainingLogin:
    login = db.scalar(select(TrainingLogin).where(TrainingLogin.user_name == ctx.user_name))
    if login is None:
        raise AuthorizationError("Unknown training login")
    return login


def _require_staff(ctx: LoginContext) -> None:
    if ctx.training_role not in ("supervisor", "admin"):
        raise AuthorizationError(f"{ctx.user_name} user does not have access to trainer staff tools")


def _require_admin(ctx: LoginContext) -> None:
    if ctx.training_role != "admin":
        raise AuthorizationError(f"{ctx.user_name} user does not have access to content approval")


def _status_map(db: Session) -> dict[str, str]:
    content.sync_registry(db)
    return {c.path: c.status for c in db.scalars(select(ContentItem))}


def _my_employee(db: Session, login: TrainingLogin) -> Employee | None:
    return db.scalar(select(Employee).where(Employee.sandbox_id == login.home_sandbox,
                                            Employee.employee_id == login.employee_id))


def _practice_role(db: Session, login: TrainingLogin) -> str:
    emp = _my_employee(db, login)
    role = (emp.roles_and_permission if emp else None) or ""
    return next((label for label, crm in PRACTICE_ROLES.items() if crm.lower() == role.lower()), role or "Telecaller")


def _can_view_trainee(db: Session, ctx: LoginContext, user_name: str) -> TrainingLogin:
    _require_staff(ctx)
    trainee = db.scalar(select(TrainingLogin).where(TrainingLogin.user_name == user_name))
    if trainee is None:
        raise NotFound(f"No training login {user_name}")
    if ctx.training_role == "supervisor" and trainee.training_role != "trainee":
        raise AuthorizationError("Supervisors can only view trainees")
    return trainee


# ------------------------------------------------------------------ overview / context
@router.get("/overview")
def overview(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    login = _login(db, ctx)
    status = _status_map(db)
    done = set(db.scalars(select(LessonProgress.lesson_id).where(LessonProgress.user_name == login.user_name)))
    lessons = [{"id": x["id"], "title": x["title"], "topic": x.get("topic"), "minutes": x.get("minutes"),
                "lang": x["lang"], "done": x["id"] in done, "status": status.get(x.get("en_path", x["path"]), "draft"),
                "needsConfirmation": bool(x.get("needs_confirmation"))} for x in content.lessons()]
    quizzes = [{"id": z["id"], "title": z.get("title", z["id"]), "questions": len(z.get("questions", [])),
                "status": status.get(z["path"], "draft")} for z in content.quizzes()]
    tours_done = set(db.scalars(select(TourProgress.tour_id).where(TourProgress.user_name == login.user_name)))
    tours = [{"id": t["id"], "title": t.get("title", t["id"]), "route": t.get("route"), "done": t["id"] in tours_done}
             for t in content.tours()]
    data = readiness.compute(db, login)
    db.commit()
    return ok({"userName": login.user_name, "displayName": login.display_name, "trainingRole": login.training_role,
               "practiceRole": _practice_role(db, login), "practiceRoles": list(PRACTICE_ROLES),
               "lessons": lessons, "quizzes": quizzes, "tours": tours, "practiceFiles": content.practice_files(),
               "readiness": data})


@router.get("/context")
def route_context(route: str = Query("/"), ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """What the drawer offers on this page: tours and tasks for the route."""
    login = _login(db, ctx)
    attempts = {a.task_id: a for a in db.scalars(select(TaskAttempt).where(TaskAttempt.user_name == login.user_name))}
    tasks = [_task_out(t, attempts.get(t["id"])) for t in content.tasks() if content.route_matches(t["route"], route)]
    tours = [{"id": t["id"], "title": t.get("title", t["id"])} for t in content.tours()
             if content.route_matches(t.get("route", ""), route)]
    return ok({"route": route, "tasks": tasks, "tours": tours, "practiceRole": _practice_role(db, login)})


# ------------------------------------------------------------------ practise as (A-126)
@router.post("/practice-role")
def set_practice_role(body: dict = Body(...), ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """Switch the role of the trainee's own employee record, in their own sandbox only. Returns a fresh login
    response ({token, role, permissions}) so the real screens show what that role sees."""
    if ctx.viewing_other:
        raise AuthorizationError("Viewing a trainee's practice data is read-only")
    label = (body or {}).get("role")
    if label not in PRACTICE_ROLES:
        raise BadRequest("role must be one of: " + ", ".join(PRACTICE_ROLES))
    login = _login(db, ctx)
    emp = _my_employee(db, login)
    if emp is None:
        raise NotFound("Your practice employee record is missing. Reset your practice data.")
    emp.roles_and_permission = PRACTICE_ROLES[label]
    emp.last_modified_by = ctx.current_user()
    emp.last_modified_on = now_utc()
    db.commit()
    role = emp.roles_and_permission
    token = create_access_token(login.user_name, login.employee_id, login.member_id, role, login.home_sandbox)
    return ok({"practiceRole": label, "token": token, "role": role,
               "permissions": permissions_for_role(db, login.home_sandbox, role)})


# ------------------------------------------------------------------ lessons
@router.get("/lessons/{lesson_id}")
def get_lesson(lesson_id: str, lang: str = Query("en"), ctx: LoginContext = Depends(require_login),
               db: Session = Depends(get_db)):
    lsn = content.lesson(lesson_id, lang if lang in content.LANGS else "en")
    if not lsn:
        raise NotFound("Lesson not found")
    status = _status_map(db)
    db.commit()
    return ok({**lsn, "status": status.get(lsn["path"], "draft")})


@router.post("/lessons/{lesson_id}/complete")
def complete_lesson(lesson_id: str, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    if not content.lesson(lesson_id):
        raise NotFound("Lesson not found")
    if not db.scalar(select(LessonProgress).where(LessonProgress.user_name == ctx.user_name,
                                                  LessonProgress.lesson_id == lesson_id)):
        db.add(LessonProgress(user_name=ctx.user_name, lesson_id=lesson_id, completed_at=now_utc()))
        db.commit()
    return ok({"lessonId": lesson_id, "done": True})


# ------------------------------------------------------------------ quiz, Remedial Tutor, retest
def _public_q(q: dict) -> dict:
    return {"id": q["id"], "topic": q["topic"], "q": q["q"], "options": q["options"], "risky": bool(q.get("risky")),
            "quizId": q.get("quiz_id"), "needsConfirmation": bool(q.get("needs_confirmation"))}


@router.get("/quizzes/{quiz_id}")
def get_quiz(quiz_id: str, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    z = content.quiz(quiz_id)
    if not z:
        raise NotFound("Quiz not found")
    qs = [{**q, "quiz_id": quiz_id} for q in z.get("questions", []) if q.get("set", "a") == "a"]
    status = _status_map(db)
    db.commit()
    return ok({"id": quiz_id, "title": z.get("title", quiz_id), "status": status.get(z["path"], "draft"),
               "questions": [_public_q(q) for q in qs]})


def _retest_questions(db: Session, user_name: str, wanted: list[str]) -> list[dict]:
    seen = set(db.scalars(select(AnswerLog.question_id).where(AnswerLog.user_name == user_name)))
    pool = [q for q in content.all_questions() if q["topic"] in wanted]
    rng = random.Random(f"{user_name}-{len(seen)}")
    picked: list[dict] = []
    for topic in wanted:
        fresh = [q for q in pool if q["topic"] == topic and q["id"] not in seen]
        cand = fresh or [q for q in pool if q["topic"] == topic]
        rng.shuffle(cand)
        picked += cand[:2]
    return picked


@router.get("/retest")
def retest(topics: str = Query(...), ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """New questions on the weak topics; questions the trainee has not seen yet come first."""
    wanted = [t for t in topics.split(",") if t]
    picked = _retest_questions(db, ctx.user_name, wanted)
    return ok({"id": "retest", "title": "Retest: " + ", ".join(wanted), "questions": [_public_q(q) for q in picked]})


@router.get("/remedial")
def remedial(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """Remedial Tutor: the weakest topics (confident-but-wrong on risky topics first), each with its lesson
    and a short retest."""
    login = _login(db, ctx)
    data = readiness.compute(db, login)
    lessons_by_topic = {x.get("topic"): x for x in content.lessons()}
    items = []
    for t in data["weakTopics"][:3]:
        lsn = lessons_by_topic.get(t["topic"])
        reason = ("You were sure but wrong" if t["confidentWrong"] else
                  "You guessed right but were unsure" if t["unsureRight"] and t["ok"] else
                  "Not mastered yet" if t["answered"] else "Not practised yet")
        items.append({**t, "reason": reason, "lessonId": lsn["id"] if lsn else None,
                      "lessonTitle": lsn["title"] if lsn else None,
                      "questions": [_public_q(q) for q in _retest_questions(db, login.user_name, [t["topic"]])]})
    return ok({"items": items})


@router.post("/quizzes/{quiz_id}/submit")
def submit_quiz(quiz_id: str, body: dict = Body(...), ctx: LoginContext = Depends(require_login),
                db: Session = Depends(get_db)):
    answers = (body or {}).get("answers") or {}
    mode = (body or {}).get("mode", "quiz")
    if not isinstance(answers, dict) or not answers:
        raise BadRequest("answers is required")
    bank = {q["id"]: q for q in content.all_questions()}
    results = []
    now = now_utc()
    for qid, ans in answers.items():
        q = bank.get(qid)
        if not q or not isinstance(ans, dict):
            continue
        choice = ans.get("choice")
        confidence = ans.get("confidence") if ans.get("confidence") in ("sure", "unsure") else "sure"
        right = choice == q["answer"]
        db.add(AnswerLog(user_name=ctx.user_name, quiz_id=q["quiz_id"], question_id=qid, topic=q["topic"],
                         risky=bool(q.get("risky")), chosen=choice if isinstance(choice, int) else None,
                         correct=right, confidence=confidence, source="retest" if mode == "retest" else "quiz",
                         created_at=now))
        results.append({"id": qid, "topic": q["topic"], "correct": right, "answer": q["answer"], "your": choice,
                        "confidence": confidence, "explain": q.get("explain", ""), "risky": bool(q.get("risky")),
                        "flag": "confident_wrong" if (not right and confidence == "sure") else
                        ("lucky_guess" if right and confidence == "unsure" else "")})
    db.commit()
    score = sum(r["correct"] for r in results)
    weak = sorted({r["topic"] for r in results if not r["correct"] or r["flag"] == "lucky_guess"},
                  key=lambda t: -sum(1 for r in results if r["topic"] == t and r["flag"] == "confident_wrong"
                                     and r["risky"]))
    lessons_by_topic = {x.get("topic"): x["id"] for x in content.lessons()}
    return ok({"score": score, "total": len(results), "pct": round(score * 100 / len(results)) if results else 0,
               "results": results, "remedial": [{"topic": t, "lessonId": lessons_by_topic.get(t)} for t in weak]})


@router.post("/teachback")
def teach_back(body: dict = Body(...), ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """The trainee explains a topic in their own words (typed or spoken); the AI service grades it against the
    lesson (LLM when available, otherwise a keyword rubric; the engine is reported)."""
    topic, text = (body or {}).get("topic"), ((body or {}).get("text") or "").strip()
    language = (body or {}).get("language", "en")
    if not topic or not text:
        raise BadRequest("topic and text are required")
    lsn = next((x for x in content.lessons() if x.get("topic") == topic), None)
    if not lsn:
        raise NotFound("No lesson for this topic")
    res = ai_client.call("/teachback/evaluate", {"topic": topic, "lesson": lsn["body"], "text": text,
                                                 "language": language})
    db.add(TeachBack(user_name=ctx.user_name, topic=topic, text=text, score=int(res.get("score", 0)),
                     covered=res.get("covered"), missing=res.get("missing"), wrong=res.get("wrong"),
                     engine=str(res.get("engine", "unknown")), created_at=now_utc()))
    db.commit()
    return ok(res)


# ------------------------------------------------------------------ practice tasks
def _task_out(t: dict, att: TaskAttempt | None) -> dict:
    params = (att.params if att else None) or {}
    goal = t["goal"]
    if "{lead_name}" in goal:
        goal = goal.replace("{lead_name}", params.get("lead_name") or "(press Start to pick a lead)")
    return {"id": t["id"], "order": t.get("order"), "title": t["title"], "goal": goal, "topic": t.get("topic"),
            "route": t.get("route"), "tour": t.get("tour"), "practiceRole": t.get("practice_role", "Telecaller"),
            "question": t.get("question"), "hintCount": len(t.get("hints", [])),
            "status": att.status if att else "not_started", "checks": att.checks if att else 0,
            "hintsUsed": att.hints_used if att else 0,
            "hints": t.get("hints", [])[: att.hints_used] if att else [],
            "feedback": (att.feedback or []) if att else [], "startedAt": aware(att.started_at) if att else None,
            "message": t.get("message")}


def _task(task_id: str) -> dict:
    t = content.task(task_id)
    if not t:
        raise NotFound("Task not found")
    return t


def _attempt(db: Session, user_name: str, task_id: str) -> TaskAttempt | None:
    return db.scalar(select(TaskAttempt).where(TaskAttempt.user_name == user_name, TaskAttempt.task_id == task_id))


@router.get("/tasks")
def list_tasks(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    login = _login(db, ctx)
    attempts = {a.task_id: a for a in db.scalars(select(TaskAttempt).where(TaskAttempt.user_name == login.user_name))}
    return ok({"practiceRole": _practice_role(db, login),
               "tasks": [_task_out(t, attempts.get(t["id"])) for t in content.tasks()]})


@router.post("/tasks/{task_id}/start")
def start_task(task_id: str, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """(Re)start a task: only changes made from now on count. A passed task stays passed."""
    if ctx.viewing_other:
        raise AuthorizationError("Viewing a trainee's practice data is read-only")
    t = _task(task_id)
    login = _login(db, ctx)
    att = _attempt(db, login.user_name, task_id)
    setup = SETUPS.get(t.get("check"))
    params = setup(db, login.home_sandbox, login) if setup else {}
    if att is None:
        att = TaskAttempt(user_name=login.user_name, task_id=task_id, sandbox_id=login.home_sandbox,
                          status="started", started_at=now_utc(), checks=0, hints_used=0)
        db.add(att)
    else:
        att.started_at = now_utc()
        att.sandbox_id = login.home_sandbox
        if att.status != "passed":
            att.status = "started"
        att.feedback = []
        att.answer = None
    att.params = params
    db.commit()
    return ok(_task_out(t, att))


@router.post("/tasks/{task_id}/check")
def check_task(task_id: str, body: dict | None = Body(None), ctx: LoginContext = Depends(require_login),
               db: Session = Depends(get_db)):
    t = _task(task_id)
    login = _login(db, ctx)
    att = _attempt(db, login.user_name, task_id)
    if att is None:
        raise BadRequest("Press Start first: only changes made after Start are checked")
    if t.get("question") is not None:
        answer = ((body or {}).get("answer") or "").strip()
        if not answer:
            raise BadRequest("answer is required for this task")
        att.answer = answer
    fn = CHECKS.get(t.get("check"))
    if fn is None:
        raise NotFound(f"No check named {t.get('check')}")
    feedback = fn(db, login.home_sandbox, login, att, t.get("params") or {})
    passed = bool(feedback) and all(f["ok"] for f in feedback)
    att.checks = (att.checks or 0) + 1
    att.checked_at = now_utc()
    att.feedback = feedback
    if passed:
        att.status = "passed"
    elif att.status != "passed":
        att.status = "failed"
    db.commit()
    return ok({**_task_out(t, att), "passed": passed})


@router.post("/tasks/{task_id}/hint")
def next_hint(task_id: str, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    t = _task(task_id)
    att = _attempt(db, ctx.user_name, task_id)
    if att is None:
        raise BadRequest("Press Start first")
    hints = t.get("hints", [])
    if att.hints_used < len(hints):
        att.hints_used += 1
        db.commit()
    return ok(_task_out(t, att))


# ------------------------------------------------------------------ tours
@router.get("/tours")
def list_tours(route: str | None = None, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    done = set(db.scalars(select(TourProgress.tour_id).where(TourProgress.user_name == ctx.user_name)))
    tours = [t for t in content.tours() if route is None or content.route_matches(t.get("route", ""), route)]
    return ok([{**{k: v for k, v in t.items() if k != "path"}, "done": t["id"] in done} for t in tours])


@router.post("/tours/{tour_id}/complete")
def complete_tour(tour_id: str, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    if not any(t["id"] == tour_id for t in content.tours()):
        raise NotFound("Tour not found")
    if not db.scalar(select(TourProgress).where(TourProgress.user_name == ctx.user_name,
                                                TourProgress.tour_id == tour_id)):
        db.add(TourProgress(user_name=ctx.user_name, tour_id=tour_id, completed_at=now_utc()))
        db.commit()
    return ok({"tourId": tour_id, "done": True})


# ------------------------------------------------------------------ practice files
@router.get("/practice-files/{name}")
def practice_file(name: str, ctx: LoginContext = Depends(require_login)):
    path = content.practice_file(name)
    if path is None:
        raise NotFound("Practice file not found")
    return FileResponse(path, filename=path.name)


# ------------------------------------------------------------------ Ask the Trainer
@router.post("/ask")
def ask(body: dict = Body(...), ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """RAG over APPROVED content only, with sources. Says "I don't know" when the content does not cover it."""
    question = ((body or {}).get("question") or "").strip()
    if not question:
        raise BadRequest("question is required")
    language = (body or {}).get("language", "en")
    route = (body or {}).get("route", "")
    content.sync_registry(db)
    approved = sorted(content.approved_paths(db))
    res = ai_client.call("/ask", {"question": question, "language": language, "route": route,
                                  "approved_paths": approved, "approved_only": True})
    log = AskLog(user_name=ctx.user_name, route=route, question=question, answer=res.get("answer", ""),
                 sources=res.get("sources"), known=bool(res.get("answered", res.get("known", True))), engine=str(res.get("engine", "")),
                 created_at=now_utc())
    db.add(log)
    db.commit()
    return ok({**res, "id": log.id})


@router.post("/ask/{log_id}/feedback")
def ask_feedback(log_id: int, body: dict = Body(...), ctx: LoginContext = Depends(require_login),
                 db: Session = Depends(get_db)):
    log = db.get(AskLog, log_id)
    if log is None or log.user_name != ctx.user_name:
        raise NotFound("Answer not found")
    log.helpful = bool((body or {}).get("helpful"))
    db.commit()
    return ok({"id": log_id, "helpful": log.helpful})


# ------------------------------------------------------------------ readiness and sign-off
@router.get("/readiness")
def my_readiness(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    return ok(readiness.compute(db, _login(db, ctx)))


@router.get("/trainees")
def trainees(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    _require_staff(ctx)
    out = []
    for lg in db.scalars(select(TrainingLogin).where(TrainingLogin.training_role == "trainee")
                         .order_by(TrainingLogin.id)).all():
        r = readiness.compute(db, lg)
        out.append({"userName": lg.user_name, "name": lg.display_name, "sandbox": lg.home_sandbox,
                    "supervisor": lg.supervisor_user_name, "overall": r["overall"], "riskAdjusted": r["riskAdjusted"],
                    "tasks": {k: r["tasks"][k] for k in ("passed", "total")}, "quizPct": r["quiz"]["pct"],
                    "confidentWrong": sum(t["confidentWrong"] for t in r["quiz"]["topics"]),
                    "riskyConfidentWrong": r["risky"]["confidentWrong"], "roleplayAvg": r["roleplay"]["avg"],
                    "readyForSignoff": r["readyForSignoff"], "ready": r["ready"], "signoff": r["signoff"]})
    # confident-but-wrong answers are flagged first (CLAUDE.md section 7)
    out.sort(key=lambda x: (-x["riskyConfidentWrong"], -x["confidentWrong"], x["overall"]))
    return ok(out)


@router.get("/trainees/{user_name}")
def trainee_detail(user_name: str, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    trainee = _can_view_trainee(db, ctx, user_name)
    r = readiness.compute(db, trainee)
    bank = {q["id"]: q for q in content.all_questions()}
    answers = db.scalars(select(AnswerLog).where(AnswerLog.user_name == user_name)
                         .order_by(AnswerLog.created_at.desc(), AnswerLog.id.desc())).all()
    flagged = [{"question": bank.get(a.question_id, {}).get("q", a.question_id), "topic": a.topic, "risky": a.risky,
                "confidence": a.confidence, "correct": a.correct, "at": aware(a.created_at)}
               for a in answers if not a.correct and a.confidence == "sure"]
    teach = db.scalars(select(TeachBack).where(TeachBack.user_name == user_name)
                       .order_by(TeachBack.created_at.desc())).all()
    signoffs = db.scalars(select(Signoff).where(Signoff.trainee_user_name == user_name)
                          .order_by(Signoff.created_at.desc())).all()
    return ok({**r, "confidentWrongAnswers": flagged,
               "teachBacks": [{"topic": t.topic, "score": t.score, "engine": t.engine, "text": t.text,
                               "missing": t.missing, "at": aware(t.created_at)} for t in teach[:20]],
               "signoffs": [{"decision": s.decision, "note": s.note, "by": s.by_user_name, "at": aware(s.created_at)}
                            for s in signoffs]})


@router.post("/trainees/{user_name}/signoff")
def signoff(user_name: str, body: dict = Body(...), ctx: LoginContext = Depends(require_login),
            db: Session = Depends(get_db)):
    trainee = _can_view_trainee(db, ctx, user_name)
    decision = (body or {}).get("decision")
    note = ((body or {}).get("note") or "").strip()
    if decision not in ("approved", "needs_work"):
        raise BadRequest("decision must be approved or needs_work")
    r = readiness.compute(db, trainee)
    if decision == "approved" and not r["readyForSignoff"] and not note:
        raise BadRequest("This trainee has not met every readiness item. Write a note to approve anyway.")
    db.add(Signoff(trainee_user_name=user_name, by_user_name=ctx.user_name, decision=decision, note=note or None,
                   readiness={k: r[k] for k in ("overall", "riskAdjusted", "gate")}, created_at=now_utc()))
    db.commit()
    return ok(readiness.compute(db, trainee))


# ------------------------------------------------------------------ content admin (draft / approved)
@router.get("/content")
def list_content(ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    _require_staff(ctx)
    content.sync_registry(db)
    db.commit()
    items = db.scalars(select(ContentItem).order_by(ContentItem.kind, ContentItem.path)).all()
    return ok([{"path": c.path, "kind": c.kind, "lang": c.lang, "title": c.title, "status": c.status,
                "reviewedBy": c.reviewed_by, "reviewedAt": aware(c.reviewed_at)} for c in items])


@router.get("/content/raw")
def raw_content(path: str = Query(...), ctx: LoginContext = Depends(require_login)):
    _require_staff(ctx)
    base = content.root().resolve()
    target = (base / path).resolve()
    if base not in target.parents or not target.is_file():
        raise NotFound("Content file not found")
    return ok({"path": path, "text": target.read_text(encoding="utf-8")})


@router.post("/content/status")
def set_content_status(body: dict = Body(...), ctx: LoginContext = Depends(require_login),
                       db: Session = Depends(get_db)):
    _require_admin(ctx)
    path, status = (body or {}).get("path"), (body or {}).get("status")
    if status not in ("draft", "approved"):
        raise BadRequest("status must be draft or approved")
    items = content.sync_registry(db)
    item = items.get(path)
    if item is None:
        raise NotFound("Content file not found")
    item.status = status
    item.reviewed_by = ctx.user_name
    item.reviewed_at = now_utc()
    published = content.publish_draft(db, path, status == "approved", ctx.user_name, item.reviewed_at)
    db.commit()
    return ok({"path": path, "status": status, "publishedPath": published})

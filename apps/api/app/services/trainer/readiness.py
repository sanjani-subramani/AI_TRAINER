"""Readiness: how close a trainee is to working on the real CRM.

Inputs: practice tasks passed (checked against the sandbox), quiz mastery per topic with Sure/Unsure
confidence, practice-call scores. Being *confident and wrong* on a risky topic (compliance, anything marked
risky) is reteached first and blocks the "Ready" gate until a later answer is right.
ASSUMPTION A-127: the weights and thresholds below are proposals for sir to confirm.
"""
from __future__ import annotations

from collections import defaultdict

from sqlalchemy import select
from sqlalchemy.orm import Session

from ...core.serialize import aware
from ...models import AnswerLog, LessonProgress, RoleplaySession, Signoff, TaskAttempt, TrainingLogin
from . import content

MASTERY_WINDOW = 4   # the last 4 answers per topic
MASTERY_OK = 0.75    # a topic is mastered at 75 %
RISKY_OK = 0.9       # risky topics need 90 %
TASKS_OK = 1.0       # every practice task passed (the 10 starter tasks)
ROLEPLAY_OK = 70     # average best practice-call score
ROLEPLAY_PERSONAS = 3


def topic_table(rows: list[AnswerLog]) -> list[dict]:
    by_topic: dict[str, list[AnswerLog]] = defaultdict(list)
    for a in rows:
        by_topic[a.topic].append(a)
    topics: dict[str, bool] = {}
    practice: set[str] = set()
    for q in content.all_questions():
        topics[q["topic"]] = topics.get(q["topic"], False) or bool(q.get("risky"))
        if q.get("practice_example"):
            practice.add(q["topic"])
    out = []
    for topic, risky in topics.items():
        hist = by_topic.get(topic, [])
        recent = hist[-MASTERY_WINDOW:]
        mastery = sum(a.correct for a in recent) / len(recent) if recent else 0.0
        confident_wrong = sum(1 for i, a in enumerate(hist)
                              if not a.correct and a.confidence == "sure" and not any(b.correct for b in hist[i + 1:]))
        unsure_right = sum(1 for a in recent if a.correct and a.confidence == "unsure")
        need = RISKY_OK if risky else MASTERY_OK
        out.append({"topic": topic, "risky": risky, "practice": topic in practice, "answered": len(hist),
                    "mastery": round(mastery, 2),
                    "confidentWrong": confident_wrong, "unsureRight": unsure_right,
                    "ok": bool(recent) and mastery >= need and confident_wrong == 0})
    return out


def weak_topics(rows: list[dict]) -> list[dict]:
    """Reteach order: risky confident-wrong, then confident-wrong, then low mastery, then lucky guesses."""
    weak = [t for t in rows if not t["ok"] or t["unsureRight"]]
    return sorted(weak, key=lambda t: (-(t["risky"] and t["confidentWrong"] > 0), -t["confidentWrong"],
                                       t["ok"], t["mastery"]))


def compute(db: Session, login: TrainingLogin) -> dict:
    tasks = content.tasks()
    attempts = {a.task_id: a for a in db.scalars(select(TaskAttempt).where(TaskAttempt.user_name == login.user_name))}
    task_rows = [{"id": t["id"], "title": t["title"], "order": t.get("order"),
                  "status": attempts[t["id"]].status if t["id"] in attempts else "not_started",
                  "checks": attempts[t["id"]].checks if t["id"] in attempts else 0,
                  "hintsUsed": attempts[t["id"]].hints_used if t["id"] in attempts else 0} for t in tasks]
    passed = sum(1 for t in task_rows if t["status"] == "passed")
    tasks_pct = passed / len(tasks) if tasks else 0.0

    answers = db.scalars(select(AnswerLog).where(AnswerLog.user_name == login.user_name)
                         .order_by(AnswerLog.created_at, AnswerLog.id)).all()
    all_topics = topic_table(answers)
    # Practice-example topics (collections, auctions, payments...) are shown but never count towards sign-off:
    # they are made up and not approved (needs confirmation).
    topics = [t for t in all_topics if not t["practice"]]
    quiz_pct = sum(t["mastery"] for t in topics) / len(topics) if topics else 0.0
    risky_rows = [t for t in topics if t["risky"]]
    risky_pct = sum(t["mastery"] for t in risky_rows) / len(risky_rows) if risky_rows else 1.0
    risky_cw = sum(t["confidentWrong"] for t in risky_rows)

    lessons_total = len(content.lessons())
    lessons_done = len(db.scalars(select(LessonProgress.lesson_id).where(
        LessonProgress.user_name == login.user_name)).all())

    sessions = db.scalars(select(RoleplaySession).where(RoleplaySession.user_name == login.user_name,
                                                        RoleplaySession.status == "scored")).all()
    best: dict[str, float] = {}
    langs = set()
    practice_personas = {p["id"] for p in content.personas() if p.get("practice_example")}
    for s in sessions:
        if s.persona_id in practice_personas:
            continue  # practice-example customers (overdue, complaint, auction) are not part of sign-off
        best[s.persona_id] = max(best.get(s.persona_id, 0), s.total or 0)
        langs.add(s.language)
    rp_avg = sum(best.values()) / len(best) if best else 0.0

    overall = round((0.4 * tasks_pct + 0.3 * quiz_pct + 0.3 * (rp_avg / 100)) * 100)
    risk_adjusted = max(0, overall - 10 * risky_cw)
    signoff = db.scalar(select(Signoff).where(Signoff.trainee_user_name == login.user_name)
                        .order_by(Signoff.created_at.desc(), Signoff.id.desc()))
    non_risky = [t for t in topics if not t["risky"]]
    gate = [
        {"item": "All practice tasks passed", "ok": tasks_pct >= TASKS_OK},
        {"item": f"Every quiz topic mastered ({int(MASTERY_OK * 100)}%+)",
         "ok": bool(topics) and all(t["ok"] for t in non_risky)},
        {"item": f"Risky topics at {int(RISKY_OK * 100)}%+ with no confident mistakes",
         "ok": bool(answers) and risky_pct >= RISKY_OK and risky_cw == 0},
        {"item": f"Practice calls: average {ROLEPLAY_OK}+ with {ROLEPLAY_PERSONAS}+ customer types",
         "ok": rp_avg >= ROLEPLAY_OK and len(best) >= ROLEPLAY_PERSONAS},
    ]
    ready_for_signoff = all(g["ok"] for g in gate)
    gate.append({"item": "Supervisor sign-off", "ok": bool(signoff and signoff.decision == "approved")})
    return {
        "userName": login.user_name, "name": login.display_name, "trainingRole": login.training_role,
        "lessons": {"total": lessons_total, "done": lessons_done},
        "tasks": {"total": len(tasks), "passed": passed, "pct": round(tasks_pct * 100), "items": task_rows},
        "quiz": {"pct": round(quiz_pct * 100), "topics": all_topics, "answers": len(answers)},
        "risky": {"pct": round(risky_pct * 100), "confidentWrong": risky_cw},
        "roleplay": {"avg": round(rp_avg), "personas": len(best), "languages": sorted(langs), "sessions": len(sessions)},
        "weakTopics": weak_topics(all_topics),
        "overall": overall, "riskAdjusted": risk_adjusted,
        "gate": gate, "readyForSignoff": ready_for_signoff, "ready": all(g["ok"] for g in gate),
        "signoff": {"decision": signoff.decision, "note": signoff.note, "by": signoff.by_user_name,
                    "at": aware(signoff.created_at)} if signoff else None,
    }

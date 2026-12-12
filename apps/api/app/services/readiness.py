"""Readiness: how close a trainee is to working on the real CRM.

Inputs: practice tasks passed, quiz mastery per topic (with Sure/Unsure confidence), practice-call scores.
Risk weighting: being *confident and wrong* on a risky topic (compliance, scheme numbers) is prioritised for
reteaching and blocks the "Ready for live calls" gate until it is fixed.
# ASSUMPTION: weights and thresholds below are proposals - confirm with sir.
"""
from __future__ import annotations

from collections import defaultdict

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from . import content

CALL_ROLES = {"telecaller", "dsr", "collection_agent"}
MASTERY_WINDOW = 4          # look at the last 4 answers per topic
MASTERY_OK = 0.75           # topic mastered at >= 75 %
RISKY_OK = 0.9              # risky topics need >= 90 %
TASKS_OK = 0.8              # at least 80 % of role tasks passed
ROLEPLAY_OK = 70            # average best practice-call score
ROLEPLAY_PERSONAS = 3       # different personas practised


def role_tasks(role: str) -> list[dict]:
    return [t for t in content.tasks() if role in t.get("roles", []) or "all" in t.get("roles", [])]


def role_topics(role: str) -> dict[str, bool]:
    """topic -> is_risky, from quizzes that apply to the role."""
    topics: dict[str, bool] = {}
    for z in content.quizzes():
        if role in z.get("roles", []) or "all" in z.get("roles", []) or role in ("admin",):
            for q in z["questions"]:
                topics[q["topic"]] = topics.get(q["topic"], False) or bool(q.get("risky"))
    return topics


def compute(db: Session, user: m.User) -> dict:
    tasks = role_tasks(user.role)
    attempts = {a.task_id: a for a in db.scalars(select(m.TaskAttempt).where(m.TaskAttempt.user_id == user.id))}
    passed = [t["id"] for t in tasks if attempts.get(t["id"]) and attempts[t["id"]].status == "passed"]
    tasks_pct = len(passed) / len(tasks) if tasks else 0.0  # no tasks for this role yet = not ready, never "100%"

    logs = db.scalars(select(m.AnswerLog).where(m.AnswerLog.user_id == user.id).order_by(m.AnswerLog.created_at)).all()
    by_topic: dict[str, list[m.AnswerLog]] = defaultdict(list)
    for a in logs:
        by_topic[a.topic].append(a)
    topics = role_topics(user.role)
    topic_rows = []
    for topic, risky in topics.items():
        hist = by_topic.get(topic, [])
        recent = hist[-MASTERY_WINDOW:]
        mastery = sum(a.correct for a in recent) / len(recent) if recent else 0.0
        # confident-and-wrong that has not been fixed by a later correct answer
        cw = 0
        for i, a in enumerate(hist):
            if not a.correct and a.confidence == "sure" and not any(b.correct for b in hist[i + 1:]):
                cw += 1
        unsure_right = sum(1 for a in recent if a.correct and a.confidence == "unsure")
        need = RISKY_OK if risky else MASTERY_OK
        topic_rows.append({"topic": topic, "risky": risky, "answered": len(hist), "mastery": round(mastery, 2),
                           "confident_wrong": cw, "unsure_right": unsure_right,
                           "ok": bool(recent) and mastery >= need and cw == 0})
    # priority: risky confident-wrong > confident-wrong > low mastery > lucky guesses (unsure but right)
    weak = sorted([t for t in topic_rows if not t["ok"]],
                  key=lambda t: (-(t["risky"] and t["confident_wrong"] > 0), -t["confident_wrong"], t["mastery"]))
    quiz_pct = sum(t["mastery"] for t in topic_rows) / len(topic_rows) if topic_rows else 0.0
    risky_rows = [t for t in topic_rows if t["risky"]]
    risky_pct = sum(t["mastery"] for t in risky_rows) / len(risky_rows) if risky_rows else 1.0
    risky_cw = sum(t["confident_wrong"] for t in risky_rows)

    sessions = db.scalars(select(m.RoleplaySession).where(m.RoleplaySession.user_id == user.id,
                                                          m.RoleplaySession.status == "scored")).all()
    best: dict[str, float] = {}
    langs = set()
    for s in sessions:
        best[s.persona_id] = max(best.get(s.persona_id, 0), s.total or 0)
        langs.add(s.language)
    rp_avg = sum(best.values()) / len(best) if best else 0.0
    call_role = user.role in CALL_ROLES

    if call_role:
        overall = 0.4 * tasks_pct + 0.3 * quiz_pct + 0.3 * (rp_avg / 100)
    else:
        overall = 0.55 * tasks_pct + 0.45 * quiz_pct
    overall_pct = round(overall * 100)
    risk_adjusted = max(0, overall_pct - 10 * risky_cw)  # Phase 7: risk-weighted readiness

    signoff = db.scalar(select(m.Signoff).where(m.Signoff.trainee_id == user.id).order_by(m.Signoff.created_at.desc()))
    gate = [
        {"item": f"At least {int(TASKS_OK * 100)}% of practice tasks passed", "ok": tasks_pct >= TASKS_OK},
        {"item": f"Every quiz topic mastered ({int(MASTERY_OK * 100)}%+)", "ok": all(t["ok"] for t in topic_rows if not t["risky"]) and bool(topic_rows)},
        {"item": f"Risky topics (compliance, scheme numbers) at {int(RISKY_OK * 100)}%+ with no confident mistakes", "ok": risky_pct >= RISKY_OK and risky_cw == 0},
    ]
    if call_role:
        gate.append({"item": f"Practice calls: average {ROLEPLAY_OK}+ across {ROLEPLAY_PERSONAS}+ customer types", "ok": rp_avg >= ROLEPLAY_OK and len(best) >= ROLEPLAY_PERSONAS})
    gate.append({"item": "Supervisor sign-off", "ok": bool(signoff and signoff.decision == "approved")})
    return {
        "user_id": user.id, "name": user.full_name, "role": user.role,
        "tasks": {"total": len(tasks), "passed": len(passed), "pct": round(tasks_pct * 100)},
        "quiz": {"pct": round(quiz_pct * 100), "topics": topic_rows},
        "risky": {"pct": round(risky_pct * 100), "confident_wrong": risky_cw},
        "roleplay": {"applies": call_role, "avg": round(rp_avg), "personas": len(best), "languages": sorted(langs),
                     "sessions": len(sessions)},
        "weak_topics": weak,
        "overall": overall_pct, "risk_adjusted": risk_adjusted,
        "gate": gate, "ready_for_live_calls": all(g["ok"] for g in gate),
        "signoff": {"decision": signoff.decision, "note": signoff.note, "at": signoff.created_at} if signoff else None,
    }

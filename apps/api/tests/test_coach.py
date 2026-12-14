"""AI Trainer workspace: home, diagnostic + assessment, missions with live steps, the watching coach, the Voice Tutor,
the trainer-only payment exercise, roleplay scored from the trainer, and the exportable progress report."""
from __future__ import annotations

from datetime import datetime, timedelta

import pytest
from conftest import SessionLocal, login

from app.models import AnswerLog, RoleplaySession, TaskAttempt
from app.services.sandbox import reset_sandbox

USER = "trainee5"


@pytest.fixture(scope="module")
def t5(client):
    headers = login(client, USER)
    yield headers
    with SessionLocal() as db:
        reset_sandbox(db, f"sbx-{USER}")
        for model in (TaskAttempt, AnswerLog, RoleplaySession):
            db.query(model).filter(model.user_name == USER).delete()
        db.commit()


def _ok(res, code=200):
    assert res.status_code == code, res.text
    return res.json()["data"]


def test_home_recommends_the_checkup_first_and_lists_mastery(client, t5):
    home = _ok(client.get("/trainer/home", headers=t5))
    assert home["greeting"].endswith("Trainee") or home["greeting"].startswith("Good")
    assert home["next"]["kind"] == "assessment"
    topics = {t["topic"]: t for t in home["mastery"]}
    assert topics["collections"]["practice"] is True and topics["dispose-flow"]["practice"] is False
    assert home["progress"]["missions"]["total"] == 10


def test_diagnostic_then_assessment_shows_weak_areas_with_lesson_and_retest(client, t5):
    diag = _ok(client.get("/trainer/assessment/diagnostic", headers=t5))
    topics = [q["topic"] for q in diag["questions"]]
    assert len(topics) == len(set(topics)) >= 15  # one question per topic
    assert diag["questions"][-1]["practiceExample"] is True  # practice examples come last, labelled
    # answer every question wrong, confidently
    answers = {q["id"]: {"choice": (q["options"].index(q["options"][0])), "confidence": "sure"}
               for q in diag["questions"]}
    res = _ok(client.post("/trainer/quizzes/diagnostic/submit", headers=t5, json={"answers": answers}))
    assert res["total"] == len(answers)
    ass = _ok(client.get("/trainer/assessment", headers=t5))
    assert ass["answered"] == len(answers)
    weak = ass["weak"]
    assert weak and weak[0]["risky"]  # risky confident-wrong comes first
    assert all(w["retest"] for w in weak)
    assert any(w["lessonId"] for w in weak)
    home = _ok(client.get("/trainer/home", headers=t5))
    assert home["next"]["kind"] == "lesson" and home["next"]["title"].startswith("Fix a risky mistake")


def test_practice_example_topics_never_count_towards_signoff(client, t5):
    before = _ok(client.get("/trainer/readiness", headers=t5))["quiz"]["pct"]
    diag = _ok(client.get("/trainer/assessment/diagnostic", headers=t5))["questions"]
    practice = {q["id"]: {"choice": 1, "confidence": "sure"} for q in diag if q["practiceExample"]}
    _ok(client.post("/trainer/quizzes/diagnostic/submit", headers=t5, json={"answers": practice}))
    after = _ok(client.get("/trainer/readiness", headers=t5))
    assert after["quiz"]["pct"] == before
    assert any(t["practice"] for t in after["quiz"]["topics"])


def test_mission_steps_tick_live_from_sandbox_activity(client, t5):
    mission = _ok(client.get("/trainer/missions/rc-03-follow-up", headers=t5))
    assert [s["done"] for s in mission["steps"]] == [False, False, False, False]
    assert mission["steps"][-1]["detect"] == "check" and mission["progress"] == 0
    _ok(client.post("/trainer/tasks/rc-03-follow-up/start", headers=t5))
    lead = _ok(client.get("/trainer/crm/queue", headers=t5))["leads"][0]
    _ok(client.post("/trainer/crm/calls/start", headers=t5,
                    json={"campaignId": lead["campaignId"], "leadId": lead["leadId"]}), 201)
    watched = _ok(client.get("/trainer/watch?missionId=rc-03-follow-up", headers=t5))
    assert [s["done"] for s in watched["mission"]["steps"]][:2] == [True, False]
    assert watched["events"][-1]["kind"] == "call_started" and watched["engine"] == "rules"

    future = (datetime.now() + timedelta(days=3)).strftime("%Y-%m-%dT11:00")
    _ok(client.post("/trainer/crm/dispositions", headers=t5, json={
        "campaignId": lead["campaignId"], "leadId": lead["leadId"], "outcome": "FOLLOW_UP",
        "followUpDate": future, "notes": "Call back on Friday"}), 201)
    watched = _ok(client.get("/trainer/watch?missionId=rc-03-follow-up", headers=t5))
    ev = [e for e in watched["events"] if e["kind"] == "disposition:FOLLOW_UP"][-1]
    assert ev["verdict"] == "good" and "future" in ev["tip"]
    assert [s["done"] for s in watched["mission"]["steps"]] == [True, True, True, False]
    _ok(client.post("/trainer/tasks/rc-03-follow-up/check", headers=t5))
    done = _ok(client.get("/trainer/missions/rc-03-follow-up", headers=t5))
    assert done["status"] == "passed" and done["progress"] == 100


def test_watch_flags_a_disposition_without_remarks_and_rejects_bad_since(client, t5):
    lead = _ok(client.get("/trainer/crm/queue", headers=t5))["leads"][1]
    since = datetime.now().astimezone().isoformat()
    _ok(client.post("/trainer/crm/dispositions", headers=t5, json={
        "campaignId": lead["campaignId"], "leadId": lead["leadId"], "outcome": "RNR", "notes": ""}), 201)
    evts = _ok(client.get("/trainer/watch", headers=t5, params={"since": since}))["events"]
    rnr = [e for e in evts if e["kind"] == "disposition:RNR"]
    assert rnr and rnr[-1]["verdict"] == "warn" and "remark" in rnr[-1]["tip"].lower()
    assert client.get("/trainer/watch?since=yesterday", headers=t5).status_code == 400


def test_payment_exercise_checks_customer_amount_and_date(client, t5):
    ex = _ok(client.get("/trainer/payment-exercise", headers=t5))
    assert ex["label"].startswith("Practice example") and len(ex["customers"]) >= 6
    right = ex["story"].split("member ")[1].split(",")[0]
    twin = next(c["id"] for c in ex["customers"] if c["id"] != right and
                c["name"].split()[0] == next(x for x in ex["customers"] if x["id"] == right)["name"].split()[0])
    amount = ex["amountText"].replace("₹", "").replace(",", "")
    wrong = _ok(client.post("/trainer/payment-exercise/check", headers=t5, json={
        "scenarioId": ex["id"], "customerId": twin, "amount": str(int(amount) + 50), "date": ex["today"]}))
    assert wrong["passed"] is False
    assert {c["field"]: c["ok"] for c in wrong["checks"]}["customer"] is False
    assert {c["field"]: c["ok"] for c in wrong["checks"]}["amount"] is False
    good = _ok(client.post("/trainer/payment-exercise/check", headers=t5, json={
        "scenarioId": ex["id"], "customerId": right, "amount": ex["amountText"], "date": ex["receiptDate"]}))
    assert good["passed"] is True and all(c["ok"] for c in good["checks"])
    assert good["totals"] == {"attempts": 2, "passed": 1}
    nxt = _ok(client.get("/trainer/payment-exercise", headers=t5))
    assert nxt["id"] != ex["id"] and nxt["attempts"] == 2 and nxt["passed"] == 1
    assert client.post("/trainer/payment-exercise/check", headers=t5, json={"scenarioId": "nope"}).status_code == 404


def test_tutor_answers_practice_examples_with_label_and_says_dont_know(client, t5, ai_service):
    a = _ok(client.post("/trainer/tutor/ask", headers=t5,
                        json={"question": "What should I never say on a collection call?"}))
    assert a["answered"] and a["practiceExample"] and a["label"].startswith("Practice example")
    assert a["sources"] and a["sources"][0]["practiceExample"] is True
    follow = _ok(client.post("/trainer/tutor/ask", headers=t5, json={
        "question": "and what if they ask about a penalty?",
        "history": [{"question": "How do I handle an overdue member?"}]}))
    assert follow["followUp"] is True
    unknown = _ok(client.post("/trainer/tutor/ask", headers=t5, json={"question": "What is the weather in Chennai?"}))
    assert unknown["answered"] is False and "don't know" in unknown["answer"].lower()
    # CRM lessons are drafts in the test database: the tutor says a lesson is waiting for approval
    draft = _ok(client.post("/trainer/tutor/ask", headers=t5,
                            json={"question": "What is the header row of the lead file?"}))
    assert draft["answered"] is False and draft["pendingApproval"]
    assert client.post("/trainer/tutor/ask", headers=t5, json={"question": " "}).status_code == 400


def test_roleplay_from_the_trainer_scores_three_dimensions_with_examples(client, t5, ai_service):
    sid = _ok(client.post("/trainer/practice-calls/start", headers=t5,
                          json={"personaId": "overdue-payment", "language": "en"}))["id"]
    res = _ok(client.post(f"/trainer/practice-calls/{sid}/turn", headers=t5,
                          json={"text": "Hello. Pay today or we will take legal action."}))
    assert "threat" in {f["rule"] for f in res["flags"]}
    _ok(client.post(f"/trainer/practice-calls/{sid}/end", headers=t5))
    bad = client.post(f"/trainer/practice-calls/{sid}/score", headers=t5, json={"decision": {"outcome": "MAYBE"}})
    assert bad.status_code == 400
    scored = _ok(client.post(f"/trainer/practice-calls/{sid}/score", headers=t5, json={
        "decision": {"outcome": "FOLLOW_UP", "followUpInFuture": True, "notes": "Will pay Friday"}}))
    score = scored["score"]
    assert [d["key"] for d in score["dimensions"]] == ["communication", "accuracy", "decision"]
    assert score["dimensions"][1]["pct"] < 100
    assert any(x["youSaid"] and "legal action" in x["youSaid"].lower() for x in score["sayInstead"])
    assert scored["disposition"]["outcome"] == "FOLLOW_UP"
    # practice-example calls do not count towards sign-off
    assert _ok(client.get("/trainer/readiness", headers=t5))["roleplay"]["personas"] == 0


def test_progress_report_for_supervisor_with_csv_export(client, t5, supervisor):
    rep = _ok(client.get(f"/trainer/trainees/{USER}/report", headers=supervisor))
    assert rep["userName"] == USER and rep["topicsLabelled"] and rep["calls"]
    csv = client.get(f"/trainer/trainees/{USER}/report.csv", headers=supervisor)
    assert csv.status_code == 200 and csv.headers["content-type"].startswith("text/csv")
    body = csv.content.decode("utf-8-sig")
    assert "Topic mastery" in body and "Practice call (practice example)" in body
    assert client.get("/trainer/trainees/trainee1/report.csv", headers=t5).status_code == 403
    assert _ok(client.get("/trainer/report", headers=t5))["userName"] == USER


def test_tutor_microphone_needs_consent(client, t5):
    files = {"audio": ("clip.webm", b"1234", "audio/webm")}
    res = client.post("/trainer/tutor/transcribe", headers=t5, files=files, data={"consent": "false"})
    assert res.status_code == 400 and "consent" in res.json()["message"].lower()


def test_approve_content_approves_real_crm_files_and_keeps_practice_examples_draft(client):
    from app.core.serialize import now_utc
    from app.db import SessionLocal
    from app.services.trainer import content

    with SessionLocal() as db:
        done = content.approve_all(db, "admin", now_utc())
        items = content.sync_registry(db)
        assert "en/lessons/lead-lifecycle.md" in done and "facts/approved_facts.json" in done
        practice = [p for p in items if content.is_practice_example(p)]
        assert len(practice) == 8 and all(items[p].status == "draft" for p in practice)
        assert all(i.status == "approved" for p, i in items.items() if p not in practice and not p.startswith("drafts/"))
        db.rollback()  # leave the shared test database as it was

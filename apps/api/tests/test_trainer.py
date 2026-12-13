
from app.services import content


def test_content_is_consistent():
    lessons = content.lessons("en")
    topics = {x.get("topic") for x in lessons}
    assert len(lessons) >= 16
    for q in content.all_questions():
        assert q["topic"] in topics, f"quiz question {q['id']} has no lesson for topic {q['topic']}"
        assert 0 <= q["answer"] < len(q["options"])
    ids = [t["id"] for t in content.tasks()]
    assert len(ids) == len(set(ids)), "duplicate task ids"
    for t in content.tasks():
        assert t["topic"] in topics, f"task {t['id']} has no lesson for topic {t['topic']}"
        assert t.get("checks"), t["id"]


def test_every_task_check_runs_against_seed_data(api):
    """Every check in content/tasks/*.yaml must use real entities/fields (a typo would crash here)."""
    a = api("admin")
    for t in content.tasks():
        r = a.post(f"/api/trainer/tasks/{t['id']}/check")
        assert len(r["results"]) == len(t["checks"]), t["id"]


def test_task_graded_on_data(api):
    t = api("trainee1")
    t.post("/api/sandbox/reset")
    t.post("/api/trainer/tasks/crm-01-not-connected/start")
    r = t.post("/api/trainer/tasks/crm-01-not-connected/check")
    assert not r["passed"]  # nothing done yet
    lead = t.get("/api/crm/leads?q=L-103")["items"][0]
    t.post(f"/api/crm/leads/{lead['id']}/dispose", {"connected": "no", "reason": "Did not answer"})
    r = t.post("/api/trainer/tasks/crm-01-not-connected/check")
    assert r["passed"], r["results"]


def test_quiz_confident_wrong_gets_remedial_lesson(api):
    t = api("trainee1")
    quiz = t.get("/api/trainer/quizzes/telecaller-foundation")
    qs = quiz["questions"]
    assert "answer" not in qs[0]  # answers are never sent to the browser
    bank = {q["id"]: q for q in content.all_questions()}
    answers = {q["id"]: {"choice": (bank[q["id"]]["answer"] + 1) % len(q["options"]), "confidence": "sure"} for q in qs[:3]}
    answers.update({q["id"]: {"choice": bank[q["id"]]["answer"], "confidence": "sure"} for q in qs[3:]})
    r = t.post("/api/trainer/quizzes/telecaller-foundation/submit", {"answers": answers})
    assert r["score"] == len(qs) - 3
    assert sum(1 for x in r["results"] if x["flag"] == "confident_wrong") == 3
    assert r["remedial"] and all(x["lesson_id"] for x in r["remedial"])
    topics = ",".join(x["topic"] for x in r["remedial"])
    retest = t.get(f"/api/trainer/retest?topics={topics}")
    new_ids = {q["id"] for q in (retest["questions"] if isinstance(retest, dict) else retest)}
    assert new_ids and not (new_ids & set(answers)), "retest must use new questions"
    rd = t.get("/api/trainer/readiness")
    assert rd["weak_topics"] and not rd["ready_for_live_calls"]


def test_supervisor_signoff_rules(api, login):
    sup, t = api("supervisor"), api("trainee1")
    me = t.get("/api/auth/me")
    rows = sup.get("/api/trainer/trainees")
    assert any(r["id"] == me["id"] for r in rows)
    sup.post(f"/api/trainer/trainees/{me['id']}/signoff", {"decision": "approved"}, expect=422)  # gate not met, no note
    sup.post(f"/api/trainer/trainees/{me['id']}/signoff", {"decision": "approved", "note": "Pilot - approved by sir"})
    assert sup.get(f"/api/trainer/trainees/{me['id']}")
    api("trainee2").post(f"/api/trainer/trainees/{me['id']}/signoff", {"decision": "approved", "note": "x"}, expect=403)


def test_ask_without_ai_service_is_a_clear_error(client, login):
    r = client.post("/api/trainer/ask", headers=login("trainee1"), json={"question": "What is a chit?"})
    assert r.status_code == 503 and "AI service" in r.json()["detail"]

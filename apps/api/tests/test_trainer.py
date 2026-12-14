"""AI Trainer backend (clone only, /trainer/*): the 10 practice tasks checked against the trainee's sandbox,
Practise-as, quiz with Sure/Unsure, Remedial Tutor, readiness, supervisor sign-off and content approval
(CLAUDE.md section 7). The AI service is not running in these tests: Ask / teach-back must say so clearly."""
from __future__ import annotations

from pathlib import Path

import pytest
from conftest import SessionLocal, login

from app.models import AnswerLog, Employee, LessonProgress, Signoff, TaskAttempt, TrainingLogin
from app.services.sandbox import reset_sandbox

USER = "trainee3"
SBX = f"sbx-{USER}"
PRACTICE_CSV = Path(__file__).resolve().parents[3] / "content" / "practice-files" / "practice-leads.csv"


@pytest.fixture(scope="module")
def t3(client):
    headers = {"h": login(client, USER)}
    yield headers
    with SessionLocal() as db:
        reset_sandbox(db, SBX)
        for model in (TaskAttempt, AnswerLog, LessonProgress):
            db.query(model).filter(model.user_name == USER).delete()
        db.query(Signoff).filter(Signoff.trainee_user_name == USER).delete()
        db.commit()


def _ok(res, code=200):
    assert res.status_code == code, res.text
    return res.json()["data"]


def practise_as(client, t3, role):
    data = _ok(client.post("/trainer/practice-role", headers=t3["h"], json={"role": role}))
    assert data["practiceRole"] == role and data["token"]
    t3["h"] = {"Authorization": f"Bearer {data['token']}"}
    return data


def start(client, t3, task_id):
    return _ok(client.post(f"/trainer/tasks/{task_id}/start", headers=t3["h"]))


def check(client, t3, task_id, answer=None):
    body = {"answer": answer} if answer is not None else {}
    return _ok(client.post(f"/trainer/tasks/{task_id}/check", headers=t3["h"], json=body))


def leads(client, headers, cid, criteria=None):
    body = {"pagination": {"pageNumber": 0, "recordsPerPage": 500, "status": "ON", "sortBy": "id", "sortMode": "ASC"},
            "searchCriteriaList": criteria or []}
    return _ok(client.post(f"/api/v1/campaigns/{cid}/leads/list", headers=headers, json=body))["data"]


def emp_ids(codes):
    with SessionLocal() as db:
        rows = db.query(Employee).filter(Employee.sandbox_id == SBX, Employee.employee_id.in_(codes)).all()
        return [next(e.id for e in rows if e.employee_id == c) for c in codes]


def test_overview_lists_content_and_practice_roles(client, t3):
    ov = _ok(client.get("/trainer/overview", headers=t3["h"]))
    assert ov["trainingRole"] == "trainee" and ov["practiceRole"] == "Telecaller"
    assert ov["practiceRoles"] == ["Telecaller", "Supervisor", "Admin"]
    assert len(ov["lessons"]) >= 13 and ov["lessons"][0]["id"] == "crm-screens"
    assert {q["id"] for q in ov["quizzes"]} == {"real-crm-foundation", "practice-examples"}
    assert "practice-leads.csv" in [f["name"] for f in ov["practiceFiles"]]
    assert len(_ok(client.get("/trainer/tasks", headers=t3["h"]))["tasks"]) == 10
    ctx = _ok(client.get("/trainer/context?route=/execution", headers=t3["h"]))
    assert {t["id"] for t in ctx["tasks"]} == {"rc-03-follow-up", "rc-04-rnr", "rc-07-history", "rc-08-comment-attachment"}
    assert [t["id"] for t in ctx["tours"]] == ["tour-execution"]


def test_check_needs_start_and_answer(client, t3):
    res = client.post("/trainer/tasks/rc-04-rnr/check", headers=t3["h"], json={"answer": "1"})
    assert res.status_code == 400 and "Start" in res.json()["error"]["message"]
    start(client, t3, "rc-04-rnr")
    res = client.post("/trainer/tasks/rc-04-rnr/check", headers=t3["h"], json={})
    assert res.status_code == 400 and res.json()["error"]["message"] == "answer is required for this task"
    nothing = check(client, t3, "rc-04-rnr", "0000000000")
    assert nothing["passed"] is False and nothing["status"] == "failed"
    hint = _ok(client.post("/trainer/tasks/rc-04-rnr/hint", headers=t3["h"]))
    assert hint["hintsUsed"] == 1 and len(hint["hints"]) == 1


def test_all_ten_tasks_pass_when_done_on_the_crm(client, t3):
    # 1. campaign + lead file, then type the summary
    practise_as(client, t3, "Supervisor")
    start(client, t3, "rc-01-import")
    created = client.post("/api/v1/campaigns/create", headers=t3["h"], json={
        "name": "Task One Drive", "category": "Practice", "priority": "LOW", "campaignDate": "10-12-2026"})
    assert created.status_code in (200, 201), created.text
    camp = created.json()["data"]
    cid = camp["id"]
    summary = _ok(client.post(f"/api/v1/campaigns/{cid}/leads/import", headers=t3["h"],
                              files={"file": ("practice-leads.csv", PRACTICE_CSV.read_bytes(), "text/csv")}), 201)
    assert (summary["imported"], summary["duplicates"], summary["skipped"]) == (5, 1, 3)
    wrong = check(client, t3, "rc-01-import", "5/0/4")
    assert wrong["passed"] is False and not wrong["feedback"][-1]["ok"]
    assert check(client, t3, "rc-01-import", "5 / 1 / 3")["passed"] is True

    # 2. six leads, three employees, round-robin
    start(client, t3, "rc-02-round-robin")
    extra = [{"name": f"Practice Extra {i}", "phone": f"92000000{i:02d}", "email": f"extra{i}@example.com"} for i in range(1, 3)]
    _ok(client.post(f"/api/v1/campaigns/{cid}/leads/add", headers=t3["h"], json={"leads": extra}), 201)
    six = [r["id"] for r in leads(client, t3["h"], cid)][:6]
    three = emp_ids(["KCEM0003", "KCEM0005", "KCEM0006"])
    uneven = _ok(client.post(f"/api/v1/campaigns/{cid}/assignment", headers=t3["h"],
                             json={"employeeIds": three[:2], "leadIds": six[:2]}))
    assert len(uneven) == 2
    assert check(client, t3, "rc-02-round-robin")["passed"] is False
    _ok(client.post(f"/api/v1/campaigns/{cid}/leads/status", headers=t3["h"],
                    json={"campaignId": cid, "fromStatus": "ACTIVE", "toStatus": "UNALLOCATED"}))
    _ok(client.post(f"/api/v1/campaigns/{cid}/assignment", headers=t3["h"], json={"employeeIds": three, "leadIds": six}))
    rr = check(client, t3, "rc-02-round-robin")
    assert rr["passed"] is True, rr["feedback"]

    # 3 + 4. Execution as a telecaller (own queue)
    practise_as(client, t3, "Telecaller")
    queue = _ok(client.get("/trainer/crm/queue", headers=t3["h"]))["leads"]
    first, second = queue[0], queue[1]
    start(client, t3, "rc-03-follow-up")
    _ok(client.post("/trainer/crm/calls/start", headers=t3["h"],  # clicking the lead starts a simulated call
                    json={"campaignId": first["campaignId"], "leadId": first["leadId"]}), 201)
    _ok(client.post("/trainer/crm/dispositions", headers=t3["h"], json={
        "campaignId": first["campaignId"], "leadId": first["leadId"], "outcome": "FOLLOW_UP",
        "followUpDate": "2030-01-10T11:00", "notes": "Asked to call next week"}), 201)
    assert check(client, t3, "rc-03-follow-up")["passed"] is True
    start(client, t3, "rc-04-rnr")
    _ok(client.post("/trainer/crm/calls/start", headers=t3["h"],  # clicking the lead starts a simulated call
                    json={"campaignId": second["campaignId"], "leadId": second["leadId"]}), 201)
    _ok(client.post("/trainer/crm/dispositions", headers=t3["h"], json={
        "campaignId": second["campaignId"], "leadId": second["leadId"], "outcome": "RNR", "notes": "No answer"}), 201)
    assert check(client, t3, "rc-04-rnr", "9999999999")["passed"] is False
    assert check(client, t3, "rc-04-rnr", f"+91 {second['contactNumber']}")["passed"] is True

    # 7. assignment history question (needs an Active lead with an initial assignment)
    task7 = start(client, t3, "rc-07-history")
    with SessionLocal() as db:
        att = db.query(TaskAttempt).filter_by(user_name=USER, task_id="rc-07-history").one()
        p = att.params
    assert p["lead_name"] and p["lead_name"] in task7["goal"]
    assert check(client, t3, "rc-07-history", f"{p['expected_name']} 01-01-1999")["passed"] is False
    yyyy_mm_dd = "/".join(p["expected_date"].split("-"))
    assert check(client, t3, "rc-07-history", f"It was {p['expected_name']} on {yyyy_mm_dd}")["passed"] is True

    # 8. comment + attachment on the same lead
    start(client, t3, "rc-08-comment-attachment")
    base = f"/trainer/crm/leads/{first['campaignId']}/{first['leadId']}"
    _ok(client.post(f"{base}/activity", headers=t3["h"], json={"type": "COMMENT", "text": "Sent brochure"}), 201)
    assert check(client, t3, "rc-08-comment-attachment")["passed"] is False
    _ok(client.post(f"{base}/attachments", headers=t3["h"],
                    files={"file": ("note.pdf", b"%PDF-1.4 practice", "application/pdf")}), 201)
    assert check(client, t3, "rc-08-comment-attachment")["passed"] is True

    # 5 + 6 + 9 as supervisor again
    practise_as(client, t3, "Supervisor")
    start(client, t3, "rc-05-reassign-current")
    conv = leads(client, t3["h"], 1, [{"filterKey": "leadStatus", "operation": "EQUAL", "value": "CONVERTED"}])[0]
    _ok(client.post("/api/v1/campaigns/1/leads/status", headers=t3["h"],
                    json={"campaignId": 1, "leadId": conv["id"], "toStatus": "ACTIVE"}))
    assert check(client, t3, "rc-05-reassign-current")["passed"] is True

    start(client, t3, "rc-06-unallocate")
    act = leads(client, t3["h"], 1, [{"filterKey": "leadStatus", "operation": "EQUAL", "value": "ACTIVE"},
                                     {"filterKey": "substatus", "operation": "EQUAL", "value": "HOT"}])[0]
    _ok(client.post("/api/v1/campaigns/1/leads/status", headers=t3["h"],
                    json={"campaignId": 1, "leadId": act["id"], "toStatus": "UNALLOCATED"}))
    six_res = check(client, t3, "rc-06-unallocate")
    assert six_res["passed"] is True, six_res["feedback"]

    start(client, t3, "rc-09-bulk-void")
    void = leads(client, t3["h"], 1, [{"filterKey": "leadStatus", "operation": "EQUAL", "value": "VOID"}])
    holder = void[0]["employeeId"]
    other = next(e for e in emp_ids(["KCEM0003", "KCEM0005"]) if e != holder)
    _ok(client.post("/api/v1/campaigns/1/assignment", headers=t3["h"], json={
        "employeeIds": [other], "leadIds": [r["id"] for r in void if r["employeeId"] == holder][:1], "isReassign": True}))
    partly = check(client, t3, "rc-09-bulk-void")
    if len([r for r in void if r["employeeId"] == holder]) > 1:
        assert partly["passed"] is False
        _ok(client.post("/api/v1/campaigns/1/assignment", headers=t3["h"], json={
            "employeeIds": [other], "leadIds": [r["id"] for r in void if r["employeeId"] == holder], "isReassign": True}))
    assert check(client, t3, "rc-09-bulk-void")["passed"] is True

    # 10. admin: a role with only Execution and Dashboard
    practise_as(client, t3, "Admin")
    start(client, t3, "rc-10-role")
    body = [{"roleName": "Night Shift", "permName": "", "category": "Operation", "page": "Execution", "action": "view"},
            {"roleName": "Night Shift", "permName": "", "category": "Operation", "page": "Dashboard", "action": "view"},
            {"roleName": "Night Shift", "permName": "", "category": "Operation", "page": "Campaign", "action": "add"}]
    assert client.post("/api/v1/app-permissions/Night Shift", headers=t3["h"], json=body).status_code == 200
    too_many = check(client, t3, "rc-10-role")
    assert too_many["passed"] is False and "remove" in too_many["feedback"][-1]["text"]
    assert client.post("/api/v1/app-permissions/Night Shift", headers=t3["h"], json=body[:2]).status_code == 200
    assert check(client, t3, "rc-10-role")["passed"] is True

    practise_as(client, t3, "Telecaller")
    data = _ok(client.get("/trainer/readiness", headers=t3["h"]))
    assert data["tasks"]["passed"] == 10 and data["gate"][0]["ok"] is True

    # The docked coach saw every step of every mission in the practice data (steps it cannot see stay "None").
    for task_id in ("rc-01-import", "rc-02-round-robin", "rc-03-follow-up", "rc-04-rnr", "rc-05-reassign-current",
                    "rc-06-unallocate", "rc-07-history", "rc-08-comment-attachment", "rc-09-bulk-void", "rc-10-role"):
        m = _ok(client.get(f"/trainer/missions/{task_id}", headers=t3["h"]))
        missed = [s["text"] for s in m["steps"] if s["done"] is False]
        assert m["progress"] == 100 and not missed, (task_id, missed)


def test_practice_role_is_own_sandbox_only(client, t3, supervisor):
    bad = client.post("/trainer/practice-role", headers=t3["h"], json={"role": "Owner"})
    assert bad.status_code == 400
    view = {**supervisor, "X-Training-Sandbox": SBX}
    blocked = client.post("/trainer/practice-role", headers=view, json={"role": "Admin"})
    assert blocked.status_code == 403
    with SessionLocal() as db:
        sup = db.query(TrainingLogin).filter_by(user_name="supervisor").one()
        emp = db.query(Employee).filter_by(sandbox_id="sbx-supervisor", employee_id=sup.employee_id).one()
        assert emp.roles_and_permission == "Supervisor"


def test_quiz_confidence_remedial_and_retest(client, t3):
    quiz = _ok(client.get("/trainer/quizzes/real-crm-foundation", headers=t3["h"]))
    assert quiz["questions"] and all("answer" not in q for q in quiz["questions"])
    by_id = {q["id"]: q for q in quiz["questions"]}
    assert by_id["q-co-2"]["risky"] is True and by_id["q-sc-1"]["needsConfirmation"] is True
    res = _ok(client.post("/trainer/quizzes/real-crm-foundation/submit", headers=t3["h"], json={"answers": {
        "q-co-2": {"choice": 0, "confidence": "sure"},       # asked for the OTP, and was sure: worst case
        "q-ll-1": {"choice": 1, "confidence": "unsure"},     # right, but a guess
        "q-as-1": {"choice": 1, "confidence": "sure"}}}))
    flags = {r["id"]: r["flag"] for r in res["results"]}
    assert flags == {"q-co-2": "confident_wrong", "q-ll-1": "lucky_guess", "q-as-1": ""}
    assert res["score"] == 2 and res["remedial"][0] == {"topic": "compliance", "lessonId": "compliance"}

    rem = _ok(client.get("/trainer/remedial", headers=t3["h"]))["items"]
    assert rem[0]["topic"] == "compliance" and rem[0]["reason"] == "You were sure but wrong"
    retest_ids = {q["id"] for q in rem[0]["questions"]}
    assert retest_ids and "q-co-2" not in retest_ids  # unseen questions first
    ready = _ok(client.get("/trainer/readiness", headers=t3["h"]))
    assert ready["risky"]["confidentWrong"] == 1 and ready["riskAdjusted"] == max(0, ready["overall"] - 10)


def test_supervisor_signoff_and_staff_only(client, t3, supervisor):
    assert client.get("/trainer/trainees", headers=t3["h"]).status_code == 403
    rows = _ok(client.get("/trainer/trainees", headers=supervisor))
    assert rows[0]["userName"] == USER  # confident mistake on a compliance topic: listed first
    detail = _ok(client.get(f"/trainer/trainees/{USER}", headers=supervisor))
    assert detail["confidentWrongAnswers"][0]["risky"] is True
    no_note = client.post(f"/trainer/trainees/{USER}/signoff", headers=supervisor, json={"decision": "approved"})
    assert no_note.status_code == 400
    done = _ok(client.post(f"/trainer/trainees/{USER}/signoff", headers=supervisor,
                           json={"decision": "approved", "note": "Practice calls come in the voice phase."}))
    assert done["signoff"]["decision"] == "approved" and done["gate"][-1]["ok"] is True


def test_content_approval_is_admin_only_and_ask_reports_offline_ai(client, t3, supervisor, admin):
    items = _ok(client.get("/trainer/content", headers=supervisor))
    paths = {c["path"] for c in items}
    assert "en/lessons/compliance.md" in paths and "facts/approved_facts.json" in paths
    assert all(c["status"] in ("draft", "approved") for c in items)
    denied = client.post("/trainer/content/status", headers=supervisor,
                         json={"path": "en/lessons/compliance.md", "status": "approved"})
    assert denied.status_code == 403
    ok = _ok(client.post("/trainer/content/status", headers=admin,
                         json={"path": "en/lessons/compliance.md", "status": "approved"}))
    assert ok == {"path": "en/lessons/compliance.md", "status": "approved", "publishedPath": None}
    raw = client.get("/trainer/content/raw?path=../app/main.py", headers=admin)
    assert raw.status_code == 404
    # No AI service in the test run: a clear 503, never a made-up answer.
    ask = client.post("/trainer/ask", headers=t3["h"], json={"question": "What is RNR?"})
    assert ask.status_code == 503 and ask.json()["error"]["code"] == "AI_SERVICE_UNAVAILABLE"


def test_lesson_progress_and_tours(client, t3):
    lesson = _ok(client.get("/trainer/lessons/dispose-flow", headers=t3["h"]))
    assert "Needs confirmation" in lesson["body"] and lesson["status"] in ("draft", "approved")
    _ok(client.post("/trainer/lessons/dispose-flow/complete", headers=t3["h"]))
    tours = _ok(client.get("/trainer/tours?route=/dashboard", headers=t3["h"]))
    assert {t["id"] for t in tours} == {"tour-dashboard", "tour-campaign-create"}
    assert all(s["target"] for t in tours for s in t["steps"])
    _ok(client.post("/trainer/tours/tour-dashboard/complete", headers=t3["h"]))
    assert client.get("/trainer/practice-files/..%2Fapp%2Fmain.py", headers=t3["h"]).status_code == 404
    csv = client.get("/trainer/practice-files/practice-leads.csv", headers=t3["h"])
    assert csv.status_code == 200 and csv.text.startswith("Lead Name,Phone Number,Email Address")


def test_manage_reset_progress_clears_only_that_trainee(client):
    from datetime import datetime, timezone

    from app import manage

    now = datetime.now(timezone.utc)
    with SessionLocal() as db:
        for user in ("trainee5", "trainee4"):
            db.add(TaskAttempt(user_name=user, task_id="rc-04-rnr", sandbox_id=user, status="passed", started_at=now))
        db.commit()
    assert manage.main(["reset-progress", "trainee5"]) == 0
    with SessionLocal() as db:
        assert db.query(TaskAttempt).filter_by(user_name="trainee5").count() == 0
        assert db.query(TaskAttempt).filter_by(user_name="trainee4", task_id="rc-04-rnr").count() == 1
        db.query(TaskAttempt).filter_by(user_name="trainee4", task_id="rc-04-rnr").delete()
        db.commit()

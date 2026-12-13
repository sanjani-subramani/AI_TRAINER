"""Phase G: Compliance Guard on the Execution page and Call-to-Lesson on the real call-record model.

Uses the real AI service (offline mode) and a throw-away copy of content/ (see conftest), so generated drafts and
approvals never touch the repo."""
from __future__ import annotations

from pathlib import Path

import pytest
from conftest import SessionLocal, login

from app.config import settings
from app.models import ComplianceFlag
from app.services.sandbox import reset_sandbox

USER = "trainee2"
TRANSCRIPT = """Agent: Good morning, this is Kiran calling from Kodachadri Chits.
Customer: How did you get 7012345678? My PAN is PQRST6789K and email kiran.k@example.com.
Agent: You enquired online. What monthly amount would be comfortable for you?
Customer: Is it safe? My friend lost money in a chit.
Agent: I understand. You can visit our branch, and I will confirm the details and call you back.
Customer: The installment is too high.
Agent: Don't worry, guaranteed returns, your money will double."""


@pytest.fixture(scope="module")
def t2(client):
    headers = login(client, USER)
    yield headers
    with SessionLocal() as db:
        reset_sandbox(db, f"sbx-{USER}")
        db.query(ComplianceFlag).filter(ComplianceFlag.user_name == USER).delete()
        db.commit()


def _ok(res, code=200):
    assert res.status_code == code, res.text
    return res.json()["data"]


def test_compliance_check_and_flags_on_execution_messages(client, t2, supervisor, ai_service):
    checked = _ok(client.post("/trainer/compliance/check", headers=t2, json={"text": "It is only 5,000 a month"}))
    assert not checked["ok"] and checked["flags"][0]["rule"] == "unapproved-number"
    clean = _ok(client.post("/trainer/compliance/check", headers=t2,
                            json={"text": "I will confirm the details and call you back."}))
    assert clean == {"flags": [], "ok": True}

    lead = _ok(client.get("/trainer/crm/queue", headers=t2))["leads"][0]
    cid, lid = lead["campaignId"], lead["leadId"]
    sent = _ok(client.post(f"/trainer/crm/leads/{cid}/{lid}/activity", headers=t2,
                           json={"type": "WHATSAPP", "text": "Guaranteed returns, sir! Join today."}), 201)
    assert sent["compliance"]["checked"] is True
    assert {f["rule"] for f in sent["compliance"]["flags"]} == {"guaranteed-returns"}
    saved = _ok(client.post("/trainer/crm/dispositions", headers=t2, json={
        "campaignId": cid, "leadId": lid, "outcome": "CONNECTED_INTERESTED", "interestLevel": "WARM",
        "notes": "Told her the money is 100% safe"}), 201)
    assert saved["outcome"] == "CONNECTED_INTERESTED" and saved["compliance"]["flags"][0]["rule"] == "no-risk"

    mine = _ok(client.get("/trainer/compliance/flags", headers=t2))
    assert [(f["source"], f["rule"]) for f in mine] == [("DISPOSITION", "no-risk"), ("WHATSAPP", "guaranteed-returns")]
    assert client.get("/trainer/compliance/flags?user=trainee1", headers=t2).status_code == 403
    staff = _ok(client.get(f"/trainer/compliance/flags?user={USER}", headers=supervisor))
    assert len(staff) == 2


def test_compliance_is_skipped_not_blocking_when_ai_is_offline(client, t2, ai_service, monkeypatch):
    monkeypatch.setattr(settings, "ai_service_url", "http://127.0.0.1:9")
    lead = _ok(client.get("/trainer/crm/queue", headers=t2))["leads"][1]
    sent = _ok(client.post(f"/trainer/crm/leads/{lead['campaignId']}/{lead['leadId']}/activity", headers=t2,
                           json={"type": "SMS", "text": "Guaranteed returns"}), 201)
    assert sent["compliance"] == {"flags": [], "checked": False}  # the message is still saved
    res = client.post("/trainer/compliance/check", headers=t2, json={"text": "hello"})
    assert res.status_code == 503 and res.json()["error"]["code"] == "AI_SERVICE_UNAVAILABLE"


def test_call_to_lesson_draft_then_admin_approval_publishes(client, t2, supervisor, admin, ai_service):
    assert client.post("/trainer/call-to-lesson", headers=t2, json={"transcript": TRANSCRIPT}).status_code == 403
    bad = client.post("/trainer/call-to-lesson", headers=supervisor, json={
        "transcript": TRANSCRIPT, "call": {"callStatus": "HUNG"}})
    assert bad.status_code == 400 and "callStatus" in bad.json()["error"]["message"]
    bad = client.post("/trainer/call-to-lesson", headers=supervisor, json={"transcript": TRANSCRIPT, "outcome": "MAYBE"})
    assert bad.status_code == 400

    out = _ok(client.post("/trainer/call-to-lesson", headers=supervisor, json={
        "transcript": TRANSCRIPT, "title": "Safety worry", "outcome": "follow_up",
        "call": {"callId": "CALL-1", "agentPhone": "9123456780", "leadPhone": "7012345678",
                 "callDirection": "outbound", "callStatus": "COMPLETED", "startTime": "2026-12-01T10:00:00+05:30",
                 "endTime": "2026-12-01T10:03:05+05:30", "recordingStatus": "UPLOADED"}}))
    everything = out["lessonMd"] + out["maskedTranscript"] + str(out["persona"]) + str(out["call"])
    for secret in ("7012345678", "9123456780", "PQRST6789K", "kiran.k@example.com", "Kiran"):
        assert secret not in everything, secret
    assert out["call"]["durationSeconds"] == 185 and out["call"]["callDirection"] == "OUTBOUND"
    assert {f["rule"] for f in out["flags"]} >= {"guaranteed-returns", "doubling"}
    assert out["lessonPath"] == "drafts/call-to-lesson/c2l-safety-worry.md" and out["status"] == "draft"

    root = Path(settings.content_dir)
    assert (root / out["lessonPath"]).exists() and "kcpl_api_tests_" in str(root)  # the test copy, not the repo
    drafts = {d["path"]: d["status"] for d in _ok(client.get("/trainer/call-to-lesson", headers=supervisor))}
    assert drafts == {out["lessonPath"]: "draft", out["personaPath"]: "draft"}
    lessons = _ok(client.get("/trainer/overview", headers=t2))["lessons"]
    assert "c2l-safety-worry" not in {x["id"] for x in lessons}  # trainees never see drafts

    # Only an admin approves; approval publishes the lesson and the practice customer.
    no = client.post("/trainer/content/status", headers=supervisor, json={"path": out["lessonPath"], "status": "approved"})
    assert no.status_code == 403
    pub = _ok(client.post("/trainer/content/status", headers=admin, json={"path": out["lessonPath"], "status": "approved"}))
    assert pub["publishedPath"] == "en/uploads/c2l-safety-worry.md"
    lessons = {x["id"]: x for x in _ok(client.get("/trainer/overview", headers=t2))["lessons"]}
    assert lessons["c2l-safety-worry"]["status"] == "approved"
    _ok(client.post("/trainer/content/status", headers=admin, json={"path": out["personaPath"], "status": "approved"}))
    personas = {p["id"] for p in _ok(client.get("/trainer/practice-calls/personas", headers=t2))}
    assert "c2l-safety-worry" in personas
    started = _ok(client.post("/trainer/practice-calls/start", headers=t2, json={"personaId": "c2l-safety-worry"}))
    assert started["reply"]  # the AI service picks the published customer up without a restart

    # Back to draft takes it down again.
    _ok(client.post("/trainer/content/status", headers=admin, json={"path": out["personaPath"], "status": "draft"}))
    assert not (root / "personas" / "c2l-safety-worry.yaml").exists()


def test_recording_needs_local_speech_to_text(client, supervisor, ai_service):
    res = client.post("/trainer/call-to-lesson/transcribe", headers=supervisor,
                      files={"audio": ("call.wav", b"RIFF....WAVEfmt ", "audio/wav")}, data={"language": "en"})
    assert res.status_code == 503 and "never sent to an online service" in res.json()["error"]["message"]

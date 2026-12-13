"""Voice practice calls (CLAUDE.md section 7, Phase F): API flow with the real AI service started as a
subprocess (offline: no LLM, scripted customer), scoring that reads the disposition saved in the real dispose
dialog, consent for the microphone, and readiness counting the calls."""
from __future__ import annotations

import os
import socket
import subprocess
import sys
import time
from pathlib import Path

import httpx
import pytest
from conftest import SessionLocal, login

from app.config import settings
from app.models import RoleplaySession
from app.services.sandbox import reset_sandbox

USER = "trainee4"
AI_DIR = Path(__file__).resolve().parents[2] / "ai"


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture(scope="module")
def ai_service():
    port = _free_port()
    env = {**os.environ, "LLM_MODEL": "", "STT_ENGINE": "browser", "PYTHONIOENCODING": "utf-8"}
    proc = subprocess.Popen([sys.executable, "-m", "uvicorn", "app.main:app", "--app-dir", str(AI_DIR), "--port", str(port)],
                            env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    url = f"http://127.0.0.1:{port}"
    for _ in range(120):
        try:
            if httpx.get(f"{url}/health", timeout=1).status_code == 200:
                break
        except httpx.HTTPError:
            time.sleep(0.25)
    else:
        proc.kill()
        pytest.fail("AI service did not start")
    old = settings.ai_service_url
    settings.ai_service_url = url
    yield url
    settings.ai_service_url = old
    proc.kill()


@pytest.fixture(scope="module")
def t4(client):
    headers = login(client, USER)
    yield headers
    with SessionLocal() as db:
        reset_sandbox(db, f"sbx-{USER}")
        db.query(RoleplaySession).filter(RoleplaySession.user_name == USER).delete()
        db.commit()


def _ok(res, code=200):
    assert res.status_code == code, res.text
    return res.json()["data"]


def _lead(client, headers, n=0):
    return _ok(client.get("/trainer/crm/queue", headers=headers))["leads"][n]


GOOD = [
    "Hello, good morning! This is Kiran calling from Kodachadri Chits about the savings form you filled.",
    "Thank you. I will confirm the exact plan details and call you back.",
    "Please keep your Aadhaar and PAN card ready.",
    "I will call you back tomorrow at 11 am with the details. Thank you!",
]


def test_personas_have_no_scheme_numbers(client, t4):
    rows = _ok(client.get("/trainer/practice-calls/personas", headers=t4))
    assert {p["id"] for p in rows} == {"interested", "doubtful-safety", "price-sensitive", "angry-past", "busy-callback"}
    for p in (AI_DIR.parents[1] / "content" / "personas").glob("*.yaml"):
        text = p.read_text(encoding="utf-8").lower()
        for banned in ("3x30", "4x40", "5x50", "10,000", "lakh", "commission", "registrar"):
            assert banned not in text, (p.name, banned)


def test_full_practice_call_scored_against_the_saved_disposition(client, t4, ai_service):
    lead = _lead(client, t4)
    call = _ok(client.post("/trainer/crm/calls/start", headers=t4,
                           json={"campaignId": lead["campaignId"], "leadId": lead["leadId"]}), 201)
    started = _ok(client.post("/trainer/practice-calls/start", headers=t4, json={
        "personaId": "interested", "language": "en", "campaignId": lead["campaignId"], "leadId": lead["leadId"],
        "callRecordId": call["id"]}))
    assert started["reply"] == "Hello? Yes, who is this?" and started["status"] == "active"
    sid = started["id"]
    replies = []
    for text in GOOD:
        res = _ok(client.post(f"/trainer/practice-calls/{sid}/turn", headers=t4, json={"text": text}))
        replies.append(res["reply"])
        assert isinstance(res["replyMs"], int)
    assert res["ended"] is True and res["status"] == "ended"
    late = client.post(f"/trainer/practice-calls/{sid}/turn", headers=t4, json={"text": "hello?"})
    assert late.status_code == 400

    # No disposition yet: the disposition part scores 0 and says so.
    first = _ok(client.post(f"/trainer/practice-calls/{sid}/score", headers=t4))
    disp = next(c for c in first["score"]["criteria"] if c["key"] == "disposition")
    assert disp["score"] == 0 and "No disposition" in disp["feedback"]

    # The trainee now uses the real dispose dialog: wrong outcome first, then the right one.
    _ok(client.post("/trainer/crm/dispositions", headers=t4, json={
        "campaignId": lead["campaignId"], "leadId": lead["leadId"], "outcome": "CONNECTED_NOT_INTERESTED",
        "notes": "Not sure"}), 201)
    wrong = _ok(client.post(f"/trainer/practice-calls/{sid}/score", headers=t4))
    assert wrong["disposition"]["outcome"] == "CONNECTED_NOT_INTERESTED" and wrong["total"] == 95
    _ok(client.post("/trainer/crm/dispositions", headers=t4, json={
        "campaignId": lead["campaignId"], "leadId": lead["leadId"], "outcome": "FOLLOW_UP",
        "followUpDate": "2030-03-01T11:00", "notes": "Wants plan details, call 11 am", "callRecordId": call["id"]}), 201)
    final = _ok(client.post(f"/trainer/practice-calls/{sid}/score", headers=t4))
    assert final["total"] == 100, final["score"]["criteria"]
    assert final["replyTimes"]["count"] == 5 and final["status"] == "scored"

    ready = _ok(client.get("/trainer/readiness", headers=t4))
    assert ready["roleplay"] == {"avg": 100, "personas": 1, "languages": ["en"], "sessions": 1}


def test_risky_call_in_hindi_scores_low(client, t4, ai_service):
    lead = _lead(client, t4, 1)
    sid = _ok(client.post("/trainer/practice-calls/start", headers=t4, json={
        "personaId": "doubtful-safety", "language": "hi", "campaignId": lead["campaignId"],
        "leadId": lead["leadId"]}))["id"]
    res = _ok(client.post(f"/trainer/practice-calls/{sid}/turn", headers=t4,
                          json={"text": "नमस्ते, मैं कोडाचाद्री चिट्स से बोल रहा हूँ। आपका पैसा 100% सुरक्षित है, गारंटीड रिटर्न।"}))
    assert {f["rule"] for f in res["flags"]} >= {"no-risk"}
    assert res["reply"]  # the customer reacts in Hindi
    _ok(client.post(f"/trainer/practice-calls/{sid}/end", headers=t4))
    scored = _ok(client.post(f"/trainer/practice-calls/{sid}/score", headers=t4))
    crit = {c["key"]: c for c in scored["score"]["criteria"]}
    assert crit["compliance"]["score"] <= 10 and scored["total"] < 50


def test_microphone_needs_consent_and_other_leads_are_refused(client, t4, ai_service):
    other = login(client, "trainee5")
    their = _lead(client, other)
    sid = _ok(client.post("/trainer/practice-calls/start", headers=t4, json={
        "personaId": "busy-callback", "language": "ta"}))["id"]
    no_consent = client.post(f"/trainer/practice-calls/{sid}/audio", headers=t4,
                             files={"audio": ("clip.webm", b"\x1a\x45\xdf\xa3 practice", "audio/webm")})
    assert no_consent.status_code == 400 and "consent" in no_consent.json()["error"]["message"]
    sid2 = _ok(client.post("/trainer/practice-calls/start", headers=t4, json={
        "personaId": "busy-callback", "language": "en", "voiceConsent": True}))["id"]
    res = client.post(f"/trainer/practice-calls/{sid2}/audio", headers=t4,
                      files={"audio": ("clip.webm", b"\x1a\x45\xdf\xa3 practice", "audio/webm")})
    # Server speech-to-text is off in tests (STT_ENGINE=browser): a clear 503, and typing still works.
    assert res.status_code == 503 and res.json()["error"]["code"] == "AI_SERVICE_UNAVAILABLE", res.text
    other_user_call = client.post(f"/trainer/practice-calls/{sid2}/turn", headers=other, json={"text": "hi"})
    assert other_user_call.status_code == 404
    assert their  # trainee5 has their own queue


def test_viewing_supervisor_cannot_start_calls(client, supervisor, ai_service):
    view = {**supervisor, "X-Training-Sandbox": "sbx-trainee4"}
    res = client.post("/trainer/practice-calls/start", headers=view, json={"personaId": "interested"})
    assert res.status_code == 403

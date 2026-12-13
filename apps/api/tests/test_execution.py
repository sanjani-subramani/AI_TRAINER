"""Execution page backend (clone-only /trainer/crm/*) and dialer call records (CLAUDE.md 6.5, 6.6)."""
from __future__ import annotations

import pytest
from conftest import SessionLocal, login

from app.services.sandbox import reset_sandbox

QUEUE_KEYS = {"id", "campaignId", "leadId", "generatedDate", "contactNumber", "customerName", "campaignName",
              "product", "branch", "zone", "subzone", "route", "leadsGeneratedBy", "address", "emailId", "initiator",
              "wings", "allocatedPerson", "assignedDate", "status", "leadStatus", "followUpDate", "remarks",
              "lastOutcome"}


@pytest.fixture()
def t2(client):
    headers = login(client, "trainee2")
    yield headers
    with SessionLocal() as db:
        reset_sandbox(db, "sbx-trainee2")


def _queue(client, headers, campaign_id=None):
    url = "/trainer/crm/queue" + (f"?campaignId={campaign_id}" if campaign_id else "")
    res = client.get(url, headers=headers)
    assert res.status_code == 200, res.text
    return res.json()["data"]


def test_queue_has_my_active_leads(client, t2):
    q = _queue(client, t2)
    assert {c["id"] for c in q["campaigns"]} == {1, 2}
    assert q["employeeCode"] == "KCEM0004" and q["employeeName"] == "Trainee Two"
    assert len(q["leads"]) == 6 + 3
    lead = q["leads"][0]
    assert set(lead.keys()) == QUEUE_KEYS
    assert lead["leadStatus"] == "ACTIVE" and lead["allocatedPerson"] == "Trainee Two-KCEM0004"
    assert lead["branch"] == "MYSURU" and lead["zone"] == "Zone 1"
    only_one = _queue(client, t2, 1)
    assert len(only_one["leads"]) == 6 and {r["campaignId"] for r in only_one["leads"]} == {1}


def test_call_disposition_follow_up(client, t2):
    lead = _queue(client, t2, 1)["leads"][0]
    start = client.post("/trainer/crm/calls/start", headers=t2,
                        json={"campaignId": lead["campaignId"], "leadId": lead["leadId"]})
    assert start.status_code == 201, start.text
    call = start.json()["data"]
    assert call["callUuid"].startswith("SIM-") and call["simulated"] is True
    assert call["callDirection"] == "OUTBOUND" and call["leadPhone"] == lead["contactNumber"]
    assert call["agentEmployeeId"] == "KCEM0004" and call["recordingStatus"] == "NOT_EXPECTED"
    ended = client.post(f"/trainer/crm/calls/{call['id']}/end", headers=t2, json={"callStatus": "COMPLETED"}).json()["data"]
    assert ended["callStatus"] == "COMPLETED" and ended["durationSeconds"] >= 0 and ended["endTime"]

    missing_date = client.post("/trainer/crm/dispositions", headers=t2, json={
        "campaignId": lead["campaignId"], "leadId": lead["leadId"], "outcome": "FOLLOW_UP"})
    assert missing_date.status_code == 400
    res = client.post("/trainer/crm/dispositions", headers=t2, json={
        "campaignId": lead["campaignId"], "leadId": lead["leadId"], "outcome": "FOLLOW_UP",
        "followUpDate": "2030-02-05T14:30", "productInterest": "General", "notes": "Call after 5 PM",
        "callRecordId": call["id"], "duration": "00.01.10"})
    assert res.status_code == 201, res.text
    d = res.json()["data"]
    assert d["substatus"] == "NOT_NOW" and d["status"] == "ACTIVE"  # status never changes from the dialog
    assert d["followUpAt"] == "2030-02-05T09:00:00Z"  # 14:30 IST

    after = next(r for r in _queue(client, t2, 1)["leads"] if r["leadId"] == lead["leadId"])
    assert after["status"] == "NOT_NOW" and after["followUpDate"] == "05-02-2030 14:30"
    assert after["remarks"] == "Call after 5 PM"

    activity = client.get(f"/trainer/crm/leads/{lead['campaignId']}/{lead['leadId']}/activity", headers=t2).json()["data"]
    types = [a["type"] for a in activity["activities"]]
    assert types[:2] == ["DISPOSITION", "CALL"]
    assert activity["activities"][0]["outcomeLabel"] == "Call Back / Follow Up Required"
    assert activity["history"][0]["reason"] == "Initial Assignment"
    assert activity["history"][0]["toEmployee"] == "Trainee Two (KCEM0004)"


@pytest.mark.parametrize("outcome,level,expected", [
    ("CONNECTED_INTERESTED", "HOT", "HOT"),
    ("CONNECTED_INTERESTED", "WARM", "WARM"),
    ("CONNECTED_NOT_INTERESTED", None, "NOT_INTERESTED"),
    ("RNR", None, "RNR"),
    ("BUSY", None, "RNR"),
])
def test_disposition_mapping(client, t2, outcome, level, expected):
    lead = _queue(client, t2, 2)["leads"][0]
    res = client.post("/trainer/crm/dispositions", headers=t2, json={
        "campaignId": lead["campaignId"], "leadId": lead["leadId"], "outcome": outcome, "interestLevel": level})
    assert res.status_code == 201, res.text
    assert res.json()["data"]["substatus"] == expected
    listed = client.post(f"/api/v1/campaigns/{lead['campaignId']}/leads/list", headers=t2,
                         json={"searchCriteriaList": [{"filterKey": "substatus", "operation": "EQUAL", "value": expected}]})
    assert lead["leadId"] in [r["id"] for r in listed.json()["data"]["data"]]


def test_interested_needs_hot_or_warm_and_wrong_number_keeps_substatus(client, t2):
    lead = _queue(client, t2, 1)["leads"][0]
    bad = client.post("/trainer/crm/dispositions", headers=t2, json={
        "campaignId": lead["campaignId"], "leadId": lead["leadId"], "outcome": "CONNECTED_INTERESTED"})
    assert bad.status_code == 400
    before = lead["status"] or None
    wrong = client.post("/trainer/crm/dispositions", headers=t2, json={
        "campaignId": lead["campaignId"], "leadId": lead["leadId"], "outcome": "WRONG_NUMBER", "notes": "Number unused"})
    assert wrong.json()["data"]["substatus"] == before


def test_trainee_cannot_work_someone_elses_lead(client, t2):
    q1 = _queue(client, login(client, "trainee1"), 1)["leads"][0]
    res = client.post("/trainer/crm/dispositions", headers=t2, json={
        "campaignId": q1["campaignId"], "leadId": q1["leadId"], "outcome": "RNR"})
    assert res.status_code == 400 and res.json()["error"]["code"] == "LEAD_NOT_ASSIGNED"


def test_comments_simulated_messages_and_attachments(client, t2):
    lead = _queue(client, t2, 1)["leads"][1]
    base = f"/trainer/crm/leads/{lead['campaignId']}/{lead['leadId']}"
    c = client.post(f"{base}/activity", headers=t2, json={"type": "COMMENT", "text": "Asked for brochure"})
    assert c.status_code == 201 and c.json()["data"]["simulated"] is False
    w = client.post(f"{base}/activity", headers=t2, json={"type": "WHATSAPP", "text": "Hello"}).json()["data"]
    assert w["simulated"] is True  # saved to the activity log, never sent
    e = client.post(f"{base}/activity", headers=t2, json={"type": "EMAIL", "subject": "Details", "text": "Hi"}).json()
    assert e["data"]["subject"] == "Details"
    up = client.post(f"{base}/attachments", headers=t2, files={"file": ("note.pdf", b"%PDF-1.4 test", "application/pdf")})
    assert up.status_code == 201, up.text
    assert up.json()["data"]["fileUrl"].startswith(f"lead-attachments/{lead['campaignId']}-{lead['leadId']}/")
    bad = client.post(f"{base}/attachments", headers=t2, files={"file": ("x.exe", b"MZ", "application/x-msdownload")})
    assert bad.status_code == 415
    acts = client.get(f"{base}/activity", headers=t2).json()["data"]["activities"]
    assert [a["type"] for a in acts][:4] == ["ATTACHMENT", "EMAIL", "WHATSAPP", "COMMENT"]


def test_supervisor_can_view_trainee_activity_read_only(client, supervisor, t2):
    lead = _queue(client, t2, 1)["leads"][0]
    view = {**supervisor, "X-Training-Sandbox": "sbx-trainee2"}
    res = client.get(f"/trainer/crm/leads/{lead['campaignId']}/{lead['leadId']}/activity", headers=view)
    assert res.status_code == 200
    blocked = client.post("/trainer/crm/dispositions", headers=view, json={
        "campaignId": lead["campaignId"], "leadId": lead["leadId"], "outcome": "RNR"})
    assert blocked.status_code == 403


def test_webhook_call_record_upsert(client, t2):
    lead = _queue(client, t2, 1)["leads"][0]
    first = client.post("/api/v1/webhook/dialer/call-record", headers=t2, data={
        "callId": "practice-001", "leadPhone": "+91 " + lead["contactNumber"], "callDirection": "outbound",
        "startTime": "2026-01-10T10:00:00Z", "endTime": "2026-01-10T10:02:30Z"})
    assert first.status_code == 201, first.text
    rec = first.json()["data"]
    assert rec["durationSeconds"] == 150 and rec["leadId"] == lead["leadId"] and rec["callDirection"] == "OUTBOUND"
    assert rec["callStatus"] is None
    # same call again: only empty fields are filled, existing ones are kept
    second = client.post("/api/v1/webhook/dialer/call-record", headers=t2, data={
        "callId": "practice-001", "callStatus": "completed", "durationSeconds": "999", "recordingExpected": "true"})
    rec2 = second.json()["data"]
    assert rec2["id"] == rec["id"] and rec2["callStatus"] == "COMPLETED" and rec2["durationSeconds"] == 150
    assert rec2["recordingStatus"] == "PENDING"
    for data, message in (({"callId": "bad id!"}, "callId must be 1-64 characters of letters, digits, '.', '_' or '-'"),
                          ({}, "callId is required"),
                          ({"callId": "x1", "colour": "red"}, None)):
        bad = client.post("/api/v1/webhook/dialer/call-record", headers=t2, data=data)
        assert bad.status_code == 400
        if message:
            assert bad.json()["error"]["message"] == message
    assert client.get("/api/v1/webhook/dialer/health").json()["data"]["status"] == "UP"

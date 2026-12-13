"""Contract and rule tests for campaigns, leads, import, assignment, status moves and stats (CLAUDE.md 5, 6.1, 6.2, 6.7).

Each test works in the supervisor's or admin's own sandbox and resets it afterwards.
"""
from __future__ import annotations

import io
import json
from datetime import date, timedelta

import pytest
from conftest import SessionLocal

from app.models import Employee, LeadAssignmentHistory
from app.services.sandbox import reset_sandbox
from app.services.stats import build_trend_chart, nice_interval_ceil, y_axis_values

ENVELOPE_ERROR_KEYS = ["message", "status", "success", "error"]


@pytest.fixture()
def clean_supervisor():
    yield
    with SessionLocal() as db:
        reset_sandbox(db, "sbx-supervisor")


@pytest.fixture()
def clean_admin():
    yield
    with SessionLocal() as db:
        reset_sandbox(db, "sbx-admin")


def _campaign(client, headers, name="Pongal Callbacks", **extra):
    body = {"name": name, "category": "Festival", "priority": "HIGH", "campaignDate": "15-01-2026", **extra}
    return client.post("/api/v1/campaigns/create", json=body, headers=headers)


def _emp_ids(sandbox: str, codes: list[str]) -> list[int]:
    with SessionLocal() as db:
        rows = db.query(Employee).filter(Employee.sandbox_id == sandbox, Employee.employee_id.in_(codes)).all()
        by_code = {e.employee_id: e.id for e in rows}
    return [by_code[c] for c in codes]


def _leads(client, headers, cid, criteria=None, size=200):
    body = {"pagination": {"pageNumber": 0, "recordsPerPage": size, "status": "ON", "sortBy": "id",
                           "sortMode": "ASC"}, "searchCriteriaList": criteria or []}
    res = client.post(f"/api/v1/campaigns/{cid}/leads/list", json=body, headers=headers)
    assert res.status_code == 200, res.text
    return res.json()["data"]["data"]


# ----------------------------------------------------------------------------- campaigns
def test_campaign_create_get_update_list(client, supervisor, clean_supervisor):
    res = _campaign(client, supervisor)
    assert res.status_code == 201
    body = res.json()
    assert body["success"] is True
    c = body["data"]
    assert list(c.keys()) == ["id", "name", "category", "priority", "campaignDate", "logoUrl", "createdBy",
                              "updatedBy", "createdAt", "updatedAt"]
    assert c["campaignDate"] == "15-01-2026" and c["priority"] == "HIGH"
    assert c["createdBy"] == "KCEM0002"  # audit field comes from the login, never from the request
    assert c["updatedBy"] is None and c["createdAt"].endswith("Z")

    dup = _campaign(client, supervisor, name="  pongal CALLBACKS ")
    assert dup.status_code == 400
    assert dup.json()["error"] == {"code": "CAMPAIGN_ALREADY_EXISTS", "message": "A campaign with this name already exists"}

    got = client.get(f"/api/v1/campaigns/get/{c['id']}", headers=supervisor).json()["data"]
    assert got["name"] == "Pongal Callbacks"

    upd = client.post(f"/api/v1/campaigns/update/{c['id']}", headers=supervisor,
                      json={"name": "Pongal Callbacks 2", "category": "Festival", "priority": "LOW",
                            "campaignDate": "16-01-2026"}).json()["data"]
    assert upd["priority"] == "LOW" and upd["updatedBy"] == "KCEM0002"

    listed = client.get("/api/v1/campaigns/list", headers=supervisor).json()["data"]
    row = next(r for r in listed if r["id"] == c["id"])
    assert row["name"] == "Pongal Callbacks 2" and row["category"] is None and row["priority"] is None

    missing = client.get("/api/v1/campaigns/get/9999", headers=supervisor)
    assert missing.status_code == 404
    assert list(missing.json().keys()) == ENVELOPE_ERROR_KEYS
    assert missing.json()["error"]["code"] == "CAMPAIGN_NOT_FOUND"
    assert missing.json()["message"] == "Campaign not found: 9999"


def test_campaign_validation_messages(client, supervisor):
    res = client.post("/api/v1/campaigns/create", json={"name": " ", "priority": "HIGH"}, headers=supervisor)
    assert res.status_code == 400
    err = res.json()["error"]
    assert err["code"] == "VALIDATION_ERROR"
    assert "name is required" in err["message"] and "category is required" in err["message"]
    assert "campaignDate is required" in err["message"]


def test_campaign_create_multipart_with_lead_file(client, supervisor, clean_supervisor):
    csv_text = "Lead Name,Phone Number,Email Address\nAsha Test,+91-80009 00001,asha@example.com\n"
    files = {
        "campaign": ("blob", json.dumps({"name": "Multipart Drive", "category": "Walk-in", "priority": "MEDIUM",
                                         "campaignDate": "01-02-2026"}), "application/json"),
        "file": ("leads.csv", csv_text.encode(), "text/csv"),
    }
    res = client.post("/api/v1/campaigns/create", files=files, headers=supervisor)
    assert res.status_code == 201, res.text
    cid = res.json()["data"]["id"]
    rows = _leads(client, supervisor, cid)
    assert [r["phoneNumber"] for r in rows] == ["8000900001"]


def test_trainee_cannot_create_campaign(client, trainee):
    res = _campaign(client, trainee, name="Not allowed")
    assert res.status_code == 403
    assert res.json()["error"]["code"] == "PERMISSION_DENIED"


# ----------------------------------------------------------------------------- leads add / import / update
def test_add_leads_outcomes(client, supervisor, clean_supervisor):
    cid = _campaign(client, supervisor).json()["data"]["id"]
    existing_phone = _leads(client, supervisor, 1)[0]["phoneNumber"]
    body = {"leads": [
        {"name": "New Person", "phone": "+91 80009-11111", "email": "new.person@example.com", "product": "General Inquiry"},
        {"name": "Same Again", "phone": "8000911111", "email": "same@example.com"},
        {"name": "Reused", "phone": existing_phone, "email": "reused@example.com"},
        {"name": "Bad Phone", "phone": "12345", "email": "bad@example.com"},
        {"name": "Bad Email", "phone": "8000922222", "email": "not-an-email"},
    ]}
    res = client.post(f"/api/v1/campaigns/{cid}/leads/add", json=body, headers=supervisor)
    assert res.status_code == 201, res.text
    s = res.json()["data"]
    assert list(s.keys()) == ["campaignId", "totalRecords", "imported", "duplicates", "skipped", "records"]
    assert (s["totalRecords"], s["imported"], s["duplicates"], s["skipped"]) == (5, 2, 1, 2)
    assert [r["detail"] for r in s["records"]] == ["new lead", "duplicate in campaign", "reused existing lead",
                                                   "invalid phone", "invalid email"]
    assert [r["outcome"] for r in s["records"]] == ["IMPORTED", "DUPLICATE", "IMPORTED", "SKIPPED", "SKIPPED"]
    assert s["records"][0]["row"] is None
    # adding the same file again: everything already in the campaign is a duplicate
    again = client.post(f"/api/v1/campaigns/{cid}/leads/add", json={"leads": body["leads"][:1]}, headers=supervisor)
    assert again.json()["data"]["duplicates"] == 1

    empty = client.post(f"/api/v1/campaigns/{cid}/leads/add", json={"leads": []}, headers=supervisor)
    assert empty.status_code == 400 and empty.json()["error"]["message"] == "leads must not be empty"


def _xlsx(rows):
    from openpyxl import Workbook
    wb = Workbook()
    ws = wb.active
    ws.append(["Lead Name", "Phone Number", "Email Address"])
    for r in rows:
        ws.append(list(r))
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def _docx(rows):
    from docx import Document
    doc = Document()
    table = doc.add_table(rows=1, cols=3)
    for cell, text in zip(table.rows[0].cells, ["Lead Name", "Phone Number", "Email Address"]):
        cell.text = text
    for r in rows:
        cells = table.add_row().cells
        for cell, text in zip(cells, r):
            cell.text = str(text)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


@pytest.mark.parametrize("kind", ["csv", "xlsx", "docx"])
def test_import_file_types(client, supervisor, clean_supervisor, kind):
    cid = _campaign(client, supervisor, name=f"Import {kind}").json()["data"]["id"]
    rows = [("Ravi Practice", "8000933331", "ravi@example.com"), ("Ravi Practice", "8000933331", "ravi@example.com"),
            ("", "8000933332", "x@example.com")]
    if kind == "csv":
        data = ("Lead Name,Phone Number,Email Address\n" + "\n".join(",".join(r) for r in rows) + "\n").encode()
    elif kind == "xlsx":
        data = _xlsx(rows)
    else:
        data = _docx(rows)
    res = client.post(f"/api/v1/campaigns/{cid}/leads/import", files={"file": (f"leads.{kind}", data)},
                      headers=supervisor)
    assert res.status_code == 201, res.text
    s = res.json()["data"]
    assert (s["totalRecords"], s["imported"], s["duplicates"], s["skipped"]) == (3, 1, 1, 1)
    assert [r["row"] for r in s["records"]] == [1, 2, 3]
    assert s["records"][2]["detail"] == "name is required"


def test_import_rejects_unknown_type(client, supervisor, clean_supervisor):
    cid = _campaign(client, supervisor, name="Bad type").json()["data"]["id"]
    res = client.post(f"/api/v1/campaigns/{cid}/leads/import", files={"file": ("leads.txt", b"a\nb")},
                      headers=supervisor)
    assert res.status_code == 400
    assert res.json()["error"]["message"] == "Unsupported lead file type: 'txt'. Supported types: csv, xlsx, xls, docx, pdf."


def test_update_lead_phone_must_be_unique(client, supervisor, clean_supervisor):
    rows = _leads(client, supervisor, 3)
    first, second = rows[0], rows[1]
    res = client.post(f"/api/v1/campaigns/3/leads/update/{first['id']}", headers=supervisor,
                      json={"name": "Changed Name", "phone": second["phoneNumber"], "email": "c@example.com"})
    assert res.status_code == 409
    assert res.json()["error"]["code"] == "LEAD_PHONE_ALREADY_EXISTS"
    ok_res = client.post(f"/api/v1/campaigns/3/leads/update/{first['id']}", headers=supervisor,
                         json={"name": "Changed Name", "phone": "+91 " + first["phoneNumber"], "email": "c@example.com"})
    assert ok_res.status_code == 200
    lead = ok_res.json()["data"]
    assert list(lead.keys()) == ["id", "campaignId", "name", "phone", "email", "address", "product", "status",
                                 "assignedEmployeeId", "assignedAt", "createdBy", "updatedBy", "createdAt", "updatedAt"]
    assert lead["name"] == "Changed Name" and lead["updatedBy"] == "KCEM0002"
    nf = client.post("/api/v1/campaigns/3/leads/update/99999", headers=supervisor,
                     json={"name": "x", "phone": "8000000000", "email": "x@example.com"})
    assert nf.status_code == 404 and nf.json()["error"]["code"] == "LEAD_NOT_IN_CAMPAIGN"


# ----------------------------------------------------------------------------- list and filters
def test_lead_list_shape_and_filters(client, trainee):
    page = client.post("/api/v1/campaigns/1/leads/list", headers=trainee,
                       json={"pagination": {"pageNumber": 0, "recordsPerPage": 5, "status": "ON", "sortBy": "id",
                                            "sortMode": "ASC"}, "searchCriteriaList": []}).json()["data"]
    assert set(page.keys()) == {"data", "totalNoOfData", "aggrigates"}
    assert page["totalNoOfData"] == 70 and len(page["data"]) == 5
    assert set(page["data"][0].keys()) == {
        "id", "customerName", "phoneNumber", "email", "address", "product", "leadsGeneratedBy", "leadsGeneratedByName",
        "generatedDate", "leadStatus", "substatus", "campaignId", "employeeId", "campaignName", "campaignStatus",
        "branch", "assignedEmployeeDbId", "assignedEmployeeName"}
    [me] = _emp_ids("sbx-trainee1", ["KCEM0003"])
    mine = _leads(client, trainee, 1, [{"filterKey": "employeeId", "operation": "EQUAL", "value": me},
                                       {"filterKey": "leadStatus", "operation": "EQUAL", "value": "ACTIVE"}])
    assert len(mine) == 6 and all(r["assignedEmployeeName"] == "Trainee One" for r in mine)
    assert all(r["branch"] == "MYSURU" for r in mine)
    # campaignId 0 = across all campaigns (getLeadsByEmployee)
    across = _leads(client, trainee, 0, [{"filterKey": "employeeId", "operation": "EQUAL", "value": me}])
    assert {r["campaignId"] for r in across} == {1, 2}
    unknown = client.post("/api/v1/campaigns/1/leads/list", headers=trainee,
                          json={"searchCriteriaList": [{"filterKey": "x", "operation": "LIKE", "value": "1"}]})
    assert unknown.status_code == 400


# ----------------------------------------------------------------------------- assignment
def test_round_robin_assignment_and_history(client, supervisor, clean_supervisor):
    sbx = "sbx-supervisor"
    unallocated = [r["id"] for r in _leads(client, supervisor, 3)][:6]
    emp_ids = _emp_ids(sbx, ["KCEM0003", "KCEM0004", "KCEM0005"])
    res = client.post("/api/v1/campaigns/3/assignment", headers=supervisor,
                      json={"employeeIds": emp_ids, "leadIds": unallocated, "isReassign": False})
    assert res.status_code == 200, res.text
    out = res.json()["data"]
    assert [r["assignedEmployeeId"] for r in out] == emp_ids * 2  # round-robin, in the order given
    assert all(r["status"] == "ACTIVE" for r in out)
    with SessionLocal() as db:
        hist = db.query(LeadAssignmentHistory).filter(LeadAssignmentHistory.sandbox_id == sbx,
                                                      LeadAssignmentHistory.lead_id == unallocated[0]).all()
        assert [(h.reason, h.old_status, h.new_status, h.assigned_by_user_id, h.to_employee_id) for h in hist] == [
            ("Initial Assignment", "UNALLOCATED", "ACTIVE", "KCEM0002", emp_ids[0])]

    # a different employee without isReassign -> LEAD_ALREADY_ASSIGNED
    clash = client.post("/api/v1/campaigns/3/assignment", headers=supervisor,
                        json={"employeeIds": [emp_ids[1]], "leadIds": [unallocated[0]], "isReassign": False})
    assert clash.status_code == 409
    assert clash.json()["error"] == {"code": "LEAD_ALREADY_ASSIGNED",
                                     "message": f"Lead is already assigned to a different employee. Lead id: {unallocated[0]}"}

    # reassign keeps the status and writes the reassignment reason
    client.post("/api/v1/campaigns/3/leads/status", headers=supervisor,
                json={"campaignId": 3, "leadId": unallocated[0], "toStatus": "CONVERTED"})
    re_res = client.post("/api/v1/campaigns/3/assignment", headers=supervisor,
                         json={"employeeIds": [emp_ids[1]], "leadIds": [unallocated[0]], "isReassign": True}).json()
    assert re_res["data"][0]["status"] == "CONVERTED" and re_res["data"][0]["assignedEmployeeId"] == emp_ids[1]
    with SessionLocal() as db:
        last = db.query(LeadAssignmentHistory).filter(LeadAssignmentHistory.sandbox_id == sbx,
                                                      LeadAssignmentHistory.lead_id == unallocated[0]) \
            .order_by(LeadAssignmentHistory.id.desc()).first()
        assert last.reason == f"Reassigned from Employee {emp_ids[0]} to Employee {emp_ids[1]}"

    for body, message in (({"employeeIds": [], "employeeFilter": None, "leadIds": [1]},
                           "employeeIds or employeeFilter is required"),
                          ({"employeeIds": emp_ids, "leadIds": []}, "leadIds or leadFilter is required")):
        bad = client.post("/api/v1/campaigns/3/assignment", headers=supervisor, json=body)
        assert bad.status_code == 400 and bad.json()["error"]["message"] == message


def test_assignment_with_filters(client, supervisor, clean_supervisor):
    emp_ids = _emp_ids("sbx-supervisor", ["KCEM0004", "KCEM0005"])
    lead_filter = {"pagination": {"pageNumber": 0, "recordsPerPage": 4, "status": "ON", "sortBy": "id", "sortMode": "ASC"},
                   "searchCriteriaList": [{"filterKey": "leadStatus", "operation": "EQUAL", "value": "UNALLOCATED"}]}
    res = client.post("/api/v1/campaigns/3/assignment", headers=supervisor,
                      json={"employeeIds": emp_ids, "leadFilter": lead_filter})
    assert res.status_code == 200
    assert len(res.json()["data"]) == 30  # pagination is switched OFF for the filter, like the real service
    mismatch = client.post("/api/v1/campaigns/2/assignment", headers=supervisor, json={
        "employeeIds": [99999], "leadIds": [1],
        "employeeFilter": {"searchCriteriaList": [{"filterKey": "employeeId", "operation": "CONTAINS", "value": "KCEM000"}]}})
    assert mismatch.status_code == 400
    assert mismatch.json()["error"]["message"].startswith("Employee ID mismatch.")


# ----------------------------------------------------------------------------- status moves
def test_status_moves_clear_fields(client, supervisor, clean_supervisor):
    rows = _leads(client, supervisor, 1, [{"filterKey": "leadStatus", "operation": "EQUAL", "value": "ACTIVE"},
                                          {"filterKey": "substatus", "operation": "EQUAL", "value": "HOT"}])
    lead = rows[0]
    res = client.post("/api/v1/campaigns/1/leads/status", headers=supervisor,
                      json={"campaignId": 1, "leadId": lead["id"], "toStatus": "UNALLOCATED"})
    assert res.status_code == 200
    data = res.json()["data"]
    assert data["status"] == "UNALLOCATED" and data["assignedEmployeeId"] is None and data["assignedAt"] is None
    after = next(r for r in _leads(client, supervisor, 1) if r["id"] == lead["id"])
    assert after["substatus"] is None and after["assignedEmployeeName"] is None
    with SessionLocal() as db:
        h = db.query(LeadAssignmentHistory).filter(LeadAssignmentHistory.sandbox_id == "sbx-supervisor",
                                                   LeadAssignmentHistory.lead_id == lead["id"]) \
            .order_by(LeadAssignmentHistory.id.desc()).first()
        assert (h.reason, h.old_status, h.new_status, h.unassigned_at is not None) == (
            "Status changed from ACTIVE to UNALLOCATED", "ACTIVE", "UNALLOCATED", True)

    # CONVERTED clears only the sub-status
    other = next(r for r in _leads(client, supervisor, 1, [{"filterKey": "substatus", "operation": "EQUAL", "value": "WARM"}]))
    conv = client.post("/api/v1/campaigns/1/leads/status", headers=supervisor,
                       json={"campaignId": 1, "leadId": other["id"], "toStatus": "CONVERTED"}).json()["data"]
    assert conv["status"] == "CONVERTED" and conv["assignedEmployeeId"] is not None

    mismatch = client.post("/api/v1/campaigns/1/leads/status", headers=supervisor,
                           json={"campaignId": 2, "leadId": lead["id"], "toStatus": "ACTIVE"})
    assert mismatch.status_code == 400
    assert mismatch.json()["error"]["message"] == "Campaign ID in path must match Campaign ID in payload"
    bulk_no_from = client.post("/api/v1/campaigns/1/leads/status", headers=supervisor,
                               json={"campaignId": 1, "toStatus": "ACTIVE"})
    assert bulk_no_from.json()["error"]["message"] == "fromStatus is required for bulk updates"


def test_bulk_move_one_employees_void_leads(client, supervisor, clean_supervisor):
    void_rows = _leads(client, supervisor, 1, [{"filterKey": "leadStatus", "operation": "EQUAL", "value": "VOID"}])
    holder = void_rows[0]["employeeId"]
    theirs = [r for r in void_rows if r["employeeId"] == holder]
    res = client.post("/api/v1/campaigns/1/leads/status", headers=supervisor,
                      json={"campaignId": 1, "fromStatus": "VOID", "toStatus": "UNALLOCATED", "employeeId": holder})
    assert res.json()["data"] == {"updatedCount": len(theirs), "message": "Batch update successful"}
    left = _leads(client, supervisor, 1, [{"filterKey": "leadStatus", "operation": "EQUAL", "value": "VOID"}])
    assert len(left) == len(void_rows) - len(theirs)


# ----------------------------------------------------------------------------- stats and chart
def test_lead_statuses_and_campaign_stats(client, trainee):
    assert client.get("/api/v1/lead-statuses", headers=trainee).json() == {
        "success": True, "data": ["UNALLOCATED", "ACTIVE", "CONVERTED", "VOID", "INACTIVE"]}
    stats = client.get("/api/v1/campaigns/1/lead-stats", headers=trainee).json()["data"]
    assert stats["campaignId"] == 1 and stats["totalLeads"] == 70
    assert list(stats["leadsByStatus"].keys()) == ["UNALLOCATED", "ACTIVE", "CONVERTED", "VOID", "INACTIVE"]
    assert stats["leadsByStatus"]["ACTIVE"] == 30 and stats["leadsByStatus"]["CONVERTED"] == 5


def test_all_campaign_stats_and_chart(client, trainee):
    end = date.today()
    start = end - timedelta(days=60)
    res = client.get(f"/api/v1/campaign-lead-stats?startDate={start}&endDate={end}", headers=trainee)
    assert res.status_code == 200
    data = res.json()["data"]
    assert [c["campaignId"] for c in data["campaigns"]] == [1, 2, 3]
    assert sum(c["totalLeads"] for c in data["campaigns"]) == 150
    chart = data["chart"]
    assert chart["intervalType"] == "DAILY" and len(chart["xAxisLabels"]) == 10 and len(chart["dataPoints"]) == 10
    assert chart["xAxisLabels"][-1] == end.strftime("%d/%m/%Y")
    assert len(chart["yAxisValues"]) == 5
    bad = client.get("/api/v1/campaign-lead-stats?campaignId=77", headers=trainee)
    assert bad.status_code == 404


def test_chart_interval_rules():
    d = date(2026, 1, 1)
    assert build_trend_chart([], None, d, d)["intervalType"] == "HOURLY"
    assert build_trend_chart([], None, d, d)["xAxisLabels"][0] == "00:00"
    assert build_trend_chart([], None, d, d + timedelta(days=70))["intervalType"] == "DAILY"
    assert build_trend_chart([], None, d, d + timedelta(days=71))["intervalType"] == "WEEKLY"
    assert build_trend_chart([], None, d, d + timedelta(days=304))["intervalType"] == "WEEKLY"
    monthly = build_trend_chart([], None, d, d + timedelta(days=305))
    assert monthly["intervalType"] == "MONTHLY" and monthly["xAxisLabels"][0] == "Jan 2026"
    short = build_trend_chart([], None, d, d + timedelta(days=3))  # fewer units than points -> still 10 points
    assert len(short["xAxisLabels"]) == 10 and short["yAxisValues"] == [1, 2, 3, 4, 5]
    daily = build_trend_chart([], None, d, d + timedelta(days=18))
    assert daily["xAxisLabels"][1] == "03/01/2026" and daily["xAxisLabels"][-1] == "19/01/2026"
    assert nice_interval_ceil(7) == 7 and nice_interval_ceil(11) == 12 and nice_interval_ceil(23) == 25
    assert y_axis_values(10) == [3, 6, 9, 12, 15]
    assert y_axis_values(30) == [7, 14, 21, 28, 35]


@pytest.mark.parametrize("query,first_keys", [
    ("", ["Campaign Name", "Campaign ID", "Campaign Created Date", "Category", "All", "Unallocated", "Active",
          "Converted", "Inactive", "Void"]),
    ("campaignId=1", ["Allocation List", "Employee ID", "All", "Unallocated Lead", "Active", "Converted",
                      "Inactive", "Void"]),
    ("leadStatus=UNALLOCATED", ["Campaign Name", "Campaign ID", "Campaign Created Date", "Category",
                                "Unallocated Lead List"]),
    ("leadStatus=ACTIVE", ["Campaign Name", "Campaign ID", "Campaign Created Date", "Category", "All", "Hot",
                           "Warm", "Cold"]),
    ("campaignId=1&leadStatus=VOID", ["Employee Name", "Employee ID", "All", "RNR", "Not Interested", "Not Now"]),
    ("leadStatus=CONVERTED", ["Campaign Name", "Campaign ID", "Campaign Created Date", "Category", "Converted"]),
    ("campaignId=1&leadStatus=CONVERTED", ["Employee Name", "Employee ID", "Converted"]),
])
def test_dashboard_list_scenarios(client, trainee, query, first_keys):
    start = (date.today() - timedelta(days=60)).isoformat()
    res = client.get(f"/api/v1/dashboard/list?{query}&startDate={start}", headers=trainee)
    assert res.status_code == 200, res.text
    data = res.json()["data"]
    assert set(data.keys()) == {"content", "totalElements", "totalPages", "page", "size"}
    assert data["content"], query
    assert list(data["content"][0].keys()) == first_keys


def test_dashboard_list_employee_grouping_order(client, trainee):
    start = (date.today() - timedelta(days=60)).isoformat()
    content = client.get(f"/api/v1/dashboard/list?campaignId=1&startDate={start}&size=50",
                         headers=trainee).json()["data"]["content"]
    assert content[0]["Allocation List"] == "Unallocated lead"  # rows without a name come first
    assert content[0]["All"] == 20
    counts = [r["All"] for r in content[1:]]
    assert counts == sorted(counts, reverse=True)


def test_daily_job_moves_leads_void_for_3_months_to_inactive(client):
    from datetime import datetime, timezone

    from sqlalchemy import select

    from app.models import CampaignLead, LeadAssignmentHistory
    from app.services.lead_aging import AUTO_REASON, age_void_leads, months_before

    sbx = "sbx-trainee5"
    now = datetime(2026, 12, 14, 2, 0, tzinfo=timezone.utc)
    assert months_before(datetime(2026, 5, 31, tzinfo=timezone.utc), 3) == datetime(2026, 2, 28, tzinfo=timezone.utc)
    with SessionLocal() as db:
        old, recent = db.scalars(select(CampaignLead).where(CampaignLead.sandbox_id == sbx)
                                 .order_by(CampaignLead.lead_id).limit(2)).all()
        for m, when in ((old, datetime(2026, 9, 13, tzinfo=timezone.utc)), (recent, datetime(2026, 9, 20, tzinfo=timezone.utc))):
            m.status = "VOID"
            db.add(LeadAssignmentHistory(sandbox_id=sbx, id=900000 + m.lead_id, lead_id=m.lead_id,
                                         campaign_id=m.campaign_id, assigned_by_user_id="supervisor", assigned_at=when,
                                         reason="Status changed from ACTIVE to VOID", old_status="ACTIVE",
                                         new_status="VOID"))
        db.commit()
        keys = [(m.campaign_id, m.lead_id) for m in (old, recent)]
        try:
            assert age_void_leads(db, now=now, sandbox=sbx) >= 1
            db.commit()
            a = db.get(CampaignLead, (sbx, *keys[0]))
            b = db.get(CampaignLead, (sbx, *keys[1]))
            assert a.status == "INACTIVE" and a.updated_by == "SYSTEM"  # 3 months and 1 day in Void
            assert b.status == "VOID"  # under 3 months: stays
            h = db.scalars(select(LeadAssignmentHistory).where(
                LeadAssignmentHistory.sandbox_id == sbx, LeadAssignmentHistory.lead_id == keys[0][1],
                LeadAssignmentHistory.new_status == "INACTIVE")).one()
            assert (h.old_status, h.reason, h.assigned_by_user_id) == ("VOID", AUTO_REASON, "SYSTEM")
            assert age_void_leads(db, now=now, sandbox=sbx) == 0  # running it again the same day changes nothing
        finally:
            reset_sandbox(db, sbx)

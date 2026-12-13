from datetime import date, timedelta

import pytest


@pytest.fixture()
def tc(api):
    t = api("trainee1")
    t.post("/api/sandbox/reset")
    return t


def _my_active(t, n=1):
    items = t.get("/api/crm/leads?status=active&mine=true&size=50")["items"]
    assert len(items) >= n
    return items[:n]


def test_not_connected_three_times_goes_to_void(tc):
    lead = _my_active(tc)[0]
    lid = lead["id"]
    tc.post(f"/api/crm/leads/{lid}/dispose", {"connected": "no"}, expect=422)  # reason is required
    remaining = []
    for _ in range(3 - lead["failed_attempts"]):
        remaining.append(tc.post(f"/api/crm/leads/{lid}/dispose", {"connected": "no", "reason": "Did not answer"})["calls_remaining"])
    assert remaining[-1] == 0
    assert tc.get(f"/api/crm/leads/{lid}")["lead"]["status"] == "void"
    tc.post(f"/api/crm/leads/{lid}/dispose", {"connected": "no", "reason": "Did not answer"}, expect=400)


def test_redial_does_not_count_as_failure(tc):
    lead = _my_active(tc)[0]
    tc.post(f"/api/crm/leads/{lead['id']}/dispose", {"connected": "redial"})
    assert tc.get(f"/api/crm/leads/{lead['id']}")["lead"]["failed_attempts"] == lead["failed_attempts"]


def test_in_progress_needs_tag_and_future_followup(tc):
    lid = _my_active(tc)[0]["id"]
    tomorrow = (date.today() + timedelta(days=1)).isoformat()
    tc.post(f"/api/crm/leads/{lid}/dispose", {"connected": "yes", "stage": "in_progress", "next_followup_date": tomorrow}, expect=422)
    tc.post(f"/api/crm/leads/{lid}/dispose", {"connected": "yes", "stage": "in_progress", "tag": "Hot",
                                              "next_followup_date": (date.today() - timedelta(days=1)).isoformat()}, expect=422)
    tc.post(f"/api/crm/leads/{lid}/dispose", {"connected": "yes", "stage": "in_progress", "tag": "Hot", "next_followup_date": tomorrow})
    lead = tc.get(f"/api/crm/leads/{lid}")["lead"]
    assert (lead["stage"], lead["tag"], lead["status"]) == ("in_progress", "Hot", "active")


def test_lost_and_converted(tc):
    a, b, c = _my_active(tc, 3)
    tc.post(f"/api/crm/leads/{a['id']}/dispose", {"connected": "yes", "stage": "lost", "tag": "Not interested"})
    assert tc.get(f"/api/crm/leads/{a['id']}")["lead"]["status"] == "void"
    other = tc.get("/api/crm/campaigns")[0]
    other = other if other["id"] != b["campaign_id"] else tc.get("/api/crm/campaigns")[1]
    tc.post(f"/api/crm/leads/{b['id']}/dispose", {"connected": "yes", "stage": "lost", "tag": "Already purchased", "move_campaign_id": other["id"]})
    moved = tc.get(f"/api/crm/leads/{b['id']}")["lead"]
    assert (moved["status"], moved["campaign_id"]) == ("unallocated", other["id"])
    tc.post(f"/api/crm/leads/{c['id']}/dispose", {"connected": "yes", "stage": "converted"}, expect=422)
    before = tc.get("/api/crm/dashboard")["counts"]["converted"]["count"]
    tc.post(f"/api/crm/leads/{c['id']}/dispose", {"connected": "yes", "stage": "converted", "scheme": "3x30"})
    assert tc.get("/api/crm/dashboard")["counts"]["converted"]["count"] == before + 1


def test_supervisor_creates_campaign_and_allocates(api, client, login):
    s = api("supervisor")
    s.post("/api/sandbox/reset")
    csv = "name,phone,city\nTest Person,9876512345,Bengaluru\nOther Person,9123412345,Mysuru\n"
    r = client.post("/api/crm/campaigns", headers=login("supervisor"),
                    data={"name": "Diwali walk-ins", "category": "DSR", "priority": "High"},
                    files={"leads_file": ("leads.csv", csv.encode(), "text/csv")})
    assert r.status_code == 200 and r.json()["leads_added"] == 2, r.text
    cid = r.json()["id"]
    assert client.post("/api/crm/campaigns", headers=login("supervisor"), data={"name": "x", "category": "DSR", "priority": "Urgent"}).status_code == 422
    dash = s.get("/api/crm/dashboard")["counts"]
    un = s.get("/api/crm/leads?status=unallocated&size=5")["items"]
    emp_id = s.get("/api/crm/employees")[0]["id"]
    n = s.post("/api/crm/allocate", {"lead_ids": [x["id"] for x in un], "employee_ids": [emp_id]})["allocated"]
    assert n == len(un)
    after = s.get("/api/crm/dashboard")["counts"]
    assert after["unallocated"]["count"] == dash["unallocated"]["count"] - n
    assert after["active"]["count"] == dash["active"]["count"] + n
    s.post("/api/crm/move", {"lead_ids": [un[0]["id"]], "target": "inactive"})
    assert s.get(f"/api/crm/leads/{un[0]['id']}")["lead"]["status"] == "inactive"
    assert s.get(f"/api/crm/leads?campaign_id={cid}&status=unallocated")["total"] == 2

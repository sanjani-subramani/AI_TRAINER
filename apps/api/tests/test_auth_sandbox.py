def test_health_says_training(client):
    assert client.get("/api/health").json()["mode"] == "training"


def test_login_and_me(client, login):
    assert client.post("/api/auth/login", json={"username": "admin", "password": "wrong"}).status_code == 401
    me = client.get("/api/auth/me", headers=login("trainee1")).json()
    assert me["role"] == "telecaller"
    assert client.get("/api/auth/me").status_code == 401


def test_roles_are_enforced(api):
    # telecaller cannot open Accounts, operations staff cannot open CRM supervisor actions, nobody but admin edits content
    api("trainee1").get("/api/accounts/ledgers", expect=403)
    api("trainee2").post("/api/crm/allocate", {"lead_ids": [1], "employee_ids": [1]}, expect=403)
    api("trainee1").get("/api/trainer/content", expect=403)
    api("trainee4").get("/api/accounts/ledgers")


def test_each_trainee_has_own_sandbox_and_reset_restores_it(api, client, login):
    t1, t2 = api("trainee1"), api("trainee2")
    s1, s2 = t1.get("/api/sandbox"), t2.get("/api/sandbox")
    assert s1["id"] != s2["id"]
    before = s1["counts"]
    lead = t1.get("/api/crm/leads?status=active&mine=true")["items"][0]
    t1.post(f"/api/crm/leads/{lead['id']}/comment", {"text": "temporary"})
    assert client.post("/api/crm/campaigns", headers=login("trainee5"), data={"name": "Reset test", "category": "Online"}).status_code == 200
    assert client.post("/api/crm/campaigns", headers=login("supervisor"), data={"name": "x", "category": "Online"}).status_code == 200
    t1.post(f"/api/crm/leads/{lead['id']}/dispose", {"connected": "no", "reason": "Did not answer"})
    assert t1.get(f"/api/crm/leads/{lead['id']}")["lead"]["failed_attempts"] == lead["failed_attempts"] + 1
    r = t1.post("/api/sandbox/reset")
    assert r["reset_count"] >= 1
    assert t1.get("/api/sandbox")["counts"] == before
    again = t1.get(f"/api/crm/leads?q={lead['code']}")["items"][0]  # row ids change on reset, codes do not
    assert again["failed_attempts"] == lead["failed_attempts"]
    # trainee2's data was not touched
    assert t2.get("/api/sandbox")["counts"] == s2["counts"]


def test_manage_tool_adds_and_disables_logins(client):
    from app import manage

    assert manage.main(["add", "pilot1", "pilot123", "Pilot One", "telecaller", "SGR"]) == 0
    assert manage.main(["add", "pilot1", "pilot123", "Pilot One", "telecaller"]) == 1  # duplicate
    assert manage.main(["add", "pilot2", "pilot123", "Pilot Two", "boss"]) == 1  # unknown role
    r = client.post("/api/auth/login", json={"username": "pilot1", "password": "pilot123"})
    assert r.status_code == 200 and r.json()["user"]["role"] == "telecaller"
    assert manage.main(["password", "pilot1", "newpass1"]) == 0
    assert client.post("/api/auth/login", json={"username": "pilot1", "password": "newpass1"}).status_code == 200
    assert manage.main(["disable", "pilot1"]) == 0
    assert client.post("/api/auth/login", json={"username": "pilot1", "password": "newpass1"}).status_code != 200

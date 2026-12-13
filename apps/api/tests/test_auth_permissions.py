"""Contract + rule tests: auth (AuthController), permission interceptor, app-permissions."""
from __future__ import annotations

import base64

import jwt
from conftest import TEST_PASSWORD, login

from app.db import SessionLocal
from app.models import MailboxMessage, TrainingLogin


def test_login_returns_raw_token_role_permissions(client):
    res = client.post("/api/v1/auth/login", json={"userName": "trainee2", "password": TEST_PASSWORD})
    assert res.status_code == 200
    body = res.json()
    assert set(body) == {"token", "role", "permissions"}
    assert body["role"] == "CRM_DIALER"
    assert body["permissions"] == sorted(["execution-view", "dashboard-view", "campaign-view"])
    claims = jwt.decode(body["token"], options={"verify_signature": False})
    assert jwt.get_unverified_header(body["token"])["alg"] == "HS512"
    assert claims["sub"] == "trainee2" and claims["roles"] == ["CRM_DIALER"]
    assert claims["employeeId"].startswith("KCEM") and claims["memberId"]


def test_admin_gets_csv_permissions(client):
    body = client.post("/api/v1/auth/login", json={"userName": "admin", "password": TEST_PASSWORD}).json()
    assert body["role"] == "Admin"
    assert "roles&permission-view" in body["permissions"] and "campaign-uploadleads" in body["permissions"]


def test_wrong_password_401_with_bundle_text_and_lock_after_5(client):
    for _ in range(5):
        res = client.post("/api/v1/auth/login", json={"userName": "trainee5", "password": "nope"})
        assert res.status_code == 401
        assert res.json() == {"message": "Please Enter The Correct Password"}
    res = client.post("/api/v1/auth/login", json={"userName": "trainee5", "password": TEST_PASSWORD})
    assert res.status_code == 423
    assert res.json()["message"].startswith("Account is locked due to too many failed attempts")
    # A supervisor can unlock it (clone-only).
    sup = login(client, "supervisor")
    assert client.post("/trainer/logins/trainee5/unlock", headers=sup).status_code == 200
    assert client.post("/api/v1/auth/login", json={"userName": "trainee5", "password": TEST_PASSWORD}).status_code == 200


def test_unknown_user_423(client):
    res = client.post("/api/v1/auth/login", json={"userName": "nobody", "password": "x"})
    assert res.status_code == 423
    assert res.json() == {"message": "Email-id is not registered"}


def test_forgot_and_reset_password_needs_emailed_code(client):
    res = client.post("/api/v1/auth/forgot-password", params={"UserName": "trainee4"})
    assert res.status_code == 200
    assert res.json() == {"message": "Password reset link has been sent to your email."}
    with SessionLocal() as db:
        mail = db.query(MailboxMessage).filter_by(to_user="trainee4").order_by(MailboxMessage.id.desc()).first()
    code = mail.body.split("emailUniqueCode=")[1].split()[0]
    # Without the code the clone refuses (fixes the real gap).
    bad = client.post("/api/v1/auth/reset/password", json={"userName": "trainee4", "password": "another-pass"})
    assert bad.status_code == 401
    confirm = client.get("/api/v1/auth/email-confirmation", params={"emailUniqueCode": code})
    assert confirm.status_code == 200 and confirm.json() == {"userName": "trainee4"}
    ok = client.post("/api/v1/auth/reset/password",
                     json={"userName": "trainee4", "password": "another-pass", "emailUniqueCode": code})
    assert ok.status_code == 200 and ok.json() == {"userName": "trainee4"}
    assert client.post("/api/v1/auth/login", json={"userName": "trainee4", "password": "another-pass"}).status_code == 200
    # The code is single use.
    again = client.post("/api/v1/auth/reset/password",
                        json={"userName": "trainee4", "password": TEST_PASSWORD, "emailUniqueCode": code})
    assert again.status_code == 401
    with SessionLocal() as db:
        from app.core.security import hash_password

        db.query(TrainingLogin).filter_by(user_name="trainee4").update({"pswd": hash_password(TEST_PASSWORD)})
        db.commit()


def test_forgot_password_unknown_user_404(client):
    res = client.post("/api/v1/auth/forgot-password", params={"UserName": "ghost"})
    assert res.status_code == 404


def test_email_confirmation_bad_code_401(client):
    code = base64.urlsafe_b64encode(b"00000000-0000-0000-0000-000000000000").decode()
    res = client.get("/api/v1/auth/email-confirmation", params={"emailUniqueCode": code})
    assert res.status_code == 401


def test_no_token_401_envelope(client):
    res = client.get("/api/v1/departments/list")
    assert res.status_code == 401
    body = res.json()
    assert body["success"] is False and body["status"] == "401 UNAUTHORIZED"
    assert body["error"]["code"] == "UNAUTHORIZED"
    assert body["message"] == "User not logged in: /api/v1/departments/list"


def test_permission_denied_403(client, trainee):
    res = client.get("/api/v1/departments/list", headers=trainee)
    assert res.status_code == 403
    body = res.json()
    assert body["error"]["code"] == "PERMISSION_DENIED"
    assert body["message"] == "trainee1 user does not have access to API /api/v1/departments/list"
    assert list(body) == ["message", "status", "success", "error"]


def test_app_permissions_checked_and_contract(client, admin, trainee):
    # Known real gap fixed: trainees cannot read or change role permissions.
    assert client.get("/api/v1/app-permissions/allRoles", headers=trainee).status_code == 403
    roles = client.get("/api/v1/app-permissions/allRoles", headers=admin).json()
    assert roles == sorted(roles) and {"Admin", "Supervisor", "CRM_DIALER", "Default"} <= set(roles)
    perms = client.get("/api/v1/app-permissions/Admin", headers=admin).json()
    assert {"id", "roleName", "permName", "category", "page", "action"} == set(perms[0])


def test_create_role_with_execution_and_dashboard_only(client, admin, fresh_sandbox):
    body = [{"roleName": "Practice Role", "permName": "", "category": "Operation", "page": "Execution", "action": "view"},
            {"roleName": "Practice Role", "permName": "", "category": "Operation", "page": "Dashboard", "action": "view"}]
    res = client.post("/api/v1/app-permissions/Practice Role", json=body, headers=admin)
    assert res.status_code == 200
    assert sorted(p["permName"] for p in res.json()) == ["dashboard-view", "execution-view"]
    assert "Practice Role" in client.get("/api/v1/app-permissions/allRoles", headers=admin).json()
    # Delete = post an empty list.
    assert client.post("/api/v1/app-permissions/Practice Role", json=[], headers=admin).json() == []


def test_sandbox_isolation_and_read_only_view(client, admin, supervisor, trainee):
    me = client.get("/trainer/me", headers=trainee).json()["data"]
    assert me["sandbox"] == "sbx-trainee1" and me["trainingRole"] == "trainee"
    # A trainee may not view another sandbox.
    res = client.get("/trainer/me", headers={**trainee, "X-Training-Sandbox": "sbx-trainee2"})
    assert res.status_code == 403
    # A supervisor may read, but not write, a trainee's sandbox.
    hdr = {**supervisor, "X-Training-Sandbox": "sbx-trainee1"}
    assert client.post("/api/v1/employees/list", headers=hdr, json={}).status_code == 200
    res = client.post("/api/v1/employees/create", headers=hdr, json={})
    assert res.status_code == 403
    assert res.json()["message"] == "Viewing a trainee's practice data is read-only"


def test_health(client):
    assert client.get("/actuator/health").json() == {"status": "UP"}

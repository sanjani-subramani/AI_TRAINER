"""Test setup: a throw-away SQLite database and storage folder, the full practice seed, and known test passwords."""
from __future__ import annotations

import os
import shutil
import sys
import tempfile
from pathlib import Path

TMP = Path(tempfile.mkdtemp(prefix="kcpl_api_tests_"))
os.environ["DATABASE_URL"] = f"sqlite:///{(TMP / 'test.db').as_posix()}"
os.environ["STORAGE_DIR"] = str(TMP / "storage")
os.environ["JWT_SECRET"] = "test-only-secret-" + "x" * 64
os.environ["AI_SERVICE_URL"] = "http://127.0.0.1:9"  # never a running AI service: tests see the offline path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.security import hash_password  # noqa: E402
from app.db import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import TrainingLogin  # noqa: E402
from app.seed import data  # noqa: E402
from app.seed.builder import build_template, login_employee_codes  # noqa: E402
from app.services.sandbox import ensure_sandbox  # noqa: E402

TEST_PASSWORD = "test-pass-123"  # test-only value for the throw-away database


def _seed() -> None:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        build_template(db)
        db.commit()
        codes = login_employee_codes(db)
        for user, troles, _role, _dept, display in data.LOGINS:
            code, member = codes[user]
            db.add(TrainingLogin(user_name=user, pswd=hash_password(TEST_PASSWORD), failed_attempts=0,
                                 training_role=troles, display_name=display, home_sandbox=f"sbx-{user}",
                                 employee_id=code, member_id=member, active=True,
                                 supervisor_user_name="supervisor" if troles == "trainee" else None,
                                 created_at=__import__("app.core.serialize", fromlist=["now_utc"]).now_utc()))
            ensure_sandbox(db, f"sbx-{user}", user)
        db.commit()


_seed()


@pytest.fixture(scope="session")
def client() -> TestClient:
    with TestClient(app) as c:
        yield c


def login(client: TestClient, user: str) -> dict:
    res = client.post("/api/v1/auth/login", json={"userName": user, "password": TEST_PASSWORD})
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['token']}"}


@pytest.fixture(scope="session")
def admin(client) -> dict:
    return login(client, "admin")


@pytest.fixture(scope="session")
def supervisor(client) -> dict:
    return login(client, "supervisor")


@pytest.fixture(scope="session")
def trainee(client) -> dict:
    return login(client, "trainee1")


@pytest.fixture()
def fresh_sandbox():
    """Reset admin's sandbox after a test that changes data."""
    yield
    from app.services.sandbox import reset_sandbox

    with SessionLocal() as db:
        reset_sandbox(db, "sbx-admin")


def pytest_sessionfinish(session, exitstatus):  # noqa: ARG001
    engine.dispose()
    shutil.rmtree(TMP, ignore_errors=True)

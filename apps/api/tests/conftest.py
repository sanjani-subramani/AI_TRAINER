"""Test setup: a throw-away SQLite database and storage folder, the full practice seed, and known test passwords."""
from __future__ import annotations

import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

TMP = Path(tempfile.mkdtemp(prefix="kcpl_api_tests_"))
os.environ["DATABASE_URL"] = f"sqlite:///{(TMP / 'test.db').as_posix()}"
os.environ["STORAGE_DIR"] = str(TMP / "storage")
os.environ["JWT_SECRET"] = "test-only-secret-" + "x" * 64
os.environ["AI_SERVICE_URL"] = "http://127.0.0.1:9"  # never a running AI service: tests see the offline path
# A throw-away copy of content/ (the AI service started by some tests gets the same CONTENT_DIR), so tests that
# generate or approve content never write into the repo. Call-to-Lesson output from earlier runs is left out.
shutil.copytree(Path(__file__).resolve().parents[3] / "content", TMP / "content",
                ignore=shutil.ignore_patterns("drafts", "c2l-*"))
os.environ["LEAD_AGING_JOB"] = "false"  # the daily thread is off; tests call the job directly
os.environ["CONTENT_DIR"] = str(TMP / "content")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import httpx  # noqa: E402
import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.config import settings  # noqa: E402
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


# ------------------------------------------------------------------ the real AI service, for trainer tests
AI_DIR = Path(__file__).resolve().parents[2] / "ai"


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture(scope="session")
def ai_process():
    """The real AI service (apps/ai) as a subprocess: offline mode (no LLM), no server speech model."""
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
    yield url
    proc.kill()


@pytest.fixture(scope="module")
def ai_service(ai_process):
    """Point the API at the running AI service for one test module; other modules keep the offline URL."""
    old = settings.ai_service_url
    settings.ai_service_url = ai_process
    yield ai_process
    settings.ai_service_url = old

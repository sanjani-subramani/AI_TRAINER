"""Test setup: a throw-away SQLite database and storage folder, so tests never touch the trainee's data.
The AI service is not needed: tests that use it replace ai_client.call with a small fake."""
import os
import sys
import tempfile
from pathlib import Path

import pytest

_TMP = Path(tempfile.mkdtemp(prefix="kcpl-test-"))
os.environ["DATABASE_URL"] = f"sqlite:///{(_TMP / 'test.db').as_posix()}"
os.environ["STORAGE_DIR"] = str(_TMP / "storage")
os.environ["AI_URL"] = "http://127.0.0.1:9"  # nothing listens here: proves the clone works without the AI service
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c


_TOKENS: dict[str, dict] = {}


@pytest.fixture(scope="session")
def login(client):
    def _login(username: str, password: str | None = None) -> dict:
        if username not in _TOKENS:
            pw = password or {"admin": "admin123", "supervisor": "super123"}.get(username, "train123")
            r = client.post("/api/auth/login", json={"username": username, "password": pw})
            assert r.status_code == 200, r.text
            _TOKENS[username] = {"Authorization": f"Bearer {r.json()['token']}"}
        return _TOKENS[username]
    return _login


class Api:
    """Tiny helper: api.get(path) / api.post(path, body, expect=200) asserting the status code."""

    def __init__(self, client, headers):
        self.c, self.h = client, headers

    def _do(self, method, path, body=None, expect=200):
        r = self.c.request(method, path, headers=self.h, json=body)
        assert r.status_code == expect, f"{method} {path} -> {r.status_code}: {r.text[:400]}"
        return r.json() if r.content else None

    def get(self, path, expect=200):
        return self._do("GET", path, expect=expect)

    def post(self, path, body=None, expect=200):
        return self._do("POST", path, body or {}, expect)

    def patch(self, path, body, expect=200):
        return self._do("PATCH", path, body, expect)

    def delete(self, path, expect=200):
        return self._do("DELETE", path, expect=expect)


@pytest.fixture(scope="session")
def api(client, login):
    return lambda user="admin": Api(client, login(user))

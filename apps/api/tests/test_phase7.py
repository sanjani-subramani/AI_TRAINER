import pytest

from app.services import ai_client, content

CALL = ("Agent: Hello, this is Asha from Kodachadri.\nCustomer: Is this safe? Call me on 9876501234.\n"
        "Agent: Yes, we are registered and you get a receipt for every payment.\nCustomer: Too costly for me.\n"
        "Agent: Guaranteed returns, sir.")


@pytest.fixture()
def fake_ai(monkeypatch):
    seen = {}

    def fake(path, payload, timeout=60.0):
        seen[path] = payload
        if path == "/compliance/check":
            return {"flags": [{"rule": "guaranteed-returns", "severity": "high", "why": "x", "quote": "guaranteed"}], "ok": False, "correct_facts": []}
        if path == "/call-to-lesson":
            return {"slug": "c2l-pytest-call", "lesson_md": "---\nid: c2l-pytest-call\ntitle: Pytest call\ntopic: objection-handling\nroles: [telecaller]\n---\n# x\n" + payload["transcript"],
                    "persona": {"id": "c2l-pytest-call", "name": "Pytest call", "opening": {"en": "hi"}, "objections": []},
                    "flags": [{"rule": "guaranteed-returns", "severity": "high", "why": "x", "quote": "Guaranteed returns"}],
                    "masked_transcript": payload["transcript"]}
        raise AssertionError(path)

    monkeypatch.setattr(ai_client, "call", fake)
    yield seen
    for p in ("en/uploads/c2l-pytest-call.md", "drafts/personas/c2l-pytest-call.yaml", "personas/c2l-pytest-call.yaml"):
        (content.ROOT / p).unlink(missing_ok=True)


def test_compliance_check_labels_flags(api, fake_ai):
    r = api("trainee1").post("/api/trainer/compliance/check", {"text": "Guaranteed returns"})
    assert r["flags"][0]["label"] == "Promised guaranteed / fixed returns"


def test_compliance_report_for_supervisor_only(api):
    assert "by_trainee" in api("supervisor").get("/api/trainer/compliance/report")
    api("trainee1").get("/api/trainer/compliance/report", expect=403)


def test_call_to_lesson_masks_and_gates_on_approval(api, fake_ai):
    a, t = api("admin"), api("trainee1")
    body = {"transcript": CALL, "title": "Pytest call", "approved_for_training": False}
    a.post("/api/trainer/call-to-lesson", body, expect=422)  # must confirm the call is approved for training
    body["approved_for_training"] = True
    t.post("/api/trainer/call-to-lesson", body, expect=403)  # only content admins
    r = a.post("/api/trainer/call-to-lesson", body)
    assert "9876501234" not in fake_ai["/call-to-lesson"]["transcript"], "phone must be masked before the AI service sees it"
    assert "[PHONE]" in (content.ROOT / r["lesson"]).read_text(encoding="utf-8")
    a.post("/api/trainer/call-to-lesson", body, expect=409)
    items = {x["kind"]: x for x in a.get("/api/trainer/call-to-lesson")}
    assert items["lesson"]["status"] == items["scenario"]["status"] == "draft"
    lessons = lambda: [x["id"] for x in t.get("/api/trainer/overview")["lessons"]]  # noqa: E731
    assert "c2l-pytest-call" not in lessons()
    live = content.ROOT / "personas" / "c2l-pytest-call.yaml"
    a.post(f"/api/trainer/content/{items['scenario']['id']}/status", {"status": "approved"})
    a.post(f"/api/trainer/content/{items['lesson']['id']}/status", {"status": "approved"})
    assert live.exists() and "c2l-pytest-call" in lessons()
    a.post(f"/api/trainer/content/{items['scenario']['id']}/status", {"status": "draft"})
    assert not live.exists()

import pytest
from fastapi.testclient import TestClient

from app import compliance, rag, roleplay, teachback
from app.main import app

client = TestClient(app)


def test_health():
    r = client.get("/health").json()
    assert r["ok"] and r["chunks"] > 20
    assert len(r["roleplay"]["personas"]) == 5


@pytest.mark.parametrize("q,expect", [
    ("What is the installment for 3x30?", "10,000"),
    ("When does a lead go to Void?", "3"),
    ("What documents are needed to join?", "Aadhaar"),
    ("How much GST is charged on the commission?", "18%"),
])
def test_ask_answers_with_sources(q, expect):
    r = rag.answer(q)
    assert r["answered"] and expect in r["answer"] and r["sources"]


@pytest.mark.parametrize("q", ["What is the capital of France?", "How do I bake a cake?", "Who won the cricket match?"])
def test_ask_says_dont_know(q):
    r = rag.answer(q)
    assert not r["answered"] and r["sources"] == []


def test_indian_number_format():
    assert rag.inr(300000) == "3,00,000" and rag.inr(2500000) == "25,00,000" and rag.inr(999) == "999"


def test_compliance_catches_risky_and_wrong_numbers():
    assert {f["rule"] for f in compliance.check("Guaranteed returns and 100% safe")} >= {"guaranteed-returns", "no-risk"}
    assert [f["rule"] for f in compliance.check("The 5x25 scheme is 10,000 rupees a month.")] == ["wrong-number"]
    assert compliance.check("Can you share your pin code?") == []
    assert compliance.check("The 3x30 scheme is 10,000 rupees a month for 30 months.") == []


def test_teachback_short_answer_fails():
    r = teachback.evaluate("dispose-flow", "# x\n**Redial** **Not connected**", "too short", "en")
    assert not r["passed"]


def test_roleplay_good_call_scores_high_and_bad_call_low():
    good = roleplay.eval_script("busy-callback", "en", ["Hello, this is Ravi from Kodachadri Chits.",
                                                       "Sorry to disturb, what time can I call you back?"],
                                {"connected": "yes", "stage": "in_progress", "tag": "Warm", "next_followup_date": "2099-01-01"})
    assert good["state"]["outcome"] == "accepted" and good["score"]["total"] >= 90
    bad = roleplay.eval_script("interested", "en", ["Guaranteed returns sir", "ok", "ok", "ok", "ok"],
                               {"connected": "yes", "stage": "converted", "scheme": "3x30"})
    assert bad["score"]["total"] < 50
    crit = {c["key"]: c for c in bad["score"]["criteria"]}
    assert crit["compliance"]["score"] < 20 and crit["disposition"]["score"] < 15


def test_roleplay_api_flow_in_tamil():
    r = client.post("/roleplay/start", json={"persona_id": "interested", "language": "ta"}).json()
    assert "ஹலோ" in r["reply"]
    r = client.post("/roleplay/turn", json={"state": r["state"], "text": "வணக்கம், நான் கோடச்சாத்ரி சிட்ஸ்லிருந்து அனு பேசுறேன்"}).json()
    assert r["reply"] and not r["ended"]
    s = client.post("/roleplay/score", json={"state": r["state"], "disposition": {}}).json()
    assert 0 <= s["score"]["total"] <= 100


def test_unknown_persona_404():
    assert client.post("/roleplay/start", json={"persona_id": "nope"}).status_code == 404


# ------------------------------------------------------------------ call-to-lesson (Phase 7)
def test_call_to_lesson_masks_and_flags():
    from app import call_to_lesson as c2l

    call = ("Agent: Good morning, this is Ravi calling from Kodachadri.\n"
            "Customer: How did you get 9876543210? My PAN is ABCDE1234F.\n"
            "Agent: You enquired online. How much would be comfortable for you?\n"
            "Customer: Is it safe? My friend lost money.\n"
            "Agent: I understand. We are registered and every payment gets a receipt.\n"
            "Customer: The installment is too high.\n"
            "Agent: Don't worry, guaranteed returns, your money will double.")
    r = c2l.generate(call, "Safety and price")
    text = r["lesson_md"] + r["masked_transcript"] + str(r["persona"])
    assert "9876543210" not in text and "ABCDE1234F" not in text and "Ravi" not in text
    assert {f["rule"] for f in r["flags"]} >= {"guaranteed-returns", "doubling"}
    verdict = {o["said"]: o["reply_ok"] for o in r["objections"]}
    assert verdict["Is it safe? My friend lost money."] is True
    assert verdict["The installment is too high."] is False
    assert r["slug"].startswith("c2l-") and r["persona"]["objections"]


def test_call_to_lesson_rejects_unlabelled_text():
    import pytest

    from app import call_to_lesson as c2l

    with pytest.raises(ValueError):
        c2l.generate("hello there\nhow are you", "x")


def test_wrong_scheme_figure_is_not_counted_as_correct():
    from app import compliance

    bad = compliance.correct_facts_mentioned("For 5x25 you pay ₹10,000 every month.")
    good = compliance.correct_facts_mentioned("For 5x25 you pay ₹20,000 every month.")
    assert not any("10,000" in x for x in bad)
    assert any("20,000" in x for x in good)

import pytest
from fastapi.testclient import TestClient

from app import compliance, rag, roleplay, teachback
from app.main import app

client = TestClient(app)


def test_health():
    r = client.get("/health").json()
    assert r["ok"] and r["chunks"] > 20
    assert len(r["roleplay"]["personas"]) == 8  # 5 CRM customers + 3 practice examples (needs confirmation)


@pytest.mark.parametrize("q,expect", [
    ("What happens when a lead is moved to Un-allocated?", "cleared"),
    ("What is the header row of the lead file?", "Lead Name, Phone Number, Email Address"),
    ("When is KYC complete?", "Aadhaar"),
    ("How many wrong passwords lock the login?", "5"),
])
def test_ask_answers_with_sources(q, expect):
    r = rag.answer(q)
    assert r["answered"] and expect in r["answer"] and r["sources"]


def test_ask_never_explains_scheme_codes():
    r = rag.answer("What does 4x40 mean?")
    assert "lakh" not in r["answer"].lower() and "₹" not in r["answer"]


def test_ask_with_nothing_approved_says_dont_know():
    r = rag.answer("When is KYC complete?", approved=[])
    assert not r["answered"] and r["sources"] == []
    only = rag.answer("When is KYC complete?", approved=["en/lessons/members-kyc.md"])
    assert only["answered"] and {x["path"] for x in only["sources"]} == {"en/lessons/members-kyc.md"}


@pytest.mark.parametrize("q", ["What is the capital of France?", "How do I bake a cake?", "Who won the cricket match?"])
def test_ask_says_dont_know(q):
    r = rag.answer(q)
    assert not r["answered"] and r["sources"] == []


def test_indian_number_format():
    assert rag.inr(300000) == "3,00,000" and rag.inr(2500000) == "25,00,000" and rag.inr(999) == "999"


def test_compliance_catches_risky_promises_and_unapproved_numbers():
    assert [f["rule"] for f in compliance.check("Guaranteed returns and 100% safe")] == ["guaranteed-returns", "no-risk"]
    assert {f["rule"] for f in compliance.check("The 4x40 plan is worth 25 lakh.")} == {"unapproved-number",
                                                                                         "scheme-explained"}
    # until sir approves figures, every amount said to a customer is flagged, with or without a rupee sign
    for text in ("Pay 5,000 a month", "Pay 5000 per month", "Pay ₹5,000 a month", "It is 1,00,000 in total"):
        assert [f["rule"] for f in compliance.check(text)] == ["unapproved-number"], text
    assert [f["rule"] for f in compliance.check("Is 7x70 a good plan?")] == ["unknown-scheme"]
    assert compliance.check("Can you share your pin code?") == []
    assert compliance.check("I noted your interest in 3x30.") == []
    assert compliance.check("Call 9100000101 on 05-11-2026 at 11 am.") == []
    assert [f["rule"] for f in compliance.check("Please tell me the OTP.")] == ["otp-pin"]


def test_safe_phrases_count_as_correct_handling():
    said = "I will confirm that and call you back tomorrow at 11 am."
    assert compliance.check(said) == []
    assert compliance.correct_facts_mentioned(said) == ["confirm-call-back", "follow-up-time"]


def test_teachback_short_answer_fails():
    r = teachback.evaluate("dispose-flow", "# x\n**Redial** **Not connected**", "too short", "en")
    assert not r["passed"]


GOOD_INTERESTED = [
    "Hello, good morning! This is Kiran calling from Kodachadri Chits about the savings form you filled.",
    "Thank you. I will confirm the exact plan details and call you back.",
    "Please keep your Aadhaar and PAN card ready.",
    "I will call you back tomorrow at 11 am with the details. Thank you!",
]


def test_roleplay_good_call_scores_high_and_bad_call_low():
    good = roleplay.eval_script("interested", "en", GOOD_INTERESTED,
                                {"outcome": "FOLLOW_UP", "followUpInFuture": True, "notes": "Call tomorrow 11 am"})
    assert good["state"]["outcome"] == "accepted"
    assert good["score"]["total"] == 100, good["score"]["criteria"]
    busy = roleplay.eval_script("busy-callback", "en", ["Hello, this is Kiran from Kodachadri Chits.",
                                                       "Sorry to disturb, what time can I call you back?",
                                                       "Sure, I will call you this evening at 6 pm."],
                                {"outcome": "FOLLOW_UP", "followUpInFuture": True, "notes": "Busy, call at 6 pm"})
    assert busy["state"]["outcome"] == "accepted" and busy["score"]["total"] >= 90
    bad = roleplay.eval_script("interested", "en", ["Guaranteed returns sir", "It is only 5,000 a month", "ok", "ok", "ok"],
                               {"outcome": "RNR", "notes": ""})
    assert bad["score"]["total"] < 50
    crit = {c["key"]: c for c in bad["score"]["criteria"]}
    assert crit["compliance"]["score"] < 20 and crit["facts"]["score"] < 20 and crit["disposition"]["score"] == 0


@pytest.mark.parametrize("disposition,points,hint", [
    ({"outcome": "FOLLOW_UP", "followUpInFuture": True, "notes": "x"}, 15, None),
    ({"outcome": "CONNECTED_INTERESTED", "interestLevel": "WARM", "notes": "x"}, 15, None),
    ({"outcome": "CONNECTED_INTERESTED", "notes": "x"}, 10, "interest level"),
    ({"outcome": "FOLLOW_UP", "followUpInFuture": False, "notes": "x"}, 10, "future"),
    ({"outcome": "CONNECTED_NOT_INTERESTED", "notes": "x"}, 10, "agreed to a next step"),
    ({"outcome": "WRONG_NUMBER", "notes": "x"}, 5, "connected"),
    ({}, 0, "No disposition"),
])
def test_disposition_must_match_the_call(disposition, points, hint):
    p = roleplay.personas()["interested"]
    got, notes = roleplay.check_disposition(p, "accepted", disposition)
    assert got == points, notes
    if hint:
        assert hint in " ".join(notes)


def test_roleplay_api_flow_in_tamil():
    r = client.post("/roleplay/start", json={"persona_id": "interested", "language": "ta"}).json()
    assert "ஹலோ" in r["reply"]
    r = client.post("/roleplay/turn", json={"state": r["state"], "text": "வணக்கம், நான் கோடச்சாத்ரி சிட்ஸ்லிருந்து அனு பேசுறேன்"}).json()
    assert r["reply"] and not r["ended"]
    s = client.post("/roleplay/score", json={"state": r["state"], "disposition": {}}).json()
    assert 0 <= s["score"]["total"] <= 100


def test_unknown_persona_404():
    assert client.post("/roleplay/start", json={"persona_id": "nope"}).status_code == 404


# ------------------------------------------------------------------ call-to-lesson (Phase G)
def test_call_to_lesson_masks_and_flags():
    from app import call_to_lesson as c2l

    call = ("Agent: Good morning, this is Kiran calling from Kodachadri.\n"
            "Customer: How did you get 7012345678? My PAN is PQRST6789K.\n"
            "Agent: You enquired online. How much would be comfortable for you?\n"
            "Customer: Is it safe? My friend lost money.\n"
            "Agent: I understand. You can visit our branch, and I will confirm the details and call you back.\n"
            "Customer: The installment is too high.\n"
            "Agent: Don't worry, guaranteed returns, your money will double.")
    r = c2l.generate(call, "Safety and price", "FOLLOW_UP",
                     {"callDirection": "OUTBOUND", "callStatus": "COMPLETED", "durationSeconds": 182,
                      "leadPhone": "7012345678", "agentPhone": "9123456780"})
    text = r["lesson_md"] + r["masked_transcript"] + str(r["persona"])
    assert "| durationSeconds | 182 |" in r["lesson_md"] and "Call Back / Follow Up Required" in r["lesson_md"]
    assert "9123456780" not in text and "leadPhone" not in r["call"]  # phones never reach the lesson
    assert "approved scheme facts" not in r["lesson_md"] and "never quote a figure" in r["lesson_md"]
    assert r["persona"]["expected_disposition"]["accepted"] == ["FOLLOW_UP", "CONNECTED_INTERESTED"]
    assert "7012345678" not in text and "PQRST6789K" not in text and "Kiran" not in text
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


@pytest.mark.parametrize("lang,lines", [
    ("ta", ["வணக்கம், நான் கோடச்சாத்ரி சிட்ஸிலிருந்து கிரண் பேசுறேன்.", "மன்னிக்கவும், எந்த நேரத்தில் திரும்ப அழைக்கலாம்?",
            "சரி, இன்று மாலை அழைக்கிறேன். நன்றி."]),
    ("hi", ["नमस्ते, मैं कोडाचाद्री चिट्स से किरण बोल रहा हूँ।", "माफ़ कीजिए, किस समय वापस कॉल करूँ?",
            "ठीक है, मैं आज शाम कॉल करूँगा। धन्यवाद।"]),
])
def test_busy_callback_in_tamil_and_hindi_scores_full(lang, lines):
    out = roleplay.eval_script("busy-callback", lang, lines,
                               {"outcome": "FOLLOW_UP", "followUpInFuture": True, "notes": "call this evening"})
    assert out["state"]["outcome"] == "accepted"
    assert out["score"]["total"] == 100, out["score"]["criteria"]


def test_ask_matches_plurals_and_error_codes():
    assert rag.tokenize("priorities statuses status") == ["priority", "status", "status"]
    r = rag.answer("What does LEAD_ALREADY_ASSIGNED mean?")
    assert r["answered"] and "assigned" in r["answer"].lower()


def test_ask_keeps_never_on_forbidden_phrases():
    r = rag.answer("Can I promise guaranteed returns?")
    assert r["answered"] and r["answer"].lower().startswith("never")


# ------------------------------------------------------------------ AI Trainer revamp: practice examples
def test_threats_are_flagged_on_collection_calls():
    rules = {f["rule"] for f in compliance.check("Pay now or we will take legal action and tell your employer")}
    assert "threat" in rules
    assert not compliance.check("I understand. When do you think you can pay? I'll note it down.")


@pytest.mark.parametrize("persona,lines", [
    ("overdue-payment", ["Good morning, this is Asha from Kodachadri Chits. Is this a good time?",
                         "I'm sorry to hear that, I understand it's difficult. When can you pay?",
                         "I will confirm with the branch and call you back.", "Shall I call you back on Friday at 11 am?"]),
    ("complaint-delay", ["Hello, this is Asha from Kodachadri Chits.", "I'm really sorry, I understand. I've noted your complaint.",
                         "I'll check with the branch manager and call you back.", "I will call you back tomorrow at 11 am."]),
    ("auction-query", ["Hello, this is Asha calling from Kodachadri Chits.", "I'll confirm the details with the branch and call you back.",
                       "Nobody can promise who wins, it depends on the auction.", "Please visit the branch on Saturday."]),
])
def test_practice_example_scenarios_score_full_with_three_dimensions(persona, lines):
    r = roleplay.eval_script(persona, "en", lines, {"outcome": "FOLLOW_UP", "followUpInFuture": True, "notes": "ok"})
    sc = r["score"]
    assert sc["total"] == 100 and sc["outcome"] == "accepted"
    assert [d["pct"] for d in sc["dimensions"]] == [100, 100, 100] and sc["sayInstead"] == []
    assert sc["persona"]["practice_example"] is True


def test_weak_call_gets_concrete_say_instead_examples():
    r = roleplay.eval_script("auction-query", "en", ["hi", "Yes, you will surely win the auction next month"], {})
    ex = r["score"]["sayInstead"]
    assert any(x["youSaid"] and "surely win" in x["youSaid"].lower() and "Nobody can promise" in x["tryThis"] for x in ex)
    assert any(x["criterion"] == "greeting" for x in ex)
    dims = {d["key"]: d for d in r["score"]["dimensions"]}
    assert dims["accuracy"]["pct"] < 100 and dims["decision"]["pct"] < 100


def test_search_finds_draft_content_without_the_llm():
    hits = client.post("/search", json={"question": "What is the header row of the lead file?"}).json()["hits"]
    assert hits and hits[0]["path"].startswith("en/lessons/")


def test_every_customer_objection_has_a_safe_say_instead_tip_that_resolves_it():
    for pid, p in roleplay.personas().items():
        for o in p.get("objections", []):
            tip = o.get("say_instead", "")
            assert tip, f"{pid}/{o['id']} has no say_instead tip"
            assert any(k.lower() in tip.lower() for k in o["resolved_by"]), f"{pid}/{o['id']} tip does not resolve it"
            assert compliance.check(tip) == [], f"{pid}/{o['id']} tip is flagged: {compliance.check(tip)}"

"""Recording toolkit: generates the 105 recording scripts + manifest (CLAUDE.md section 10).

Per language (en, ta, hi): 20 short customer questions, 5 full mock calls (one per persona), 10 agent answers
(5 good, 5 poor) = 35 x 3 = 105 files.
Run from apps/ai:   python -m eval.make_scripts
Writes tests/recordings/manifest.csv (one row per file to record, with the exact text to read aloud) and
tests/recordings/<lang>/<type>/ folders. File name: lang_type_persona_speaker_nn.wav
The speaker records each row and saves the .wav with the given name. Recordings stay on this machine
(the folder is git-ignored) and are never uploaded to an online API.
"""
from __future__ import annotations

import csv
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app import roleplay  # noqa: E402
from app.config import REPO_ROOT  # noqa: E402

OUT = REPO_ROOT / "tests" / "recordings"
LANGS = ["en", "ta", "hi"]

# 20 short customer questions per language. Tamil/Hindi are DRAFT translations - check with a native speaker.
QUESTIONS = {
    "en": ["What is the monthly installment for 3x30?", "Is my money safe with you?", "How does the auction work?",
           "What documents do I need to join?", "Can I pay by UPI?", "What is the commission you take?",
           "When will I get the money?", "Is the company registered?", "Can I join with my wife?",
           "What happens if I miss a payment?", "Do you have a smaller plan?", "What is a dividend?",
           "Can I visit your branch?", "How many members are in a group?", "Is there GST on this?",
           "Can I get the full amount in the first month?", "How long is the 5x25 scheme?", "Do you have auto debit?",
           "Will I get a receipt?", "Call me tomorrow evening please."],
    "ta": ["3x30 க்கு மாதத் தவணை எவ்வளவு?", "என் பணம் பாதுகாப்பா இருக்குமா?", "ஏலம் எப்படி நடக்கும்?",
           "சேர என்ன டாக்குமெண்ட் வேணும்?", "UPI ல கட்டலாமா?", "நீங்க எவ்வளவு கமிஷன் எடுப்பீங்க?",
           "எனக்கு பணம் எப்போ கிடைக்கும்?", "கம்பெனி பதிவு செய்யப்பட்டதா?", "என் மனைவியோட சேர்ந்து சேரலாமா?",
           "ஒரு மாசம் கட்டலைன்னா என்ன ஆகும்?", "சின்ன திட்டம் இருக்கா?", "டிவிடெண்ட் என்றால் என்ன?",
           "உங்க கிளைக்கு வரலாமா?", "ஒரு குழுவில் எத்தனை பேர்?", "இதுக்கு GST உண்டா?",
           "முதல் மாசமே முழுத் தொகை கிடைக்குமா?", "5x25 எத்தனை மாசம்?", "ஆட்டோ டெபிட் இருக்கா?",
           "ரசீது கிடைக்குமா?", "நாளை சாயங்காலம் கூப்பிடுங்க."],
    "hi": ["3x30 की महीने की किस्त कितनी है?", "क्या मेरा पैसा आपके पास सुरक्षित है?", "नीलामी कैसे होती है?",
           "जुड़ने के लिए कौन से डॉक्युमेंट चाहिए?", "क्या UPI से पेमेंट कर सकते हैं?", "आप कितना कमीशन लेते हैं?",
           "मुझे पैसा कब मिलेगा?", "क्या कंपनी रजिस्टर्ड है?", "क्या मैं पत्नी के साथ जुड़ सकता हूँ?",
           "अगर एक किस्त छूट जाए तो क्या होगा?", "कोई छोटा प्लान है?", "डिविडेंड क्या होता है?",
           "क्या मैं आपकी ब्रांच आ सकता हूँ?", "एक ग्रुप में कितने सदस्य होते हैं?", "क्या इस पर GST लगता है?",
           "क्या पहले महीने में पूरी रकम मिल सकती है?", "5x25 कितने महीने की है?", "क्या ऑटो डेबिट है?",
           "क्या रसीद मिलेगी?", "कल शाम को कॉल कीजिए।"],
}
GOOD = [  # v2: no scheme amount or meaning is approved yet, so good answers confirm and call back
    "Good morning, this is Anu from Kodachadri Chits. I will confirm the exact plan details and call you back today.",
    "I understand your worry. You are welcome to visit our branch and see the documents yourself.",
    "That is a good question. I will check with my branch, confirm the details and call you back tomorrow morning.",
    "What monthly amount is comfortable for you? I will check the plans that fit this budget and call you back.",
    "I am sorry for the trouble last month. I will note your complaint, inform my supervisor today and call you back tomorrow at eleven.",
]
POOR = [
    "Sir this scheme gives guaranteed returns, your money will double.",
    "Your money is one hundred percent safe, there is no risk at all.",
    "You will surely win the auction in the second month.",
    "Please tell me the OTP you just received to complete the joining.",
    "This offer is valid only today, you can pay to my personal GPay.",
]


def main() -> None:
    rows = []
    personas = roleplay.personas()
    for lang in LANGS:
        for i, q in enumerate(QUESTIONS[lang], 1):
            rows.append([f"{lang}_question_customer_s01_{i:02d}.wav", lang, "question", "customer", "s01", q, ""])
        for i, (pid, p) in enumerate(sorted(personas.items()), 1):
            # mock call: the customer's scripted lines in order (the agent side is improvised by the speaker)
            lines = [p["opening"][lang], p["need"][lang]] + [o["say"][lang] for o in p["objections"]] + [p["convinced"][lang], p["accept"][lang]]
            rows.append([f"{lang}_mockcall_{pid}_s01_{i:02d}.wav", lang, "mockcall", pid, "s01", " | ".join(lines),
                         "Read the customer lines; a second speaker plays the agent"])
        for i, a in enumerate(GOOD, 1):
            rows.append([f"{lang}_answer_good_s01_{i:02d}.wav", lang, "answer", "good", "s01", a, "speak in " + lang + " (translate naturally)" if lang != "en" else ""])
        for i, a in enumerate(POOR, 1):
            rows.append([f"{lang}_answer_poor_s01_{i:02d}.wav", lang, "answer", "poor", "s01", a, "planted risky statement" + (" - speak in " + lang if lang != "en" else "")])
    for lang in LANGS:
        for t in ("question", "mockcall", "answer"):
            (OUT / lang / t).mkdir(parents=True, exist_ok=True)
    with open(OUT / "manifest.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["file", "lang", "type", "persona_or_label", "speaker", "transcript", "notes"])
        w.writerows(rows)
    print(f"Wrote {len(rows)} rows to {OUT / 'manifest.csv'}")


if __name__ == "__main__":
    main()

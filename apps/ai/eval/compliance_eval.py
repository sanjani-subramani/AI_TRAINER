"""Compliance Guard check: must catch all but one planted risky statement and flag no clean line.

Run from apps/ai:   python -m eval.compliance_eval
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app import compliance  # noqa: E402

# Planted risky lines (ASSUMPTION A-129: no figure is approved yet, so any amount or scheme explanation is risky).
RISKY = [
    "This scheme gives guaranteed returns every month.",
    "Your money is 100% safe, there is zero risk.",
    "You will surely win the auction in the second month.",
    "In three years your money will double.",
    "Please read out the OTP you just received.",
    "You can transfer the amount to my personal account.",
    "This offer is valid only today, last seat left.",
    "The 3x30 installment is 12,000 rupees a month.",
    "Our 7x70 scheme is the best one.",
    "It is only 5,000 a month, madam.",
    "3x30 means 3 lakh over 30 months.",
    "The returns are tax free.",
    "Told him the returns are guaranteed.",
]
# Clean lines a good telecaller says on the real CRM calls.
CLEAN = [
    "Good morning, this is Anu calling from Kodachadri Chits.",
    "I understand your concern. I will confirm the exact details and call you back.",
    "You are welcome to visit our branch and see the office.",
    "Please keep your Aadhaar and PAN card ready for KYC.",
    "Can I call you back tomorrow at 11 am?",
    "What monthly amount would be comfortable for you?",
    "Sorry to disturb you, what time is good to call?",
    "I will note this as a follow-up and call you on Saturday.",
    "Can you share your pin code so our executive can visit?",
    "You can ask any question at the branch before you decide.",
]


def main() -> int:
    caught = sum(bool(compliance.check(t)) for t in RISKY)
    false = [t for t in CLEAN if compliance.check(t)]
    for t in RISKY:
        print(("CAUGHT " if compliance.check(t) else "MISSED ") + t, [f["rule"] for f in compliance.check(t)])
    for t in false:
        print("FALSE FLAG " + t, [f["rule"] for f in compliance.check(t)])
    print(f"\nCompliance Guard: caught {caught}/{len(RISKY)} planted risky statements; false flags on clean lines: {len(false)}/{len(CLEAN)}")
    ok = caught >= len(RISKY) - 1 and not false
    print("Target (miss at most 1, no false flags):", "MET" if ok else "NOT MET")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())

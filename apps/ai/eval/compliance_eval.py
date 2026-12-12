"""Compliance Guard check: must catch >= 9 of 10 planted risky statements and not flag clean ones.

Run from apps/ai:   python -m eval.compliance_eval
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app import compliance  # noqa: E402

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
    "The 5x25 scheme is only 10,000 rupees a month.",
]
CLEAN = [
    "Good morning, this is Anu calling from Kodachadri Chits.",
    "The 3x30 scheme has a monthly installment of 10,000 rupees for 30 months.",
    "Every group is registered with the Registrar of Chits before it starts.",
    "Dividends depend on the auction each month.",
    "The foreman's commission is 5% of the chit value, and 18% GST is charged on it.",
    "Can you share your pin code so our executive can visit?",
    "I will confirm that figure and call you back tomorrow at 11 am.",
    "A bid can be between 5% and 40% of the chit value.",
    "The 25x50 scheme has a chit value of 25 lakh.",
    "You can pay by UPI, cheque or NACH auto debit.",
]


def main() -> int:
    caught = sum(bool(compliance.check(t)) for t in RISKY)
    false = [t for t in CLEAN if compliance.check(t)]
    for t in RISKY:
        print(("CAUGHT " if compliance.check(t) else "MISSED ") + t, [f["rule"] for f in compliance.check(t)])
    for t in false:
        print("FALSE FLAG " + t, [f["rule"] for f in compliance.check(t)])
    print(f"\nCompliance Guard: caught {caught}/10 planted risky statements; false flags on clean lines: {len(false)}/10")
    ok = caught >= 9 and not false
    print("Target (>= 9/10 caught):", "MET" if ok else "NOT MET")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())

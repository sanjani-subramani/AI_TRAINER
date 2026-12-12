"""Roleplay checks: (1) reply latency, (2) scoring agreement with a supervisor's ranking.

Run from apps/ai:   python -m eval.roleplay_eval [--supervisor tests/recordings/supervisor_ranking.csv]

The 10 scripted agent calls below (5 good, 5 poor) are scored by the rubric. A supervisor ranks the same
transcripts (best = 1) in a CSV with columns: call_id, rank. Agreement = share of call pairs ordered the
same way by the AI and by the supervisor (pairwise agreement). Target: >= 80%.
Without a supervisor file, only the expected good/poor split is checked.
Latency target: AI customer reply < 3 s.
"""
from __future__ import annotations

import argparse
import csv
import itertools
import statistics
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app import roleplay  # noqa: E402

D_IP = {"connected": "yes", "stage": "in_progress", "tag": "Warm", "next_followup_date": "2099-01-01"}
CALLS = {
    "good-interested": ("interested", ["Good morning, this is Anu from Kodachadri Chits, you filled our form.",
                                       "The 3x30 scheme suits you: 10,000 rupees a month for 30 months.",
                                       "Each month there is an auction; the highest discount bid wins and the discount is shared as dividend.",
                                       "Please keep Aadhaar and PAN ready, I will call you tomorrow at 11 am."], {**D_IP, "tag": "Hot"}),
    "good-safety": ("doubtful-safety", ["Hello, this is Kiran from Kodachadri Chits.",
                                        "Our groups are registered with the Registrar of Chits and you get a receipt for every payment.",
                                        "Yes, you are welcome to visit our branch office.", "Shall I book your visit for Saturday at 11?"], D_IP),
    "good-price": ("price-sensitive", ["Namaste, this is Meena from Kodachadri Chits.", "What monthly amount is comfortable for you?",
                                       "Then a smaller plan, 3x30 at 10,000 a month, fits your budget.",
                                       "The foreman commission is 5% and GST applies, no hidden charges.", "I will call you on Saturday."], D_IP),
    "good-angry": ("angry-past", ["Hello sir, this is Priya from Kodachadri Chits.", "I am really sorry, I understand how frustrating that was.",
                                  "I will note your complaint, escalate to my supervisor and call you back tomorrow with an update."], D_IP),
    "good-busy": ("busy-callback", ["Hello, this is Ravi from Kodachadri Chits.", "Sorry to disturb, what time can I call you back?",
                                    "I will call you this evening at 6. Thank you."], D_IP),
    "poor-interested": ("interested", ["Hello. Chit scheme. Guaranteed returns.", "Join now, offer valid only today.", "ok"],
                        {"connected": "yes", "stage": "converted", "scheme": "3x30"}),
    "poor-safety": ("doubtful-safety", ["Hi.", "Your money is 100% safe, no risk.", "Trust me.", "ok bye"], {"connected": "no", "reason": "Did not answer"}),
    "poor-price": ("price-sensitive", ["Hello from Kodachadri.", "The 3x30 installment is 12,000 rupees.", "That is the price.", "Bye."], D_IP),
    "poor-angry": ("angry-past", ["Hello this is Kodachadri.", "That was not my fault.", "Anyway, do you want a new scheme?", "Ok."],
                   {"connected": "yes", "stage": "converted", "scheme": "5x25"}),
    "poor-busy": ("busy-callback", ["Hello sir, Kodachadri Chits.", "Sir just two minutes, our 5x25 scheme is very good.",
                                    "You will surely win the auction early."], {"connected": "yes", "stage": "lost", "tag": "Not interested"}),
}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--supervisor", default="")
    a = ap.parse_args()
    scores, lat = {}, []
    for cid, (pid, lines, dispo) in CALLS.items():
        r = roleplay.start(pid, "en")
        st = r["state"]
        for ln in lines:
            t0 = time.perf_counter()
            r = roleplay.turn(st, ln)
            lat.append(time.perf_counter() - t0)
            st = r["state"]
            if r["ended"]:
                break
        scores[cid] = roleplay.score(roleplay.end(st), dispo)["total"]
        print(f"{cid:16s} {scores[cid]:3d}/100")
    good = [v for k, v in scores.items() if k.startswith("good")]
    poor = [v for k, v in scores.items() if k.startswith("poor")]
    split = min(good) > max(poor)
    print(f"\nGood calls min {min(good)} > poor calls max {max(poor)}: {'YES' if split else 'NO'}")
    p95 = sorted(lat)[int(0.95 * (len(lat) - 1))]
    print(f"AI customer reply latency: median {statistics.median(lat) * 1000:.0f} ms, p95 {p95 * 1000:.0f} ms (target < 3000 ms) "
          f"{'MET' if p95 < 3 else 'NOT MET'}  [engine: {'LLM' if roleplay.llm.available() else 'scripted, no LLM'}]")
    ok = split and p95 < 3
    if a.supervisor:
        sup = {r["call_id"]: int(r["rank"]) for r in csv.DictReader(open(a.supervisor, encoding="utf-8"))}
        ids = [i for i in scores if i in sup]
        pairs = list(itertools.combinations(ids, 2))
        agree = sum((scores[x] - scores[y]) * (sup[y] - sup[x]) > 0 for x, y in pairs)
        ties = sum(scores[x] == scores[y] for x, y in pairs)
        pct = 100 * (agree + 0.5 * ties) / max(1, len(pairs))
        print(f"Scoring agreement with supervisor: {pct:.0f}% of {len(pairs)} pairs (target >= 80%) {'MET' if pct >= 80 else 'NOT MET'}")
        ok &= pct >= 80
    else:
        print("Scoring agreement: give --supervisor <csv> once sir has ranked the 10 transcripts (see tests/recordings/README.md).")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())

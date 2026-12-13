"""Ask-the-Trainer accuracy on the v2 question set: answerable questions, questions it must refuse, and scheme
questions whose answer must never state a value (none is approved yet).

Run from apps/ai:   python -m eval.ask_accuracy
Checks: correct answer (expected keyword present), correct refusal, and NO invented numbers
(every number in an answer must appear in the training content).
Target (CLAUDE.md section 10): >= 90% correct, 0 invented numbers.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app import rag  # noqa: E402
from app.config import settings  # noqa: E402

NUM = re.compile(r"\d[\d,]*(?:\.\d+)?")


def content_numbers() -> set[str]:
    nums: set[str] = set()
    for p in Path(settings.content_dir).rglob("*"):
        if p.suffix in (".md", ".json", ".yaml"):
            nums |= {n.replace(",", "") for n in NUM.findall(p.read_text(encoding="utf-8"))}
    return nums


def main() -> int:
    qs = yaml.safe_load((Path(__file__).parent / "ask_questions.yaml").read_text(encoding="utf-8"))["questions"]
    known = content_numbers()
    ok = invented = 0
    rows = []
    for q in qs:
        r = rag.answer(q["q"])  # all content, as if every lesson were approved
        ans = r["answer"].lower()
        bad_nums = [n for n in NUM.findall(r["answer"]) if n.replace(",", "") not in known]
        invented += bool(bad_nums)
        if q.get("never"):
            good = not any(k.lower() in ans for k in q["never"])
        elif q.get("dont_know"):
            good = not r["answered"]
        else:
            good = r["answered"] and any(k.lower() in ans for k in q["expect"]) and not bad_nums
        ok += good
        rows.append((good, q["q"], r["answer"][:110].replace("\n", " ")))
    for good, q, a in rows:
        print(("PASS " if good else "FAIL ") + q + "\n      -> " + a)
    pct = 100 * ok / len(qs)
    print(f"\nAsk-the-Trainer accuracy: {ok}/{len(qs)} = {pct:.0f}%   invented-number answers: {invented}   engine: "
          f"{'LLM ' + settings.llm_model if rag.llm.available() else 'offline extractive (no LLM)'}")
    print("Target: >= 90% and 0 invented numbers ->", "MET" if pct >= 90 and invented == 0 else "NOT MET")
    return 0 if pct >= 90 and invented == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())

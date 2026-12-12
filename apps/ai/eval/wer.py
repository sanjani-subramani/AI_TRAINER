"""Word error rate per speech-to-text engine and language, on the recordings listed in tests/recordings/manifest.csv.

Run from apps/ai:   python -m eval.wer [--engine faster-whisper] [--hyp path/to/hypotheses.csv]
* --engine faster-whisper : transcribes each .wav locally (pip install -r requirements-optional.txt).
* --hyp file.csv          : score transcripts produced elsewhere (e.g. the browser Web Speech API, IndicConformer
                            on Colab) - columns: file, hypothesis.
Targets (CLAUDE.md section 10): WER < 12% English, < 20% Tamil / Hindi on clean clips.
Only the "question" and "answer" rows are scored (mock calls have two speakers).
"""
from __future__ import annotations

import argparse
import csv
import re
import sys
import time
from collections import defaultdict
from pathlib import Path

import jiwer

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.config import REPO_ROOT  # noqa: E402

REC = REPO_ROOT / "tests" / "recordings"
TARGET = {"en": 0.12, "ta": 0.20, "hi": 0.20}


def norm(t: str) -> str:
    t = t.lower()
    t = re.sub(r"[^\w\s஀-௿ऀ-ॿ]", " ", t)
    return re.sub(r"\s+", " ", t).strip()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", default="")
    ap.add_argument("--hyp", default="")
    a = ap.parse_args()
    man = REC / "manifest.csv"
    if not man.exists():
        print("No manifest. Run: python -m eval.make_scripts, then record the files.")
        return 2
    rows = [r for r in csv.DictReader(open(man, encoding="utf-8")) if r["type"] in ("question", "answer")]
    hyps: dict[str, str] = {}
    engine = a.engine or "hypothesis-file"
    if a.hyp:
        hyps = {r["file"]: r["hypothesis"] for r in csv.DictReader(open(a.hyp, encoding="utf-8"))}
    elif a.engine == "faster-whisper":
        from faster_whisper import WhisperModel  # type: ignore
        model = WhisperModel("small", device="auto", compute_type="int8")
        for r in rows:
            p = REC / r["lang"] / r["type"] / r["file"]
            if p.exists():
                t0 = time.time()
                segs, _ = model.transcribe(str(p), language=r["lang"])
                hyps[r["file"]] = " ".join(s.text for s in segs)
                print(f"{r['file']}: {time.time() - t0:.1f}s")
    else:
        print("Give --engine faster-whisper or --hyp hypotheses.csv")
        return 2
    by_lang: dict[str, list[tuple[str, str]]] = defaultdict(list)
    for r in rows:
        if r["file"] in hyps:
            by_lang[r["lang"]].append((norm(r["transcript"]), norm(hyps[r["file"]])))
    if not by_lang:
        print("No recordings found yet - record the files listed in tests/recordings/manifest.csv first.")
        return 2
    ok = True
    for lang, pairs in sorted(by_lang.items()):
        w = jiwer.wer([p[0] for p in pairs], [p[1] for p in pairs])
        met = w < TARGET.get(lang, 0.2)
        ok &= met
        print(f"{engine:16s} {lang}: WER {w * 100:.1f}% on {len(pairs)} clips (target < {TARGET[lang] * 100:.0f}%) {'MET' if met else 'NOT MET'}")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())

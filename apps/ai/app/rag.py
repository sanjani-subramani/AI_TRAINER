"""Ask the Trainer: retrieval over the training content (content/) with sources.

Retrieval: BM25 keyword search (pure Python, no download). If sentence-transformers + BGE-M3 are installed
(requirements-optional.txt) the scores are blended with multilingual embeddings.
Answering: LLM grounded on the retrieved chunks when available, otherwise an extractive answer built from
the best sentences. Either way: answers only from content, always with sources, and "I don't know" when the
content does not cover the question. Numbers in an LLM answer must appear in the sources or the answer is
replaced by the extractive one (no invented numbers).
"""
from __future__ import annotations

import json
import math
import re
from collections import Counter
from dataclasses import dataclass
from pathlib import Path

import yaml

from . import llm
from .config import settings

FRONT = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
TOKEN = re.compile(r"[\w஀-௿ऀ-ॿ]+", re.U)
STOP = set("""a an the is are was were be been to of in on for and or with at by from as it this that these those
what which who whom how why when where do does did can could should would will shall may might i you we they he she
me my your our their its about into than then there here so if not no yes please tell explain don doesn didn isn says
aren won't wont can't cant".""".split())
# words that say nothing about the topic (ignored by the "is this question covered?" check)
GENERIC = set("""customer customers say says said get got give make know want need use like good best right new one also just
really much many first time day today now mean means become becomes does do handle deal write written field create
called name""".split())
SYNONYMS = {  # light query expansion for common telecaller wording (real-CRM terms)
    "emi": ["installment"], "instalment": ["installment"], "monthly": ["installment"],
    "fail": ["failed", "not", "connected"], "callback": ["follow", "up"], "followup": ["follow", "up"],
    "safe": ["safe", "worry"], "documents": ["aadhaar", "pan"], "kyc": ["aadhaar", "pan"],
    "dispose": ["dispose", "disposition"], "reason": ["why"], "busy": ["busy", "later", "time"],
    "open": ["opening", "greet"], "moved": ["move", "history"], "who": ["history"],
    "guaranteed": ["guaranteed", "never"], "promise": ["promise", "never"], "otp": ["otp", "never"],
    "required": ["required", "mandatory"],
}


@dataclass
class Chunk:
    path: str
    title: str
    topic: str
    text: str
    tokens: list[str]


def _stem(w: str) -> str:
    """Very light English stemming so that plural and singular match (priorities/priority, statuses/status)."""
    if w.endswith("ing") and len(w) > 6:
        return w[:-3]
    if w.endswith("ies") and len(w) > 4:
        return w[:-3] + "y"
    if w.endswith(("sses", "shes", "ches", "xes", "uses")) and len(w) > 5:
        return w[:-2]
    if w.endswith("s") and not w.endswith(("ss", "us", "is")) and len(w) > 3:
        return w[:-1]
    return w


def tokenize(text: str) -> list[str]:
    out = []
    for w in TOKEN.findall(text.lower().replace("_", " ")):
        if w in STOP or len(w) < 2:
            continue
        out.append(_stem(w))
    return out


def _lesson_chunks(path: Path, root: Path) -> list[Chunk]:
    text = path.read_text(encoding="utf-8")
    meta = {}
    mt = FRONT.match(text)
    if mt:
        meta = yaml.safe_load(mt.group(1)) or {}
        text = text[mt.end():]
    title = meta.get("title", path.stem)
    topic = meta.get("topic", "")
    rel = path.relative_to(root).as_posix()
    chunks = []
    for sec in re.split(r"\n(?=## )", text):
        sec = sec.strip()
        if not sec:
            continue
        head = sec.splitlines()[0].lstrip("# ").strip()
        chunks.append(Chunk(rel, f"{title} › {head}" if head != title else title, topic, sec, tokenize(title + " " + sec)))
    return chunks


def inr(n: int | float) -> str:
    """Indian digit grouping: 300000 -> 3,00,000."""
    s = str(int(n))
    if len(s) <= 3:
        return s
    head, tail = s[:-3], s[-3:]
    parts = []
    while len(head) > 2:
        parts.insert(0, head[-2:])
        head = head[:-2]
    if head:
        parts.insert(0, head)
    return ",".join(parts + [tail])


FACTS_FILE = "facts/approved_facts.json"


def _fact_chunks(root: Path) -> list[Chunk]:
    """One chunk per approved fact (facts taken from the real CRM code). Scheme codes are never explained."""
    p = root / FACTS_FILE
    if not p.exists():
        return []
    f = json.loads(p.read_text(encoding="utf-8"))
    out = []
    for fact in f.get("facts", []):
        t = fact["text"]
        out.append(Chunk(FACTS_FILE, f"Approved facts › {fact['id']}", fact.get("topic", "facts"), t, tokenize(t)))
    sc = f.get("scheme_codes") or {}
    if sc:
        t = (f"Scheme codes {', '.join(sc.get('codes', []))}: {sc.get('rule', '')} "
             f"They are chit fund schemes; their amounts and durations are not confirmed for training.")
        out.append(Chunk(FACTS_FILE, "Approved facts › scheme codes", "scheme-codes", t,
                         tokenize(t + " scheme code product interest worth mean amount")))
    return out


class Index:
    def __init__(self) -> None:
        self.root = Path(settings.content_dir)
        self.mtime = 0.0
        self.chunks: list[Chunk] = []
        self.df: Counter = Counter()
        self.avgdl = 1.0
        self.embedder = None
        self.vectors = None

    def _files(self) -> list[Path]:
        files = []
        for lang in ("en", "ta", "hi", "kn"):
            for sub in ("lessons", "uploads"):
                d = self.root / lang / sub
                if d.exists():
                    files += sorted(d.glob("*.md"))
        return files

    def refresh(self) -> None:
        files = self._files() + [self.root / FACTS_FILE]
        mt = max((f.stat().st_mtime for f in files if f.exists()), default=0)
        if mt <= self.mtime and self.chunks:
            return
        chunks: list[Chunk] = []
        for f in self._files():
            chunks += _lesson_chunks(f, self.root)
        chunks += _fact_chunks(self.root)
        self.chunks, self.mtime = chunks, mt
        self.df = Counter(t for c in chunks for t in set(c.tokens))
        self.avgdl = sum(len(c.tokens) for c in chunks) / max(1, len(chunks))
        self._embed()

    def _embed(self) -> None:
        try:  # optional multilingual embeddings (BGE-M3, MIT) - only if installed
            from sentence_transformers import SentenceTransformer  # type: ignore

            if self.embedder is None:
                self.embedder = SentenceTransformer("BAAI/bge-m3")
            self.vectors = self.embedder.encode([c.text for c in self.chunks], normalize_embeddings=True)
        except Exception:  # noqa: BLE001
            self.embedder, self.vectors = None, None

    def bm25(self, q: list[str], c: Chunk, k1: float = 1.4, b: float = 0.75) -> float:
        tf = Counter(c.tokens)
        n = len(self.chunks)
        s = 0.0
        for t in q:
            if t not in tf:
                continue
            idf = math.log(1 + (n - self.df[t] + 0.5) / (self.df[t] + 0.5))
            s += idf * tf[t] * (k1 + 1) / (tf[t] + k1 * (1 - b + b * len(c.tokens) / self.avgdl))
        return s

    def search(self, question: str, k: int = 4, allowed: set[str] | None = None, lang: str = "en") -> list[tuple[float, Chunk]]:
        self.refresh()
        q = tokenize(question)
        q += [t for w in q for s in SYNONYMS.get(w, []) for t in tokenize(s)]
        scored = []
        numeric = bool(re.search(r"how much|how many|amount|percent|%|rate|installment|price|cost|value", question.lower()))
        qv = self.embedder.encode([question], normalize_embeddings=True)[0] if self.embedder is not None else None
        for i, c in enumerate(self.chunks):
            if allowed is not None and c.path not in allowed:
                continue
            if c.path[:3] in ("ta/", "hi/", "kn/") and not c.path.startswith(f"{lang}/"):
                continue  # translated lessons only answer questions in that language
            s = self.bm25(q, c)
            if qv is not None:
                s = s + 6 * float((self.vectors[i] * qv).sum())
            # prefer content in the trainee's language
            if c.path.startswith(f"{lang}/"):
                s *= 1.15
            # questions asking for an amount/percentage prefer the approved facts
            if numeric and c.path.startswith("facts/"):
                s *= 1.5
            scored.append((s, c))
        scored.sort(key=lambda x: -x[0])
        return scored[:k]


INDEX = Index()
NUM = re.compile(r"\d[\d,]*(?:\.\d+)?")
DONT_KNOW = {
    "en": "I don't know - this is not covered in the approved training content. Please ask your supervisor.",
    "ta": "எனக்குத் தெரியாது - இது பயிற்சி உள்ளடக்கத்தில் இல்லை. உங்கள் மேற்பார்வையாளரிடம் கேளுங்கள்.",
    "hi": "मुझे नहीं पता - यह प्रशिक्षण सामग्री में शामिल नहीं है। कृपया अपने सुपरवाइज़र से पूछें।",
}
LANG_NAME = {"en": "English", "ta": "Tamil", "hi": "Hindi", "kn": "Kannada"}


def _units(text: str) -> list[tuple[str, str]]:
    """Split a chunk into answer units (heading, sentence). A line ending with ':' keeps its child bullets,
    so "Choose a tag:" stays together with "Hot / Warm / Cold / Other"."""
    heading = ""
    lines: list[tuple[int, str]] = []
    joinable = False  # the previous line was plain text, so a wrapped next line continues it
    for raw in text.splitlines():
        if not raw.strip():
            joinable = False
            continue
        bare = raw.strip()
        if joinable and lines and not re.match(r"([-*+|#>]|\d+[.)]\s|\*\*)", bare) and not lines[-1][1].endswith(":"):
            lines[-1] = (lines[-1][0], lines[-1][1] + " " + re.sub(r"[*`>]", "", bare))
            continue
        joinable = not bare.startswith(("|", "#"))
        if raw.count("|") >= 2:  # a markdown table row becomes one sentence: "cell 1 – cell 2 – ..."
            cells = [re.sub(r"[*`]", "", c).strip() for c in raw.strip().strip("|").split("|")]
            if all(re.fullmatch(r":?-+:?", c) for c in cells if c):
                continue
            lines.append((0, " – ".join(c for c in cells if c) + "."))
            continue
        if raw.lstrip().startswith("#") or (bare.startswith('**"') and bare.endswith('"**')):
            heading = raw.lstrip("# ").strip().strip('*"')
            lines.append((-1, heading))
            continue
        indent = len(raw) - len(raw.lstrip())
        lines.append((indent, re.sub(r"[*`>]", "", raw).strip().lstrip("-0123456789. ").strip()))
    units: list[tuple[str, str]] = []
    head = ""
    i = 0
    while i < len(lines):
        ind, ln = lines[i]
        if ind == -1:
            head = ln
            i += 1
            continue
        if ln.endswith(":"):
            kids = []
            j = i + 1
            while j < len(lines) and lines[j][0] > ind and lines[j][0] != -1:
                kids.append(lines[j][1].rstrip("."))
                j += 1
            if not kids:  # a lead-in line followed by a list at the same indent
                while j < len(lines) and lines[j][0] == ind and lines[j][0] != -1 and len(kids) < 12 and not lines[j][1].endswith(":"):
                    kids.append(lines[j][1].rstrip("."))
                    j += 1
            units.append((head, ln + " " + "; ".join(kids) + "." if kids else ln))
            units += [(head, k + ".") for k in kids if len(k.split()) >= 3]  # each item can also answer alone
            i = j if kids else i + 1
            continue
        for part in re.split(r"(?<=[.!?।])\s+", ln):
            if len(part.split()) >= 3:
                part = part.strip()
                # an item under "Never promise" / "Do not ..." must keep that word, or it reads as advice
                if re.match(r"(never|do not|don't|avoid)\b", head, re.I) and not re.match(r"(never|do not|don't)\b", part, re.I):
                    part = f"{head}: {part}"
                units.append((head, part))
        i += 1
    return units


def _idf(t: str) -> float:
    n = max(1, len(INDEX.chunks))
    return math.log(1 + (n - INDEX.df.get(t, 0) + 0.5) / (INDEX.df.get(t, 0) + 0.5))


def _extractive(question: str, hits: list[tuple[float, Chunk]]) -> tuple[str, set[int]]:
    q = set(tokenize(question))
    q |= {s for w in list(q) for s in SYNONYMS.get(w, [])}
    top = hits[0][0] if hits else 0
    cands = []
    for rank, (score, c) in enumerate(hits[:4]):
        if score < 0.5 * top:
            continue
        for head, s in _units(c.text):
            st = set(tokenize(s))
            ht = set(tokenize(head + " " + c.title))
            w = sum(_idf(t) for t in q & st) + 0.8 * sum(_idf(t) for t in (q & ht) - st)
            # lessons define terms as "**Term** - explanation": prefer the unit that defines a word from the question
            m = re.match(r"([^–:]{1,40})\s*[–:-]\s", s)
            if m and set(tokenize(m.group(1))) & q:
                w += max(_idf(t) for t in set(tokenize(m.group(1))) & q)
            if q & st or q & ht:
                cands.append((w - rank * 0.8, s, rank))
    if not cands:
        return "", set()
    cands.sort(key=lambda x: -x[0])
    best = cands[0][0]
    seen, out, used = set(), [], set()
    for w, s, rank in cands:
        if w < 0.6 * best:
            break
        if s not in seen:
            seen.add(s)
            out.append(s)
            used.add(rank)
        if len(out) == 2:
            break
    return " ".join(out), used


def _covered(question: str, hits: list[tuple[float, Chunk]]) -> bool:
    """Refuse when most of the question's key words are not in the retrieved content (off-topic questions)."""
    q = [t for t in set(tokenize(question)) if t not in GENERIC]
    if not q:
        return True
    vocab = {t for _, c in hits[:2] for t in c.tokens}
    known = [t for t in q if t in vocab or any(s in vocab for s in SYNONYMS.get(t, []))]
    return len(known) / len(q) >= 0.6


def _numbers_grounded(answer: str, context: str) -> bool:
    ctx = {n.replace(",", "") for n in NUM.findall(context)}
    return all(n.replace(",", "") in ctx for n in NUM.findall(answer) if len(n.replace(",", "")) > 1)


def answer(question: str, language: str = "en", approved: list[str] | None = None) -> dict:
    # None = all content (only when the caller did not ask for approved-only); an empty list = nothing approved yet
    allowed = set(approved) if approved is not None else None
    hits = INDEX.search(question, k=4, allowed=allowed, lang=language)
    hits = [h for h in hits if h[0] >= settings.ask_min_score]
    sources = [{"path": c.path, "title": c.title, "topic": c.topic, "score": round(s, 2), "excerpt": c.text[:240]} for s, c in hits]
    if not hits or not _covered(question, hits):
        return {"answer": DONT_KNOW.get(language, DONT_KNOW["en"]), "answered": False, "sources": [], "engine": "rules", "topic": ""}
    topic = hits[0][1].topic
    context = "\n\n".join(f"[{i + 1}] {c.title}\n{c.text}" for i, (_, c) in enumerate(hits))
    engine = "rules"
    text = None
    if llm.available():
        sys = ("You are the AI Trainer for Kodachadri Chits telecallers. Answer ONLY from the numbered context. "
               "If the context does not contain the answer, reply exactly: I don't know. "
               "Never invent numbers, never promise returns. Keep it under 90 words, simple words. "
               f"Answer in {LANG_NAME.get(language, 'English')}. Cite sources like [1].")
        text = llm.chat([{"role": "system", "content": sys},
                         {"role": "user", "content": f"Context:\n{context}\n\nQuestion: {question}"}], temperature=0.1)
        if text and "i don't know" in text.lower()[:40]:
            return {"answer": DONT_KNOW.get(language, DONT_KNOW["en"]), "answered": False, "sources": [], "engine": "llm", "topic": topic}
        if text and _numbers_grounded(text, context):
            engine = "llm"
            cited = {int(n) - 1 for n in re.findall(r"\[(\d)\]", text)}
            if cited & set(range(len(sources))):
                sources = [src for i, src in enumerate(sources) if i in cited]
        else:
            text = None
    if text is None:
        text, used = _extractive(question, hits)
        sources = [src for i, src in enumerate(sources) if i in used] or sources[:1]
        if not text:
            return {"answer": DONT_KNOW.get(language, DONT_KNOW["en"]), "answered": False, "sources": [], "engine": "rules", "topic": topic}
    return {"answer": text, "answered": True, "sources": sources, "engine": engine, "topic": topic}

"""Training content from the repo's content/ folder: lessons, quizzes, tasks, tours, personas, approved facts.

Files are read fresh on each call (they are small), so edits show up without a restart.
Approval state (draft / approved) lives in the trainer_content_item table. Only approved content feeds
Ask the Trainer, the Compliance Guard and practice calls.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

import yaml
from sqlalchemy import select
from sqlalchemy.orm import Session

from ...config import settings
from ...models import ContentItem

FRONT = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
LANGS = ("en", "ta", "hi")


def root() -> Path:
    return Path(settings.content_dir)


def _read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def _rel(path: Path) -> str:
    return path.relative_to(root()).as_posix()


def parse_lesson(path: Path) -> dict:
    text = _read(path)
    meta, body = {}, text
    match = FRONT.match(text)
    if match:
        meta = yaml.safe_load(match.group(1)) or {}
        body = text[match.end():]
    meta.setdefault("id", path.stem)
    meta.setdefault("title", path.stem)
    meta["body"] = body.strip()
    meta["path"] = _rel(path)
    meta["words"] = len(body.split())
    return meta


def lessons(lang: str = "en") -> list[dict]:
    """English lessons in `order`, replaced by the translated file when one exists for `lang`."""
    out = []
    for p in sorted((root() / "en" / "lessons").glob("*.md")):
        lesson = parse_lesson(p)
        lesson["lang"] = "en"
        translated = root() / lang / "lessons" / p.name
        if lang != "en" and translated.exists():
            t = parse_lesson(translated)
            lesson = {**lesson, **{k: t[k] for k in ("title", "body", "path", "words")}, "lang": lang,
                      "en_path": lesson["path"]}
        out.append(lesson)
    uploads = root() / "en" / "uploads"
    for p in sorted(uploads.glob("*.md")) if uploads.exists() else []:
        lesson = parse_lesson(p)
        lesson["lang"] = "en"
        lesson.setdefault("order", 900)
        out.append(lesson)
    return sorted(out, key=lambda x: (x.get("order", 500), x["id"]))


def lesson(lesson_id: str, lang: str = "en") -> dict | None:
    return next((x for x in lessons(lang) if x["id"] == lesson_id), None)


def quizzes() -> list[dict]:
    out = []
    for p in sorted((root() / "en" / "quizzes").glob("*.yaml")):
        q = yaml.safe_load(_read(p)) or {}
        q["path"] = _rel(p)
        out.append(q)
    return out


def quiz(quiz_id: str) -> dict | None:
    return next((q for q in quizzes() if q["id"] == quiz_id), None)


def all_questions() -> list[dict]:
    return [{**q, "quiz_id": z["id"]} for z in quizzes() for q in z.get("questions", [])]


def tasks() -> list[dict]:
    out = []
    for p in sorted((root() / "tasks").glob("*.yaml")):
        doc = yaml.safe_load(_read(p)) or {}
        for t in doc.get("tasks", []):
            out.append({**t, "path": _rel(p)})
    return sorted(out, key=lambda t: (t.get("order", 99), t["id"]))


def task(task_id: str) -> dict | None:
    return next((t for t in tasks() if t["id"] == task_id), None)


def tours() -> list[dict]:
    return [(yaml.safe_load(_read(p)) or {}) | {"path": _rel(p)} for p in sorted((root() / "tours").glob("*.yaml"))]


def personas() -> list[dict]:
    out = []
    for p in sorted((root() / "personas").glob("*.yaml")):
        d = yaml.safe_load(_read(p)) or {}
        d["path"] = _rel(p)
        out.append(d)
    return out


def facts() -> dict:
    return json.loads(_read(root() / "facts" / "approved_facts.json"))


def practice_file(name: str) -> Path | None:
    folder = root() / "practice-files"
    path = (folder / name).resolve()
    if path.parent != folder.resolve() or not path.is_file():
        return None
    return path


def practice_files() -> list[dict]:
    folder = root() / "practice-files"
    return [{"name": p.name, "size": p.stat().st_size} for p in sorted(folder.glob("*")) if p.is_file()] \
        if folder.exists() else []


def route_matches(pattern: str, path: str) -> bool:
    rx = "^" + re.sub(r":\w+", r"[^/]+", pattern.rstrip("/") or "/") + "/?$"
    return re.match(rx, path or "/") is not None


# ------------------------------------------------------------------ approval registry
def inventory() -> list[dict]:
    items = []
    for lang in LANGS:
        for sub in ("lessons", "uploads"):
            folder = root() / lang / sub
            for p in sorted(folder.glob("*.md")) if folder.exists() else []:
                lsn = parse_lesson(p)
                items.append({"path": lsn["path"], "kind": "lesson", "lang": lang, "title": lsn["title"]})
    for q in quizzes():
        items.append({"path": q["path"], "kind": "quiz", "lang": "en", "title": q.get("title", q["id"])})
    for p in sorted((root() / "tasks").glob("*.yaml")):
        items.append({"path": _rel(p), "kind": "tasks", "lang": "en", "title": p.stem})
    for t in tours():
        items.append({"path": t["path"], "kind": "tour", "lang": "en", "title": t.get("title", t.get("id", ""))})
    for pr in personas():
        items.append({"path": pr["path"], "kind": "persona", "lang": "en", "title": pr.get("name", pr.get("id", ""))})
    drafts = root() / "drafts"
    for p in sorted(drafts.rglob("*.*")) if drafts.exists() else []:
        if p.suffix in (".md", ".yaml"):
            items.append({"path": _rel(p), "kind": "draft", "lang": "en", "title": p.stem})
    items.append({"path": "facts/approved_facts.json", "kind": "facts", "lang": "en", "title": "Approved facts"})
    return items


def sync_registry(db: Session) -> dict[str, ContentItem]:
    existing = {c.path: c for c in db.scalars(select(ContentItem))}
    for it in inventory():
        if it["path"] not in existing:
            item = ContentItem(path=it["path"], kind=it["kind"], lang=it["lang"], title=it["title"], status="draft")
            db.add(item)
            existing[it["path"]] = item
        else:
            existing[it["path"]].title = it["title"]
    db.flush()
    return existing


# ------------------------------------------------------------------ Call-to-Lesson drafts -> published
C2L_DRAFTS = "drafts/call-to-lesson/"


def published_target(draft_path: str) -> Path | None:
    """Where an approved Call-to-Lesson draft is published: lessons to en/uploads/, customers to personas/."""
    if not draft_path.startswith(C2L_DRAFTS):
        return None
    name = draft_path[len(C2L_DRAFTS):]
    if "/" in name or not name.startswith("c2l-"):
        return None
    if name.endswith(".persona.yaml"):
        return root() / "personas" / name.replace(".persona.yaml", ".yaml")
    if name.endswith(".md"):
        return root() / "en" / "uploads" / name
    return None


def publish_draft(db: Session, draft_path: str, approve: bool, reviewer: str, when) -> str | None:
    """Approve -> copy the draft to its live folder and mark that copy approved. Back to draft -> remove the copy."""
    target = published_target(draft_path)
    if target is None:
        return None
    src = root() / draft_path
    if approve:
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(_read(src), encoding="utf-8")
    elif target.exists():
        target.unlink()
    items = sync_registry(db)
    item = items.get(_rel(target))
    if item is not None:
        item.status = "approved" if approve else "draft"
        item.reviewed_by, item.reviewed_at = reviewer, when
    return _rel(target)


def approved_paths(db: Session) -> set[str]:
    return {c.path for c in db.scalars(select(ContentItem).where(ContentItem.status == "approved"))}

def is_practice_example(path: str) -> bool:
    """Made-up practice content (collections, overdue, auctions, payments) is marked `practice_example: true`."""
    f = root() / path
    return f.exists() and re.search(r"^\s*-?\s*practice_example:\s*true", _read(f), re.M) is not None


def approve_all(db: Session, reviewer: str, when) -> list[str]:
    """Approve every real-CRM content file still in draft. Practice examples stay draft (they keep their
    "needs confirmation" label and already work without approval); Call-to-Lesson drafts still need a person."""
    done = []
    for path, item in sorted(sync_registry(db).items()):
        if item.status == "approved" or path.startswith(C2L_DRAFTS) or is_practice_example(path):
            continue
        item.status, item.reviewed_by, item.reviewed_at = "approved", reviewer, when
        done.append(path)
    return done

"""Loads training content from the repo's content/ folder (lessons, quizzes, tasks, tours, personas, facts).

Files are read fresh on each call (they are small) so content edits show up without a restart.
Approval state (draft / approved) lives in the content_items table.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

import yaml
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..models import ContentItem

ROOT = Path(settings.content_dir)
FRONT = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)


def _read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def parse_lesson(path: Path) -> dict:
    text = _read(path)
    meta, body = {}, text
    mt = FRONT.match(text)
    if mt:
        meta = yaml.safe_load(mt.group(1)) or {}
        body = text[mt.end():]
    meta.setdefault("id", path.stem)
    meta.setdefault("title", path.stem)
    meta["body"] = body.strip()
    meta["path"] = path.relative_to(ROOT).as_posix()
    meta["words"] = len(body.split())
    return meta


def lessons(lang: str = "en") -> list[dict]:
    """English lessons, replaced by the translated file when one exists for `lang`."""
    out = []
    for p in sorted((ROOT / "en" / "lessons").glob("*.md")):
        lesson = parse_lesson(p)
        tr = ROOT / lang / "lessons" / p.name
        if lang != "en" and tr.exists():
            t = parse_lesson(tr)
            lesson = {**lesson, **{k: t[k] for k in ("title", "body", "path", "words")}, "lang": lang}
        else:
            lesson["lang"] = "en"
        out.append(lesson)
    for p in sorted((ROOT / "en" / "uploads").glob("*.md")) if (ROOT / "en" / "uploads").exists() else []:
        lesson = parse_lesson(p)
        lesson["lang"] = "en"
        out.append(lesson)
    return out


def lesson(lesson_id: str, lang: str = "en") -> dict | None:
    return next((x for x in lessons(lang) if x["id"] == lesson_id), None)


def quizzes() -> list[dict]:
    out = []
    for p in sorted((ROOT / "en" / "quizzes").glob("*.yaml")):
        q = yaml.safe_load(_read(p))
        q["path"] = p.relative_to(ROOT).as_posix()
        out.append(q)
    return out


def quiz(quiz_id: str) -> dict | None:
    return next((q for q in quizzes() if q["id"] == quiz_id), None)


def all_questions() -> list[dict]:
    return [{**q, "quiz_id": z["id"]} for z in quizzes() for q in z["questions"]]


def tasks() -> list[dict]:
    out = []
    for p in sorted((ROOT / "tasks").glob("*.yaml")):
        doc = yaml.safe_load(_read(p)) or {}
        for t in doc.get("tasks", []):
            t["path"] = p.relative_to(ROOT).as_posix()
            out.append(t)
    return out


def task(task_id: str) -> dict | None:
    return next((t for t in tasks() if t["id"] == task_id), None)


def tours() -> list[dict]:
    return [yaml.safe_load(_read(p)) | {"path": p.relative_to(ROOT).as_posix()} for p in sorted((ROOT / "tours").glob("*.yaml"))]


def personas() -> list[dict]:
    out = []
    for p in sorted((ROOT / "personas").glob("*.yaml")):
        d = yaml.safe_load(_read(p))
        d["path"] = p.relative_to(ROOT).as_posix()
        out.append(d)
    return out


def facts() -> dict:
    return json.loads(_read(ROOT / "facts" / "schemes.json"))


def route_matches(pattern: str, path: str) -> bool:
    rx = "^" + re.sub(r":\w+", r"[^/]+", pattern) + "$"
    return re.match(rx, path) is not None


# ------------------------------------------------------------------ approval registry
def inventory() -> list[dict]:
    items = []
    for lang in ("en", "ta", "hi"):
        for sub in ("lessons", "uploads"):
            for p in sorted((ROOT / lang / sub).glob("*.md")) if (ROOT / lang / sub).exists() else []:
                lsn = parse_lesson(p)
                items.append({"path": lsn["path"], "kind": "lesson", "lang": lang, "title": lsn["title"]})
    for q in quizzes():
        items.append({"path": q["path"], "kind": "quiz", "lang": "en", "title": q["title"]})
    for p in sorted((ROOT / "tasks").glob("*.yaml")):
        items.append({"path": p.relative_to(ROOT).as_posix(), "kind": "tasks", "lang": "en", "title": p.stem})
    for t in tours():
        items.append({"path": t["path"], "kind": "tour", "lang": "en", "title": t.get("title", t["id"])})
    for pr in personas():
        if pr["id"].startswith("c2l-"):
            continue  # live copy of an approved Call-to-Lesson scenario; tracked via drafts/personas/
        items.append({"path": pr["path"], "kind": "persona", "lang": "en", "title": pr.get("name", pr["id"])})
    drafts = ROOT / "drafts" / "personas"
    for p in sorted(drafts.glob("*.yaml")) if drafts.exists() else []:
        d = yaml.safe_load(_read(p)) or {}
        items.append({"path": p.relative_to(ROOT).as_posix(), "kind": "scenario", "lang": "en", "title": d.get("name", p.stem)})
    items.append({"path": "facts/schemes.json", "kind": "facts", "lang": "en", "title": "Approved scheme facts"})
    return items


def sync_registry(db: Session) -> dict[str, ContentItem]:
    existing = {c.path: c for c in db.scalars(select(ContentItem))}
    for it in inventory():
        if it["path"] not in existing:
            c = ContentItem(path=it["path"], kind=it["kind"], lang=it["lang"], title=it["title"], status="draft")
            db.add(c)
            existing[it["path"]] = c
        else:
            existing[it["path"]].title = it["title"]
    db.commit()
    return existing


def approved_paths(db: Session) -> set[str]:
    return {c.path for c in db.scalars(select(ContentItem).where(ContentItem.status == "approved"))}

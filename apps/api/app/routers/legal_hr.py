"""Legal dashboard / suit-file reports and the HR report (read-only summaries over sandbox data)."""
from __future__ import annotations

from collections import Counter
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from ..db import get_db
from ..deps import require, sandbox_id
from ..services import ops

router = APIRouter(prefix="/api", tags=["legal", "hr"])

LEGAL_STAGES = ["Notice sent", "Reply awaited", "Suit filed", "Hearing", "Decree", "Execution", "Settled", "Closed"]


def _prospects(db: Session, sid: int) -> list[m.Record]:
    return db.scalars(select(m.Record).where(m.Record.sandbox_id == sid, m.Record.entity == "legal_prospect")).all()


@router.get("/legal/dashboard")
def legal_dashboard(_u=Depends(require("legal")), sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    rows = _prospects(db, sid)
    stages = Counter(r.data.get("stage", "Notice sent") for r in rows)
    overdue = sum(float(r.data.get("overdue_amount") or 0) for r in rows)
    sf = db.scalars(select(m.Enrollment).where(m.Enrollment.sandbox_id == sid, m.Enrollment.status == "SF")).all()
    today = date.today()
    upcoming = sorted([{"case_no": r.data.get("case_no"), "member": r.data.get("member"), "next_hearing": r.data.get("next_hearing"),
                        "stage": r.data.get("stage")} for r in rows if str(r.data.get("next_hearing", "")) >= today.isoformat()],
                      key=lambda x: x["next_hearing"])[:8]
    return {"cases": len(rows), "suit_files": len(sf), "overdue_amount": round(overdue, 2),
            "by_stage": [{"stage": s, "count": stages.get(s, 0)} for s in LEGAL_STAGES], "upcoming_hearings": upcoming}


@router.get("/legal/suit-case-wise")
def suit_case_wise(_u=Depends(require("legal")), sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    return [{"id": r.id, **r.data} for r in _prospects(db, sid) if r.data.get("stage") in
            ("Suit filed", "Hearing", "Decree", "Execution", "Settled", "Closed")]


@router.get("/legal/subscriber-wise")
def subscriber_wise(_u=Depends(require("legal")), sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    mem = {x.id: x for x in db.scalars(select(m.Member).where(m.Member.sandbox_id == sid))}
    groups = {g.id: g for g in db.scalars(select(m.ChitGroup).where(m.ChitGroup.sandbox_id == sid))}
    out = []
    for e in db.scalars(select(m.Enrollment).where(m.Enrollment.sandbox_id == sid, m.Enrollment.status == "SF")):
        x = mem.get(e.member_id)
        out.append({"enrollment_id": e.id, "member": x.name if x else "", "member_code": x.code if x else "",
                    "phone": x.phone if x else "", "group": groups[e.group_id].code, "ticket_no": e.ticket_no,
                    "prize_amount": e.prize_amount, "outstanding": ops.outstanding(db, e.id, date.today())})
    return out


class StageIn(BaseModel):
    stage: str
    next_hearing: str = ""
    court: str = ""
    note: str = ""


@router.post("/legal/prospects/{rid}/stage")
def move_stage(rid: int, body: StageIn, _u=Depends(require("legal", "edit")), sid: int = Depends(sandbox_id),
               db: Session = Depends(get_db)):
    r = db.get(m.Record, rid)
    if not r or r.sandbox_id != sid or r.entity != "legal_prospect":
        raise HTTPException(404, "Case not found")
    if body.stage not in LEGAL_STAGES:
        raise HTTPException(422, "Unknown stage")
    cur = LEGAL_STAGES.index(r.data.get("stage", "Notice sent")) if r.data.get("stage") in LEGAL_STAGES else 0
    nxt = LEGAL_STAGES.index(body.stage)
    if nxt < cur and body.stage not in ("Settled", "Closed"):
        raise HTTPException(422, "A case cannot move back to an earlier stage")
    if body.stage in ("Suit filed", "Hearing") and not (body.court or r.data.get("court", "-") not in ("", "-")):
        raise HTTPException(422, "Enter the court name")
    r.data = {**r.data, "stage": body.stage, "next_hearing": body.next_hearing or r.data.get("next_hearing", ""),
              "court": body.court or r.data.get("court", "-"), "last_note": body.note}
    db.commit()
    return {"id": r.id, **r.data}


@router.get("/hr/report")
def hr_report(_u=Depends(require("hr")), sid: int = Depends(sandbox_id), db: Session = Depends(get_db)):
    emps = db.scalars(select(m.Employee).where(m.Employee.sandbox_id == sid)).all()
    att = db.scalars(select(m.Record).where(m.Record.sandbox_id == sid, m.Record.entity == "attendance")).all()
    return {"headcount": len(emps), "active": sum(e.active for e in emps),
            "by_branch": [{"name": k, "count": v} for k, v in Counter(e.branch_code for e in emps).most_common()],
            "by_designation": [{"name": k, "count": v} for k, v in Counter(e.designation for e in emps).most_common()],
            "by_department": [{"name": k, "count": v} for k, v in Counter(e.department for e in emps).most_common()],
            "attendance": [{"id": r.id, **r.data} for r in att]}

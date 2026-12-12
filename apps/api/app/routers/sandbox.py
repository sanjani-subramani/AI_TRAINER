from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import models as m
from ..db import get_db
from ..deps import current_user, sandbox_id
from ..seed import reset_sandbox

router = APIRouter(prefix="/api/sandbox", tags=["sandbox"])


@router.get("")
def info(sid: int = Depends(sandbox_id), user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    sb = db.get(m.Sandbox, sid)
    counts = {t.__tablename__: db.scalar(select(func.count()).select_from(t).where(t.sandbox_id == sid))
              for t in (m.Lead, m.Campaign, m.Member, m.ChitGroup, m.Receipt, m.Voucher)}
    return {"id": sid, "seeded_at": sb.seeded_at, "reset_count": sb.reset_count, "counts": counts}


@router.post("/reset")
def reset(user: m.User = Depends(current_user), db: Session = Depends(get_db)):
    """'Reset my practice data': wipe this trainee's sandbox and re-create the seed company."""
    sb = reset_sandbox(db, user)
    return {"ok": True, "reset_count": sb.reset_count, "seeded_at": sb.seeded_at}

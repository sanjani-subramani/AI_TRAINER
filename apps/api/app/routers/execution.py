"""Execution page endpoints (clone only, /trainer/crm/*) and the dialer webhook (/api/v1/webhook/dialer/*).

ASSUMPTION A-103: the real CRM has no API for the Execution page yet (its queue is mock data).
ASSUMPTION A-121: the real dialer webhook is public. In the clone it needs a training login, because every call
record belongs to one trainee's sandbox; practice calls create records through /trainer/crm/calls/*.
"""
from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Request, UploadFile
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from ..core.auth import require_login, require_permission
from ..core.context import LoginContext
from ..core.errors import AuthorizationError, BadRequest, ok
from ..db import get_db
from ..services import execution as svc
from ..services.trainer import compliance_guard

router = APIRouter(prefix="/trainer/crm", tags=["Execution (clone only)"])
webhook_router = APIRouter(prefix="/api/v1/webhook/dialer", tags=["Dialer webhook"])

VIEW_PERMISSIONS = ("execution-view", "campaign-view", "assignleads-view")


def _can_execute(ctx: LoginContext, db: Session) -> None:
    if ctx.training_role == "admin":
        return
    require_permission(ctx, db, "execution-view")


def _can_view(ctx: LoginContext, db: Session) -> None:
    if ctx.training_role == "admin":
        return
    last: AuthorizationError | None = None
    for perm in VIEW_PERMISSIONS:
        try:
            require_permission(ctx, db, perm)
            return
        except AuthorizationError as exc:
            last = exc
    raise last  # type: ignore[misc]


async def _json(request: Request) -> dict:
    raw = await request.body()
    if not raw:
        return {}
    try:
        import json
        data = json.loads(raw)
    except ValueError as exc:
        raise BadRequest(f"JSON parse error: {exc}") from exc
    return data if isinstance(data, dict) else {}


@router.get("/outcomes")
def outcomes(ctx: LoginContext = Depends(require_login)):
    return ok({"outcomes": [{"value": k, "label": v} for k, v in svc.OUTCOMES.items()],
               "substatusByOutcome": svc.OUTCOME_SUBSTATUS, "interestLevels": list(svc.INTEREST_LEVELS),
               "note": "ASSUMPTION A-100: outcome to sub-status mapping, to confirm with sir"})


@router.get("/queue")
def queue(campaignId: int | None = None, ctx: LoginContext = Depends(require_login),  # noqa: N803
          db: Session = Depends(get_db)):
    _can_execute(ctx, db)
    return ok(svc.queue(db, ctx, campaignId))


@router.post("/calls/start", status_code=201)
async def start_call(request: Request, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    _can_execute(ctx, db)
    return JSONResponse(status_code=201, content=ok(svc.start_call(db, ctx, await _json(request))))


@router.post("/calls/{record_id}/end")
async def end_call(record_id: int, request: Request, ctx: LoginContext = Depends(require_login),
                   db: Session = Depends(get_db)):
    _can_execute(ctx, db)
    return ok(svc.end_call(db, ctx, record_id, await _json(request)))


@router.post("/dispositions", status_code=201)
async def disposition(request: Request, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    _can_execute(ctx, db)
    body = await _json(request)
    saved = svc.save_disposition(db, ctx, body)
    guard = compliance_guard.check_and_record(db, ctx, body.get("notes") or "", "DISPOSITION",
                                              _int(body.get("campaignId")), _int(body.get("leadId")))
    return JSONResponse(status_code=201, content=ok({**saved, "compliance": guard}))


@router.get("/leads/{campaign_id}/{lead_id}/activity")
def lead_activity(campaign_id: int, lead_id: int, ctx: LoginContext = Depends(require_login),
                  db: Session = Depends(get_db)):
    _can_view(ctx, db)
    return ok(svc.lead_activity(db, ctx, campaign_id, lead_id))


@router.get("/leads/{campaign_id}/{lead_id}/history")
def lead_history(campaign_id: int, lead_id: int, ctx: LoginContext = Depends(require_login),
                 db: Session = Depends(get_db)):
    _can_view(ctx, db)
    return ok(svc.lead_history(db, ctx, campaign_id, lead_id))


@router.post("/leads/{campaign_id}/{lead_id}/activity", status_code=201)
async def add_message(campaign_id: int, lead_id: int, request: Request, ctx: LoginContext = Depends(require_login),
                      db: Session = Depends(get_db)):
    _can_execute(ctx, db)
    body = await _json(request)
    saved = svc.add_message(db, ctx, campaign_id, lead_id, body)
    text = " ".join(str(body.get(k) or "") for k in ("subject", "text")).strip()
    guard = compliance_guard.check_and_record(db, ctx, text, str(body.get("type") or "COMMENT").upper()[:30],
                                              campaign_id, lead_id)
    return JSONResponse(status_code=201, content=ok({**saved, "compliance": guard}))


def _int(value) -> int | None:
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


@router.post("/leads/{campaign_id}/{lead_id}/attachments", status_code=201)
async def add_attachment(campaign_id: int, lead_id: int, file: UploadFile = File(...),
                         ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    _can_execute(ctx, db)
    data = await file.read()
    return JSONResponse(status_code=201, content=ok(svc.add_attachment(
        db, ctx, campaign_id, lead_id, file.filename or "file", data, file.content_type)))


# ----------------------------------------------------------------------------- dialer webhook
@webhook_router.get("/health")
def webhook_health():
    return ok({"status": "UP", "service": "crm-dialer-webhook",
               "timestamp": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")})


@webhook_router.post("/call-record", status_code=201)
async def call_record(request: Request, ctx: LoginContext = Depends(require_login), db: Session = Depends(get_db)):
    """Form fields like the real webhook. Recording upload is not supported in the clone (calls are simulated)."""
    form = await request.form()
    params: dict[str, str] = {}
    for key, value in form.multi_items():
        if hasattr(value, "read"):
            if key == "file":
                raise BadRequest("Recording upload is not available in the training clone (calls are simulated)")
            raise BadRequest(f"Only a file part named 'file' is accepted; got: [{key}]")
        params[key] = value
    for key, value in request.query_params.multi_items():
        params.setdefault(key, value)
    return JSONResponse(status_code=201, content=ok(svc.upsert_call_record(db, ctx, params)))

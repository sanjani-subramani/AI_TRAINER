"""CampaignController, CampaignLeadController, LeadAssignmentController and LeadStatsController of the real
backend: same paths, bodies, envelopes and error codes."""
from __future__ import annotations

import json
from datetime import date

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from ..core.auth import authorize
from ..core.context import LoginContext
from ..core.errors import BadRequest, ok
from ..db import get_db
from ..services import campaigns as svc
from ..services import stats

router = APIRouter(prefix="/api/v1", tags=["Campaigns"], dependencies=[Depends(authorize)])


def _created(body: dict) -> JSONResponse:
    return JSONResponse(status_code=201, content=body)


async def _json_body(request: Request) -> dict:
    raw = await request.body()
    if not raw:
        raise BadRequest("Required request body is missing")
    try:
        data = json.loads(raw)
    except ValueError as exc:
        raise BadRequest(f"JSON parse error: {exc}") from exc
    return data if isinstance(data, dict) else {}


async def _campaign_and_file(request: Request) -> tuple[dict, bytes | None, str | None]:
    """JSON body, or multipart with a JSON part 'campaign' and an optional part 'file'."""
    content_type = request.headers.get("content-type", "").lower()
    if content_type.startswith("multipart/form-data"):
        form = await request.form()
        part = form.get("campaign")
        if part is None:
            raise BadRequest("Required part 'campaign' is not present.")
        raw = await part.read() if hasattr(part, "read") else str(part).encode("utf-8")
        try:
            body = json.loads(raw or b"{}")
        except ValueError as exc:
            raise BadRequest(f"JSON parse error: {exc}") from exc
        upload = form.get("file")
        if upload is not None and hasattr(upload, "read"):
            content = await upload.read()
            return body, content or None, upload.filename
        return body, None, None
    return await _json_body(request), None, None


def _int(value, name: str) -> int:
    try:
        return int(value)
    except (TypeError, ValueError) as exc:
        raise BadRequest(f"Method parameter '{name}': Failed to convert value of type 'java.lang.String' to required "
                         f"type 'java.lang.Long'; For input string: \"{value}\"") from exc


# ----------------------------------------------------------------------------- campaigns
@router.post("/campaigns/create", status_code=201)
async def create_campaign(request: Request, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    body, content, file_name = await _campaign_and_file(request)
    campaign = svc.create_campaign(db, ctx, body)
    if content:
        svc.import_leads(db, ctx, campaign["id"], content, file_name)
    db.commit()
    return _created(ok(campaign))


@router.post("/campaigns/update/{campaignId}")
async def update_campaign(campaignId: str, request: Request, ctx: LoginContext = Depends(authorize),  # noqa: N803
                          db: Session = Depends(get_db)):
    campaign_id = _int(campaignId, "campaignId")
    body, content, file_name = await _campaign_and_file(request)
    campaign = svc.update_campaign(db, ctx, campaign_id, body)
    if content:
        svc.import_leads(db, ctx, campaign_id, content, file_name)
    db.commit()
    return ok(campaign)


@router.get("/campaigns/get/{campaignId}")
def get_campaign(campaignId: str, ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):  # noqa: N803
    return ok(svc.campaign_response(svc.find_campaign(db, ctx.sandbox, _int(campaignId, "campaignId"))))


@router.get("/campaigns/list")
def list_campaigns(ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    return ok(svc.list_campaigns_basic(db, ctx.sandbox))


# ----------------------------------------------------------------------------- campaign leads
@router.post("/campaigns/{campaignId}/leads/add", status_code=201)
async def add_leads(campaignId: str, request: Request, ctx: LoginContext = Depends(authorize),  # noqa: N803
                    db: Session = Depends(get_db)):
    summary = svc.add_leads_request(db, ctx, _int(campaignId, "campaignId"), await _json_body(request))
    db.commit()
    return _created(ok(summary))


@router.post("/campaigns/{campaignId}/leads/import", status_code=201)
async def import_leads(campaignId: str, request: Request, ctx: LoginContext = Depends(authorize),  # noqa: N803
                       db: Session = Depends(get_db)):
    campaign_id = _int(campaignId, "campaignId")
    if not request.headers.get("content-type", "").lower().startswith("multipart/form-data"):
        raise BadRequest("Current request is not a multipart request")
    form = await request.form()
    upload = form.get("file")
    if upload is None or not hasattr(upload, "read"):
        raise BadRequest("Required part 'file' is not present.")
    summary = svc.import_leads(db, ctx, campaign_id, await upload.read(), upload.filename)
    db.commit()
    return _created(ok(summary))


@router.post("/campaigns/{campaignId}/leads/update/{leadId}")
async def update_lead(campaignId: str, leadId: str, request: Request,  # noqa: N803
                      ctx: LoginContext = Depends(authorize), db: Session = Depends(get_db)):
    lead = svc.update_lead(db, ctx, _int(campaignId, "campaignId"), _int(leadId, "leadId"), await _json_body(request))
    db.commit()
    return ok(lead)


@router.post("/campaigns/{campaignId}/leads/status")
async def update_lead_status(campaignId: str, request: Request, ctx: LoginContext = Depends(authorize),  # noqa: N803
                             db: Session = Depends(get_db)):
    result = svc.update_lead_status(db, ctx, _int(campaignId, "campaignId"), await _json_body(request))
    db.commit()
    return ok(result)


@router.post("/campaigns/{campaignId}/leads/list")
async def list_leads(campaignId: str, request: Request, ctx: LoginContext = Depends(authorize),  # noqa: N803
                     db: Session = Depends(get_db)):
    raw = await request.body()
    search = json.loads(raw) if raw else {}
    search = svc.lead_search_dto(_int(campaignId, "campaignId"), search if isinstance(search, dict) else {})
    return ok(svc.filtered_leads(db, ctx.sandbox, search))


@router.post("/campaigns/{campaignId}/assignment")
async def assign_leads(campaignId: str, request: Request, ctx: LoginContext = Depends(authorize),  # noqa: N803
                       db: Session = Depends(get_db)):
    result = svc.assign_leads(db, ctx, _int(campaignId, "campaignId"), await _json_body(request))
    db.commit()
    return ok(result)


# ----------------------------------------------------------------------------- stats
def _date(value: str | None, name: str) -> date | None:
    if value in (None, ""):
        return None
    try:
        return date.fromisoformat(value)
    except ValueError as exc:
        raise BadRequest(f"Method parameter '{name}': Failed to convert value of type 'java.lang.String' to "
                         f"required type 'java.time.LocalDate'") from exc


def _opt_int(value: str | None, name: str) -> int | None:
    return None if value in (None, "") else _int(value, name)


@router.get("/lead-statuses")
def lead_statuses():
    return ok(list(svc.LEAD_STATUSES))


@router.get("/campaigns/{campaignId}/lead-stats")
def campaign_lead_stats(campaignId: str, ctx: LoginContext = Depends(authorize),  # noqa: N803
                        db: Session = Depends(get_db)):
    return ok(stats.campaign_lead_stats(db, ctx.sandbox, _int(campaignId, "campaignId")))


@router.get("/campaign-lead-stats")
def all_campaign_lead_stats(campaignId: str | None = None, startDate: str | None = None,  # noqa: N803
                            endDate: str | None = None, ctx: LoginContext = Depends(authorize),  # noqa: N803
                            db: Session = Depends(get_db)):
    return ok(stats.all_campaign_lead_stats(db, ctx.sandbox, _opt_int(campaignId, "campaignId"),
                                            _date(startDate, "startDate"), _date(endDate, "endDate")))


@router.get("/dashboard/list")
def dashboard_list(campaignId: str | None = None, leadStatus: str | None = None,  # noqa: N803
                   startDate: str | None = None, endDate: str | None = None,  # noqa: N803
                   page: int = 0, size: int = 10, ctx: LoginContext = Depends(authorize),
                   db: Session = Depends(get_db)):
    status = None
    if leadStatus not in (None, ""):
        status = leadStatus.strip()
        if status not in svc.LEAD_STATUSES:
            raise BadRequest(f"Method parameter 'leadStatus': Failed to convert value of type 'java.lang.String' to "
                             f"required type 'com.crm.campaign.domain.model.LeadStatus'; No enum constant "
                             f"com.crm.campaign.domain.model.LeadStatus.{leadStatus}")
    return ok(stats.lead_stats_list(db, ctx.sandbox, _opt_int(campaignId, "campaignId"), status,
                                    _date(startDate, "startDate"), _date(endDate, "endDate"), page, size))

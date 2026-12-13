"""Execution (dialer) page backend for the clone, plus the dialer call-record upsert.

The real Execution page still runs on mock data (mockQueueData.js) and the real backend has no API for
dispositions, comments, attachments or simulated messages. ASSUMPTION A-103: the clone adds /trainer/crm/*
endpoints for them. Calls are SIMULATED: nothing is dialled; each call only creates a call record.
"""
from __future__ import annotations

import re
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.context import LoginContext
from ..core.errors import BadRequest, BusinessException, ErrorCodes
from ..core.ids import next_id
from ..core.serialize import aware, now_utc
from ..models import (
    CallRecord,
    Campaign,
    CampaignLead,
    Employee,
    Lead,
    LeadActivity,
    LeadAssignmentHistory,
    MemberReference,
)
from . import campaigns as camp
from .stats import zone

# The real dispose dialog (CallAreaSection.jsx)
OUTCOMES = {
    "CONNECTED_INTERESTED": "Connected - Interested",
    "CONNECTED_NOT_INTERESTED": "Connected - Not Interested",
    "RNR": "RNR (Ring No Response)",
    "FOLLOW_UP": "Call Back / Follow Up Required",
    "WRONG_NUMBER": "Wrong Number",
    "BUSY": "Line Busy",
}
# ASSUMPTION A-100 (to confirm with sir): outcome -> sub-status. The status itself never changes here.
OUTCOME_SUBSTATUS = {
    "CONNECTED_NOT_INTERESTED": "NOT_INTERESTED",
    "RNR": "RNR",
    "BUSY": "RNR",
    "FOLLOW_UP": "NOT_NOW",
    "WRONG_NUMBER": None,  # remark only, sub-status unchanged
}
INTEREST_LEVELS = ("HOT", "WARM")
MESSAGE_TYPES = ("COMMENT", "WHATSAPP", "SMS", "EMAIL")
SIMULATED_TYPES = ("WHATSAPP", "SMS", "EMAIL")

CALL_FIELDS = ["callId", "agentPhone", "leadPhone", "callDirection", "callStatus", "startTime", "endTime",
               "answeredAt", "durationSeconds", "campaignId", "notes", "deviceId", "externalCallId",
               "failureReason", "appVersion", "recordingExpected"]
CALL_DIRECTIONS = ["OUTBOUND", "INBOUND", "UNKNOWN"]
CALL_STATUSES = ["COMPLETED", "MISSED", "BUSY", "FAILED", "REJECTED", "UNKNOWN"]
CALL_ID_RE = re.compile(r"^[A-Za-z0-9._-]{1,64}$")
WEBHOOK_USER = "DIALER_WEBHOOK"


def _fmt(dt: datetime | None, pattern: str) -> str:
    if dt is None:
        return ""
    return aware(dt).astimezone(zone()).strftime(pattern)


def _my_employee(db: Session, ctx: LoginContext) -> Employee | None:
    if not ctx.employee_id:
        return None
    return db.scalar(select(Employee).where(Employee.sandbox_id == ctx.sandbox,
                                            Employee.employee_id == ctx.employee_id))


def _require_my_employee(db: Session, ctx: LoginContext) -> Employee:
    emp = _my_employee(db, ctx)
    if emp is None:
        raise BusinessException(ErrorCodes.RESOURCE_NOT_FOUND, "No employee record is linked to this login")
    return emp


def _is_staff(ctx: LoginContext) -> bool:
    return ctx.training_role in ("admin", "supervisor")


def _working_mapping(db: Session, ctx: LoginContext, campaign_id: int, lead_id: int) -> CampaignLead:
    """The lead must be in the campaign; a trainee may only work leads assigned to them (ASSUMPTION A-122)."""
    camp.validate_campaign_exists(db, ctx.sandbox, campaign_id)
    mapping = camp.find_mapping(db, ctx.sandbox, campaign_id, lead_id)
    if not _is_staff(ctx):
        emp = _require_my_employee(db, ctx)
        if mapping.assigned_employee_id != emp.id:
            raise BusinessException(ErrorCodes.LEAD_NOT_ASSIGNED, f"Lead is not assigned to you. Lead id: {lead_id}")
    return mapping


# ----------------------------------------------------------------------------- queue
def queue(db: Session, ctx: LoginContext, campaign_id: int | None) -> dict:
    """The logged-in user's ACTIVE leads, with the fields the real mock queue shows."""
    emp = _my_employee(db, ctx)
    emps = camp.employee_names(db, ctx.sandbox)
    by_code = {v["code"]: v for v in emps.values() if v["code"]}
    campaigns = {c.id: c for c in db.scalars(select(Campaign).where(Campaign.sandbox_id == ctx.sandbox)).all()}
    mine: list[CampaignLead] = []
    if emp is not None:
        mine = list(db.scalars(select(CampaignLead).where(
            CampaignLead.sandbox_id == ctx.sandbox, CampaignLead.assigned_employee_id == emp.id,
            CampaignLead.status == "ACTIVE")).all())
    counts: dict[int, int] = {}
    for m in mine:
        counts[m.campaign_id] = counts.get(m.campaign_id, 0) + 1
    campaign_list = [{"id": cid, "name": campaigns[cid].name, "activeLeads": n}
                     for cid, n in sorted(counts.items()) if cid in campaigns]
    if campaign_id:
        mine = [m for m in mine if m.campaign_id == campaign_id]
    leads = {lead.id: lead for lead in db.scalars(select(Lead).where(
        Lead.sandbox_id == ctx.sandbox, Lead.id.in_([m.lead_id for m in mine] or [-1]))).all()}
    me = emps.get(emp.id) if emp else None
    org = me["org"] if me else None
    allocated = f"{me['name']}-{me['code']}" if me and me["name"] else (me["code"] if me else "")
    rows = []
    for m in sorted(mine, key=lambda x: (aware(x.follow_up_at) is None, aware(x.follow_up_at) or aware(x.assigned_at),
                                         x.campaign_id, x.lead_id)):
        lead = leads.get(m.lead_id)
        if lead is None:
            continue
        creator = by_code.get(lead.created_by)
        generated_by = f"{creator['name']}-{lead.created_by}" if creator and creator["name"] else lead.created_by
        rows.append({
            "id": f"{m.campaign_id}-{m.lead_id}",
            "campaignId": m.campaign_id,
            "leadId": m.lead_id,
            "generatedDate": _fmt(lead.created_at, "%d-%m-%Y  %H:%M:%S"),
            "contactNumber": lead.phone,
            "customerName": lead.name,
            "campaignName": campaigns[m.campaign_id].name if m.campaign_id in campaigns else "",
            "product": lead.product or "",
            "branch": (org.branch_code if org else "") or "",
            "zone": (org.zone if org else "") or "",
            "subzone": (org.subzone if org else "") or "",
            "route": (org.route if org else "") or "",
            "leadsGeneratedBy": generated_by or "",
            "address": lead.address or "",
            "emailId": lead.email or "",
            "initiator": generated_by or "",
            # ASSUMPTION A-125: "Wings" is shown as the assigned employee's sub-department.
            "wings": (emp.sub_department if emp else "") or "",
            "allocatedPerson": allocated,
            "assignedDate": _fmt(m.assigned_at, "%d-%m-%Y"),
            "status": m.substatus or "",
            "leadStatus": m.status,
            "followUpDate": _fmt(m.follow_up_at, "%d-%m-%Y %H:%M"),
            "remarks": m.last_remarks or "",
            "lastOutcome": m.last_outcome or "",
        })
    return {"campaigns": campaign_list, "leads": rows, "employeeName": me["name"] if me else ctx.display_name,
            "employeeCode": ctx.employee_id}


# ----------------------------------------------------------------------------- simulated calls
def call_response(r: CallRecord) -> dict:
    """CallRecordResponse."""
    return {
        "id": r.id, "callUuid": r.call_uuid, "agentPhone": r.agent_phone, "agentEmployeeId": r.agent_employee_id,
        "leadPhone": r.lead_phone, "leadId": r.lead_id, "campaignId": r.campaign_id,
        "callDirection": r.call_direction, "callStatus": r.call_status, "startTime": aware(r.start_time),
        "endTime": aware(r.end_time), "durationSeconds": r.duration_seconds,
        "recordingFilePath": r.recording_file_path, "recordingFileName": r.recording_file_name,
        "fileSizeBytes": r.file_size_bytes, "contentType": r.content_type, "notes": r.notes, "playUrl": None,
        "createdAt": aware(r.created_at), "recordingStatus": r.recording_status,
        "recordingFailureReason": r.recording_failure_reason, "simulated": bool(r.simulated),
    }


def start_call(db: Session, ctx: LoginContext, body: dict) -> dict:
    campaign_id = int((body or {}).get("campaignId") or 0)
    lead_id = int((body or {}).get("leadId") or 0)
    _working_mapping(db, ctx, campaign_id, lead_id)
    lead = camp.find_lead(db, ctx.sandbox, lead_id)
    emp = _my_employee(db, ctx)
    agent_phone = None
    if emp is not None:
        agent_phone = db.scalar(select(MemberReference.phone_number).where(
            MemberReference.sandbox_id == ctx.sandbox, MemberReference.member_id == emp.member_id))
    now = now_utc()
    record = CallRecord(
        sandbox_id=ctx.sandbox, id=next_id(db, CallRecord, ctx.sandbox), call_uuid=f"SIM-{uuid.uuid4().hex[:20]}",
        agent_phone=agent_phone, agent_employee_id=ctx.employee_id, agent_employee_db_id=emp.id if emp else None,
        lead_phone=lead.phone, lead_id=lead.id, campaign_id=campaign_id, call_direction="OUTBOUND",
        call_status=None, start_time=now, recording_status="NOT_EXPECTED", simulated=True,
        practice_call_id=(body or {}).get("practiceCallId"), raw_payload={"simulated": True},
        created_by=ctx.current_user(), created_at=now)
    db.add(record)
    db.commit()
    return call_response(record)


def end_call(db: Session, ctx: LoginContext, record_id: int, body: dict) -> dict:
    record = db.get(CallRecord, (ctx.sandbox, record_id))
    if record is None:
        raise BusinessException(ErrorCodes.RESOURCE_NOT_FOUND, f"Call record not found: {record_id}")
    status = str((body or {}).get("callStatus") or "COMPLETED").strip().upper()
    if status not in CALL_STATUSES:
        raise BadRequest(f"Unknown call status '{status}'. Allowed: [{', '.join(CALL_STATUSES)}]")
    now = now_utc()
    if record.end_time is None:
        record.end_time = now
        record.call_status = status
        if status == "COMPLETED" and record.answered_at is None:
            record.answered_at = aware(record.start_time)
        record.duration_seconds = max(0, int((now - aware(record.start_time)).total_seconds()))
        record.updated_at = now
        record.updated_by = ctx.current_user()
        if record.lead_id is not None and record.campaign_id is not None:
            _add_activity(db, ctx, record.campaign_id, record.lead_id, type_="CALL",
                          text=f"Simulated call - {status.title()}", call_record_id=record.id,
                          duration=str(record.duration_seconds), simulated=True)
    db.commit()
    return call_response(record)


# ----------------------------------------------------------------------------- dispositions and activity
def _add_activity(db: Session, ctx: LoginContext, campaign_id: int, lead_id: int, type_: str, **fields) -> LeadActivity:
    emp = _my_employee(db, ctx)
    name = None
    if emp is not None:
        name = db.scalar(select(MemberReference.name).where(MemberReference.sandbox_id == ctx.sandbox,
                                                            MemberReference.member_id == emp.member_id))
    row = LeadActivity(sandbox_id=ctx.sandbox, id=next_id(db, LeadActivity, ctx.sandbox), campaign_id=campaign_id,
                       lead_id=lead_id, type=type_, created_by=ctx.current_user(),
                       created_by_name=name or ctx.display_name, created_at=now_utc(), **fields)
    db.add(row)
    db.flush()
    return row


def _parse_local_datetime(value) -> datetime | None:
    if value in (None, ""):
        return None
    text = str(value).strip()
    try:
        parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError as exc:
        raise BadRequest("followUpDate must be a date and time like 2025-02-05T14:30") from exc
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=zone())
    return parsed.astimezone(timezone.utc)  # stored as UTC (SQLite keeps no offset)


def save_disposition(db: Session, ctx: LoginContext, body: dict) -> dict:
    body = body or {}
    errors = []
    for key in ("campaignId", "leadId", "outcome"):
        if body.get(key) in (None, ""):
            errors.append(f"{key} is required")
    if errors:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, ", ".join(errors))
    outcome = str(body["outcome"]).strip().upper()
    if outcome not in OUTCOMES:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR,
                                f"Unknown call outcome '{body['outcome']}'. Allowed: {list(OUTCOMES)}")
    campaign_id, lead_id = int(body["campaignId"]), int(body["leadId"])
    mapping = _working_mapping(db, ctx, campaign_id, lead_id)
    if outcome == "CONNECTED_INTERESTED":
        level = str(body.get("interestLevel") or "").strip().upper()
        if level not in INTEREST_LEVELS:
            raise BusinessException(ErrorCodes.VALIDATION_ERROR,
                                    "Pick HOT or WARM for a Connected - Interested lead")
        substatus = level
    else:
        substatus = OUTCOME_SUBSTATUS[outcome]
    follow_up = _parse_local_datetime(body.get("followUpDate")) if outcome == "FOLLOW_UP" else None
    if outcome == "FOLLOW_UP" and follow_up is None:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, "Follow-up date and time is required")
    notes = (body.get("notes") or "").strip() or None
    old_substatus = mapping.substatus
    if substatus is not None:
        mapping.substatus = substatus
    if outcome == "FOLLOW_UP":
        mapping.follow_up_at = follow_up
    mapping.last_outcome = outcome
    if notes:
        mapping.last_remarks = notes
    mapping.updated_at = now_utc()
    mapping.updated_by = ctx.current_user()
    call_record_id = body.get("callRecordId")
    activity = _add_activity(
        db, ctx, campaign_id, lead_id, type_="DISPOSITION", outcome=outcome,
        substatus=mapping.substatus, follow_up_at=follow_up,
        product_interest=(body.get("productInterest") or None), text=notes,
        call_record_id=int(call_record_id) if call_record_id else None,
        duration=(str(body.get("duration")) if body.get("duration") else None), simulated=False)
    if call_record_id:
        record = db.get(CallRecord, (ctx.sandbox, int(call_record_id)))
        if record is not None and not record.notes and notes:
            record.notes = notes
    db.commit()
    return {"activityId": activity.id, "campaignId": campaign_id, "leadId": lead_id, "outcome": outcome,
            "outcomeLabel": OUTCOMES[outcome], "status": mapping.status, "oldSubstatus": old_substatus,
            "substatus": mapping.substatus, "followUpAt": aware(mapping.follow_up_at)}


def add_message(db: Session, ctx: LoginContext, campaign_id: int, lead_id: int, body: dict) -> dict:
    body = body or {}
    kind = str(body.get("type") or "").strip().upper()
    if kind not in MESSAGE_TYPES:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, f"type must be one of {list(MESSAGE_TYPES)}")
    text = (body.get("text") or "").strip()
    if not text:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, "text is required")
    _working_mapping(db, ctx, campaign_id, lead_id)
    row = _add_activity(db, ctx, campaign_id, lead_id, type_=kind, text=text,
                        subject=(body.get("subject") or None), simulated=kind in SIMULATED_TYPES)
    db.commit()
    return activity_json(row)


def add_attachment(db: Session, ctx: LoginContext, campaign_id: int, lead_id: int, file_name: str,
                   data: bytes, content_type: str | None) -> dict:
    from ..routers.files import ALLOWED_TYPES, MAX_FILE_SIZE_BYTES, save_bytes

    _working_mapping(db, ctx, campaign_id, lead_id)
    if not data:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, "Uploaded file must not be empty.")
    if len(data) > MAX_FILE_SIZE_BYTES:
        raise BusinessException(ErrorCodes.FILE_TOO_LARGE,
                                f"File size exceeds the 10 MB limit. Received: {len(data) // (1024 * 1024)} MB.")
    if content_type not in ALLOWED_TYPES:
        raise BusinessException(ErrorCodes.FILE_TYPE_NOT_ALLOWED,
                                f"File type '{content_type}' is not permitted. Allowed types: JPEG, PNG, GIF, WEBP, "
                                "PDF, DOC, DOCX.")
    stored = save_bytes(db, ctx, f"lead-attachments/{campaign_id}-{lead_id}", file_name, data, content_type)
    row = _add_activity(db, ctx, campaign_id, lead_id, type_="ATTACHMENT", file_path=stored["fileUrl"],
                        file_name=stored["fileName"], text=None, simulated=False)
    db.commit()
    return activity_json(row)


def activity_json(a: LeadActivity) -> dict:
    return {
        "id": a.id, "type": a.type, "campaignId": a.campaign_id, "leadId": a.lead_id, "outcome": a.outcome,
        "outcomeLabel": OUTCOMES.get(a.outcome or ""), "substatus": a.substatus,
        "followUpAt": aware(a.follow_up_at), "productInterest": a.product_interest, "text": a.text,
        "subject": a.subject, "fileUrl": a.file_path, "fileName": a.file_name, "callRecordId": a.call_record_id,
        "duration": a.duration, "simulated": bool(a.simulated), "createdBy": a.created_by,
        "createdByName": a.created_by_name, "createdAt": aware(a.created_at),
    }


def history_json(db: Session, sandbox: str, rows: list[LeadAssignmentHistory]) -> list[dict]:
    emps = camp.employee_names(db, sandbox)
    by_code = {v["code"]: v for v in emps.values() if v["code"]}

    def emp_label(emp_id):
        if emp_id is None:
            return None
        e = emps.get(emp_id)
        return f"{e['name']} ({e['code']})" if e else str(emp_id)

    def by_label(user):
        e = by_code.get(user)
        return f"{e['name']} ({user})" if e and e["name"] else user

    return [{
        "id": h.id, "leadId": h.lead_id, "campaignId": h.campaign_id, "fromEmployeeId": h.from_employee_id,
        "fromEmployee": emp_label(h.from_employee_id), "toEmployeeId": h.to_employee_id,
        "toEmployee": emp_label(h.to_employee_id), "assignedBy": h.assigned_by_user_id,
        "assignedByName": by_label(h.assigned_by_user_id), "assignedAt": aware(h.assigned_at),
        "unassignedAt": aware(h.unassigned_at), "reason": h.reason, "oldStatus": h.old_status,
        "newStatus": h.new_status,
    } for h in rows]


def lead_history(db: Session, ctx: LoginContext, campaign_id: int, lead_id: int) -> list[dict]:
    camp.validate_campaign_exists(db, ctx.sandbox, campaign_id)
    camp.find_mapping(db, ctx.sandbox, campaign_id, lead_id)
    rows = db.scalars(select(LeadAssignmentHistory).where(
        LeadAssignmentHistory.sandbox_id == ctx.sandbox, LeadAssignmentHistory.lead_id == lead_id,
        (LeadAssignmentHistory.campaign_id == campaign_id) | LeadAssignmentHistory.campaign_id.is_(None))
        .order_by(LeadAssignmentHistory.assigned_at.desc(), LeadAssignmentHistory.id.desc())).all()
    return history_json(db, ctx.sandbox, list(rows))


def lead_activity(db: Session, ctx: LoginContext, campaign_id: int, lead_id: int) -> dict:
    camp.validate_campaign_exists(db, ctx.sandbox, campaign_id)
    mapping = camp.find_mapping(db, ctx.sandbox, campaign_id, lead_id)
    rows = db.scalars(select(LeadActivity).where(
        LeadActivity.sandbox_id == ctx.sandbox, LeadActivity.campaign_id == campaign_id,
        LeadActivity.lead_id == lead_id).order_by(LeadActivity.created_at.desc(), LeadActivity.id.desc())).all()
    return {"leadId": lead_id, "campaignId": campaign_id, "status": mapping.status, "substatus": mapping.substatus,
            "activities": [activity_json(a) for a in rows],
            "history": lead_history(db, ctx, campaign_id, lead_id)}


# ----------------------------------------------------------------------------- dialer webhook (call records)
def _value(params: dict, key: str) -> str | None:
    val = params.get(key)
    if val is None:
        return None
    val = str(val)
    return None if not val.strip() else val.strip()


def _instant(field: str, value: str | None) -> datetime | None:
    if value is None:
        return None
    try:
        return aware(datetime.fromisoformat(value.replace("Z", "+00:00")))
    except ValueError:
        try:
            return datetime.fromtimestamp(int(value) / 1000, tz=timezone.utc)
        except ValueError as exc:
            raise BusinessException(ErrorCodes.VALIDATION_ERROR,
                                    f"{field} must be an ISO-8601 instant or epoch milliseconds") from exc


def _enum(field: str, value: str | None, allowed: list[str], label: str) -> str | None:
    if value is None:
        return None
    text = value.strip().upper()
    if text not in allowed:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR,
                                f"{field}: Unknown {label} '{value.strip()}'. Allowed: [{', '.join(allowed)}]")
    return text


def _max(field: str, value: str | None, limit: int) -> str | None:
    if value is not None and len(value) > limit:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, f"{field} must be at most {limit} characters")
    return value


def upsert_call_record(db: Session, ctx: LoginContext, params: dict) -> dict:
    """CallRecordService.processWebhook without the recording upload: insert, or fill only the empty fields."""
    unknown = sorted(k for k in params if k not in CALL_FIELDS)
    if unknown:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR,
                                f"Unknown field(s) [{', '.join(unknown)}]. Allowed: [{', '.join(CALL_FIELDS)}]")
    call_id = _value(params, "callId")
    if call_id is None:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, "callId is required")
    if not CALL_ID_RE.match(call_id):
        raise BusinessException(ErrorCodes.VALIDATION_ERROR,
                                "callId must be 1-64 characters of letters, digits, '.', '_' or '-'")
    sandbox = ctx.sandbox
    notes = _max("notes", _value(params, "notes"), 2000)
    device_id = _max("deviceId", _value(params, "deviceId"), 64)
    external = _max("externalCallId", _value(params, "externalCallId"), 128)
    failure = _max("failureReason", _value(params, "failureReason"), 100)
    app_version = _max("appVersion", _value(params, "appVersion"), 20)
    rec_expected_raw = _value(params, "recordingExpected")
    if rec_expected_raw not in (None, "true", "false"):
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, "recordingExpected must be 'true' or 'false'")
    direction = _enum("callDirection", _value(params, "callDirection"), CALL_DIRECTIONS, "call direction")
    status = _enum("callStatus", _value(params, "callStatus"), CALL_STATUSES, "call status")
    duration_raw = _value(params, "durationSeconds")
    duration = None
    if duration_raw is not None:
        if not re.fullmatch(r"[+-]?\d+", duration_raw) or int(duration_raw) < 0:
            raise BusinessException(ErrorCodes.VALIDATION_ERROR,
                                    "durationSeconds must be a whole number of seconds (0 or more)")
        duration = int(duration_raw)
    start = _instant("startTime", _value(params, "startTime"))
    end = _instant("endTime", _value(params, "endTime"))
    answered = _instant("answeredAt", _value(params, "answeredAt"))
    campaign_raw = _value(params, "campaignId")
    campaign_id = None
    if campaign_raw is not None:
        if not re.fullmatch(r"[+-]?\d+", campaign_raw):
            raise BusinessException(ErrorCodes.VALIDATION_ERROR, "campaignId must be a number")
        campaign_id = int(campaign_raw)
    if duration is None and start and end and end >= start:
        duration = int((end - start).total_seconds())
    if end is None and start is not None and duration is not None:
        end = start + timedelta(seconds=duration)
    lead_phone = camp.normalize(_value(params, "leadPhone")) or None
    agent_phone = camp.normalize(_value(params, "agentPhone")) or None
    lead_id = None
    if lead_phone:
        lead_id = db.scalar(select(Lead.id).where(Lead.sandbox_id == sandbox, Lead.phone == lead_phone))
    agent_code = agent_db = None
    if agent_phone:
        member_id = db.scalar(select(MemberReference.member_id).where(
            MemberReference.sandbox_id == sandbox, MemberReference.phone_number == agent_phone).limit(1))
        if member_id:
            emp = db.scalar(select(Employee).where(Employee.sandbox_id == sandbox, Employee.member_id == member_id))
            if emp is not None:
                agent_code, agent_db = emp.employee_id, emp.id
    if campaign_id is None and lead_id is not None:
        mappings = list(db.scalars(select(CampaignLead).where(CampaignLead.sandbox_id == sandbox,
                                                              CampaignLead.lead_id == lead_id)).all())
        if len(mappings) == 1:
            campaign_id = mappings[0].campaign_id
        elif agent_db is not None:
            campaign_id = next((m.campaign_id for m in mappings if m.assigned_employee_id == agent_db), None)
    incoming = {
        "agent_phone": agent_phone, "agent_employee_id": agent_code, "lead_phone": lead_phone, "lead_id": lead_id,
        "campaign_id": campaign_id, "call_direction": direction, "call_status": status, "start_time": start,
        "end_time": end, "duration_seconds": duration, "notes": notes, "raw_payload": dict(params),
        "agent_employee_db_id": agent_db, "device_id": device_id, "external_call_id": external,
        "answered_at": answered, "failure_reason": failure, "app_version": app_version,
    }
    recording_status = "PENDING" if rec_expected_raw == "true" else "NOT_EXPECTED"
    existing = db.scalar(select(CallRecord).where(CallRecord.sandbox_id == sandbox, CallRecord.call_uuid == call_id))
    now = now_utc()
    if existing is None:
        record = CallRecord(sandbox_id=sandbox, id=next_id(db, CallRecord, sandbox), call_uuid=call_id,
                            recording_status=recording_status, simulated=True, created_at=now,
                            created_by=WEBHOOK_USER, **incoming)
        db.add(record)
        db.commit()
        return call_response(record)
    changed = False
    for key, value in incoming.items():
        if getattr(existing, key) is None and value is not None:
            setattr(existing, key, value)
            changed = True
    if existing.recording_status == "NOT_EXPECTED" and recording_status == "PENDING":
        existing.recording_status = "PENDING"
        changed = True
    if changed:
        existing.updated_at = now
        existing.updated_by = WEBHOOK_USER
        db.commit()
    return call_response(existing)

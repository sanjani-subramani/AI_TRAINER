"""Campaigns, leads, lead status moves and assignment: CampaignService, LeadImportService,
LeadFileParserAdapter and LeadAssignmentService of the real backend, in Python.

Every query is limited to one sandbox (the trainee's own practice data).
"""
from __future__ import annotations

import csv
import io
import re
from datetime import date, datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..core.context import LoginContext
from ..core.errors import BadRequest, BusinessException, ErrorCodes
from ..core.ids import next_id
from ..core.search import filter_rows, page_rows
from ..core.serialize import aware, ddmmyyyy, now_utc
from ..models import (
    Campaign,
    CampaignLead,
    Employee,
    EmployeeExecution,
    Lead,
    LeadAssignmentHistory,
    LeadImportLog,
    MemberReference,
    OrgHierarchy,
)
from .validation import ValidationFailed, is_valid_email

LEAD_STATUSES = ["UNALLOCATED", "ACTIVE", "CONVERTED", "VOID", "INACTIVE"]  # enum order of LeadStatus
SUBSTATUSES = ["HOT", "WARM", "COLD", "RNR", "NOT_INTERESTED", "NOT_NOW"]
PRIORITIES = ["HIGH", "MEDIUM", "LOW"]

# ApplicationConstants.AssignmentReason
STATUS_CHANGE_TEMPLATE = "Status changed from %s to %s"
REASSIGNMENT_TEMPLATE = "Reassigned from Employee %s to Employee %s"
INITIAL_ASSIGNMENT = "Initial Assignment"
UNKNOWN_STATUS = "UNKNOWN"
BATCH_SIZE = 5000

LEAD_LIST_TEXT_FIELDS = ["customerName", "phoneNumber", "email", "address", "product", "leadsGeneratedBy",
                         "leadsGeneratedByName", "leadStatus", "substatus", "campaignName", "campaignStatus",
                         "branch", "assignedEmployeeName"]


# ----------------------------------------------------------------------------- helpers
def normalize(raw) -> str:
    """PhoneNumbers.normalize: digits only, keep the last 10. Empty string when nothing is left."""
    if raw is None:
        return ""
    digits = re.sub(r"\D", "", str(raw))
    return digits[-10:] if len(digits) > 10 else digits


def phone_is_valid(raw) -> bool:
    return len(normalize(raw)) == 10


def _trim(value):
    return value.strip() if isinstance(value, str) else value


def _status(value, field: str = "status") -> str | None:
    if value is None:
        return None
    text = str(value).strip().upper()
    if text not in LEAD_STATUSES:
        raise BadRequest(f"Invalid value '{value}' for {field}. Allowed values: {', '.join(LEAD_STATUSES)}")
    return text


def find_campaign(db: Session, sandbox: str, campaign_id: int) -> Campaign:
    campaign = db.get(Campaign, (sandbox, campaign_id))
    if campaign is None:
        raise BusinessException(ErrorCodes.CAMPAIGN_NOT_FOUND, f"Campaign not found: {campaign_id}")
    return campaign


def validate_campaign_exists(db: Session, sandbox: str, campaign_id: int) -> None:
    find_campaign(db, sandbox, campaign_id)


def find_mapping(db: Session, sandbox: str, campaign_id: int, lead_id: int) -> CampaignLead:
    mapping = db.get(CampaignLead, (sandbox, campaign_id, lead_id))
    if mapping is None:
        raise BusinessException(ErrorCodes.LEAD_NOT_IN_CAMPAIGN, f"Lead not found in campaign: {lead_id}")
    return mapping


def find_lead(db: Session, sandbox: str, lead_id: int) -> Lead:
    lead = db.get(Lead, (sandbox, lead_id))
    if lead is None:
        raise BusinessException(ErrorCodes.LEAD_NOT_IN_CAMPAIGN, f"Lead not found: {lead_id}")
    return lead


def campaign_response(c: Campaign) -> dict:
    return {
        "id": c.id, "name": c.name, "category": c.category, "priority": c.priority,
        "campaignDate": ddmmyyyy(c.campaign_date), "logoUrl": c.logo_url,
        "createdBy": c.created_by, "updatedBy": c.updated_by,
        "createdAt": aware(c.created_at), "updatedAt": aware(c.updated_at),
    }


def lead_response(lead: Lead, mapping: CampaignLead) -> dict:
    """LeadResponseMapper.toResponse."""
    return {
        "id": lead.id, "campaignId": mapping.campaign_id, "name": lead.name, "phone": lead.phone,
        "email": lead.email, "address": lead.address, "product": lead.product, "status": mapping.status,
        "assignedEmployeeId": mapping.assigned_employee_id, "assignedAt": aware(mapping.assigned_at),
        "createdBy": lead.created_by, "updatedBy": lead.updated_by,
        "createdAt": aware(lead.created_at), "updatedAt": aware(lead.updated_at),
    }


# ----------------------------------------------------------------------------- campaigns
def _parse_campaign_date(value) -> date | None:
    if value is None or (isinstance(value, str) and not value.strip()):
        return None
    text = str(value).strip()
    try:
        return datetime.strptime(text, "%d-%m-%Y").date()
    except ValueError as exc:
        raise BadRequest(f"Cannot parse campaignDate '{text}': expected format dd-MM-yyyy") from exc


def parse_campaign_request(body: dict) -> dict:
    """CreateCampaignRequest / UpdateCampaignRequest with their bean-validation messages, trimmed."""
    body = body or {}
    name = _trim(body.get("name"))
    category = _trim(body.get("category"))
    priority = body.get("priority")
    logo = _trim(body.get("logoUrl"))
    errors: list[str] = []
    if not name:
        errors.append("name is required")
    elif len(name) > 150:
        errors.append("name must not exceed 150 characters")
    if not category:
        errors.append("category is required")
    elif len(category) > 100:
        errors.append("category must not exceed 100 characters")
    if priority is None or (isinstance(priority, str) and not priority.strip()):
        errors.append("priority is required")
    if body.get("campaignDate") in (None, ""):
        errors.append("campaignDate is required")
    if logo and len(logo) > 500:
        errors.append("logoUrl must not exceed 500 characters")
    if errors:
        raise ValidationFailed(errors)
    priority_text = str(priority).strip().upper()
    if priority_text not in PRIORITIES:
        raise BadRequest(f"Invalid value '{priority}' for priority. Allowed values: HIGH, MEDIUM, LOW")
    return {"name": name, "category": category, "priority": priority_text,
            "campaign_date": _parse_campaign_date(body.get("campaignDate")), "logo_url": logo or None}


def create_campaign(db: Session, ctx: LoginContext, body: dict) -> dict:
    req = parse_campaign_request(body)
    exists = db.scalar(select(func.count()).select_from(Campaign).where(
        Campaign.sandbox_id == ctx.sandbox, func.lower(Campaign.name) == req["name"].lower()))
    if exists:
        raise BusinessException(ErrorCodes.CAMPAIGN_ALREADY_EXISTS, "A campaign with this name already exists")
    now = now_utc()
    campaign = Campaign(sandbox_id=ctx.sandbox, id=next_id(db, Campaign, ctx.sandbox), name=req["name"],
                        category=req["category"], priority=req["priority"], campaign_date=req["campaign_date"],
                        logo_url=req["logo_url"], created_by=ctx.current_user(), updated_by=None,
                        created_at=now, updated_at=now)
    db.add(campaign)
    db.flush()
    return campaign_response(campaign)


def update_campaign(db: Session, ctx: LoginContext, campaign_id: int, body: dict) -> dict:
    campaign = find_campaign(db, ctx.sandbox, campaign_id)
    req = parse_campaign_request(body)
    # The real update does not re-check the name for duplicates; neither does the clone.
    campaign.name = req["name"]
    campaign.category = req["category"]
    campaign.priority = req["priority"]
    campaign.campaign_date = req["campaign_date"]
    campaign.logo_url = req["logo_url"]
    campaign.updated_by = ctx.current_user()
    campaign.updated_at = now_utc()
    db.flush()
    return campaign_response(campaign)


def list_campaigns_basic(db: Session, sandbox: str) -> list[dict]:
    """getAllCampaigns: only id and name are filled (findAllBasic), the rest is null."""
    rows = db.execute(select(Campaign.id, Campaign.name).where(Campaign.sandbox_id == sandbox)
                      .order_by(Campaign.id)).all()
    return [{"id": r.id, "name": r.name, "category": None, "priority": None, "campaignDate": None,
             "logoUrl": None, "createdBy": None, "updatedBy": None, "createdAt": None, "updatedAt": None}
            for r in rows]


# ----------------------------------------------------------------------------- adding / importing leads
def _record(item: dict, outcome: str, detail: str, row: int | None = None) -> dict:
    return {"row": row, "name": item.get("name"), "phone": item.get("phone"), "email": item.get("email"),
            "outcome": outcome, "detail": detail}


def _summarize(campaign_id: int, records: list[dict]) -> dict:
    counts = {"IMPORTED": 0, "DUPLICATE": 0, "SKIPPED": 0}
    for r in records:
        counts[r["outcome"]] = counts.get(r["outcome"], 0) + 1
    return {"campaignId": campaign_id, "totalRecords": len(records), "imported": counts["IMPORTED"],
            "duplicates": counts["DUPLICATE"], "skipped": counts["SKIPPED"], "records": records}


def _validate_add_request(body: dict) -> list[dict]:
    leads = (body or {}).get("leads")
    if leads is None:
        raise ValidationFailed(["leads is required"])
    if not isinstance(leads, list) or not leads:
        raise ValidationFailed(["leads must not be empty"])
    errors: list[str] = []
    items = []
    for raw in leads:
        raw = raw or {}
        item = {k: _trim(raw.get(k)) for k in ("name", "phone", "email", "address", "product")}
        for key, limit in (("name", 200), ("phone", 20), ("email", 255)):
            if not item[key]:
                errors.append(f"{key} is required")
            elif len(item[key]) > limit:
                errors.append(f"{key} must not exceed {limit} characters")
        if item["address"] and len(item["address"]) > 500:
            errors.append("address must not exceed 500 characters")
        if item["product"] and len(item["product"]) > 150:
            errors.append("product must not exceed 150 characters")
        items.append(item)
    if errors:
        raise ValidationFailed(errors)
    return items


def _validation_error(item: dict) -> str | None:
    if not item.get("name") or not str(item["name"]).strip():
        return "name is required"
    if not phone_is_valid(item.get("phone")):
        return "invalid phone"
    if not is_valid_email(item.get("email")):
        return "invalid email"
    return None


def add_leads(db: Session, ctx: LoginContext, campaign_id: int, items: list[dict]) -> dict:
    """CampaignService.addLeadsToCampaign: an existing phone number is reused; a phone already in this campaign
    is a duplicate; invalid rows are skipped."""
    sandbox = ctx.sandbox
    validate_campaign_exists(db, sandbox, campaign_id)
    now = now_utc()
    creator = ctx.current_user()
    phones = {normalize(i.get("phone")) for i in items} - {""}
    lead_by_phone: dict[str, Lead] = {}
    if phones:
        for lead in db.scalars(select(Lead).where(Lead.sandbox_id == sandbox, Lead.phone.in_(phones))).all():
            lead_by_phone[lead.phone] = lead
    mapped_ids = set()
    if lead_by_phone:
        mapped_ids = set(db.scalars(select(CampaignLead.lead_id).where(
            CampaignLead.sandbox_id == sandbox, CampaignLead.campaign_id == campaign_id,
            CampaignLead.lead_id.in_([lead.id for lead in lead_by_phone.values()]))).all())
    mapped_phones = {lead.phone for lead in lead_by_phone.values() if lead.id in mapped_ids}

    records: list[dict] = []
    new_leads: list[Lead] = []
    new_phones: set[str] = set()
    phones_to_map: list[str] = []
    next_lead = next_id(db, Lead, sandbox)
    for item in items:
        reason = _validation_error(item)
        if reason:
            records.append(_record(item, "SKIPPED", reason))
            continue
        phone = normalize(item["phone"])
        if phone in mapped_phones:
            records.append(_record(item, "DUPLICATE", "duplicate in campaign"))
            continue
        mapped_phones.add(phone)
        phones_to_map.append(phone)
        if phone in lead_by_phone:
            records.append(_record(item, "IMPORTED", "reused existing lead"))
        elif phone not in new_phones:
            new_phones.add(phone)
            lead = Lead(sandbox_id=sandbox, id=next_lead, name=item["name"], phone=phone, email=item.get("email"),
                        address=item.get("address"), product=item.get("product"), created_by=creator,
                        updated_by=None, created_at=now, updated_at=now)
            next_lead += 1
            new_leads.append(lead)
            records.append(_record(item, "IMPORTED", "new lead"))
    for lead in new_leads:
        db.add(lead)
        lead_by_phone[lead.phone] = lead
    for phone in phones_to_map:
        lead = lead_by_phone[phone]
        db.add(CampaignLead(sandbox_id=sandbox, campaign_id=campaign_id, lead_id=lead.id, status="UNALLOCATED",
                            substatus=None, assigned_employee_id=None, assigned_at=None, created_by=creator,
                            updated_by=None, created_at=now, updated_at=now))
    db.flush()
    return _summarize(campaign_id, records)


def add_leads_request(db: Session, ctx: LoginContext, campaign_id: int, body: dict) -> dict:
    return add_leads(db, ctx, campaign_id, _validate_add_request(body))


# --- LeadFileParserAdapter -------------------------------------------------------------
def _split_csv_line(line: str) -> list[str]:
    return next(csv.reader([line], skipinitialspace=False)) if line else [""]


def _to_row(fields: list[str]) -> dict:
    def at(i):
        return fields[i].strip() if len(fields) > i and fields[i] is not None else ""
    return {"name": at(0), "phone": at(1), "email": at(2)}


def _parse_lines(lines: list[str]) -> list[dict]:
    rows = []
    header_skipped = False
    pattern = re.compile(r"^(.*?)(?:\s+([+0-9\-()]{7,20}))?\s+(\S+@\S+)$")
    for line in lines:
        if line is None or not line.strip():
            continue
        if not header_skipped:
            header_skipped = True
            continue
        fields = _split_csv_line(line) if "," in line else re.split(r"\s{2,}", line.strip())
        if len(fields) == 1:
            m = pattern.match(fields[0])
            if m:
                fields = [m.group(1).strip(), (m.group(2) or "").strip(), m.group(3).strip()]
        rows.append(_to_row(fields))
    return rows


def _cell_text(value) -> str:
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    if isinstance(value, datetime):
        return value.strftime("%m/%d/%y")
    return str(value).strip()


def parse_lead_file(content: bytes, file_name: str | None) -> list[dict]:
    if file_name is None:
        raise BadRequest("Uploaded file must have a name with a supported extension.")
    dot = file_name.rfind(".")
    if dot < 0 or dot == len(file_name) - 1:
        raise BadRequest(f"Cannot determine file type from name: '{file_name}'.")
    ext = file_name[dot + 1:].lower()
    try:
        if ext == "csv":
            text = content.decode("utf-8", errors="replace").lstrip("﻿")
            rows = []
            header_skipped = False
            for line in re.split(r"\r?\n", text):
                if not line.strip():
                    continue
                if not header_skipped:
                    header_skipped = True
                    continue
                rows.append(_to_row(_split_csv_line(line)))
            return rows
        if ext in ("xlsx", "xls"):
            from openpyxl import load_workbook  # xls (old binary) files are not readable by openpyxl
            wb = load_workbook(io.BytesIO(content), read_only=True, data_only=True)
            if not wb.worksheets:
                return []
            rows = []
            for index, values in enumerate(wb.worksheets[0].iter_rows(values_only=True)):
                if index == 0:
                    continue
                cells = list(values) + [None, None, None]
                name, phone, email = (_cell_text(cells[0]), _cell_text(cells[1]), _cell_text(cells[2]))
                if not name and not phone and not email:
                    continue
                rows.append({"name": name, "phone": phone, "email": email})
            return rows
        if ext == "docx":
            from docx import Document
            document = Document(io.BytesIO(content))
            if document.tables:
                rows = []
                for row in document.tables[0].rows[1:]:
                    cells = [c.text.strip() for c in row.cells] + ["", "", ""]
                    if not cells[0] and not cells[1] and not cells[2]:
                        continue
                    rows.append({"name": cells[0], "phone": cells[1], "email": cells[2]})
                return rows
            return _parse_lines([p.text for p in document.paragraphs])
        if ext == "pdf":
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(content))
            text = "\n".join(page.extract_text() or "" for page in reader.pages)
            return _parse_lines(re.split(r"\r?\n", text))
    except BadRequest:
        raise
    except Exception as exc:  # noqa: BLE001 - the real adapter turns every parser error into this message
        raise BadRequest(f"Failed to parse lead file '{file_name}': {exc}") from exc
    raise BadRequest(f"Unsupported lead file type: '{ext}'. Supported types: csv, xlsx, xls, docx, pdf.")


def import_leads(db: Session, ctx: LoginContext, campaign_id: int, content: bytes | None,
                 file_name: str | None) -> dict:
    """LeadImportService.importLeads: rows go through addLeadsToCampaign, then get row numbers 1..n."""
    if not content:
        return {"campaignId": campaign_id, "totalRecords": 0, "imported": 0, "duplicates": 0, "skipped": 0,
                "records": []}
    rows = parse_lead_file(content, file_name)
    items = [{"name": r["name"], "phone": r["phone"], "email": r["email"], "address": None, "product": None}
             for r in rows]
    summary = add_leads(db, ctx, campaign_id, items)
    for index, record in enumerate(summary["records"], start=1):
        record["row"] = index
    # TRAINING CLONE: keep the summary so the trainer can check the trainee read it (practice task 1).
    db.add(LeadImportLog(sandbox_id=ctx.sandbox, id=next_id(db, LeadImportLog, ctx.sandbox), campaign_id=campaign_id,
                         file_name=file_name, total_records=summary["totalRecords"], imported=summary["imported"],
                         duplicates=summary["duplicates"], skipped=summary["skipped"], created_by=ctx.user_name,
                         created_at=now_utc()))
    db.flush()
    return summary


# ----------------------------------------------------------------------------- lead update
def update_lead(db: Session, ctx: LoginContext, campaign_id: int, lead_id: int, body: dict) -> dict:
    sandbox = ctx.sandbox
    body = body or {}
    item = {k: _trim(body.get(k)) for k in ("name", "phone", "email", "address", "product")}
    errors = []
    for key, limit in (("name", 200), ("phone", 20), ("email", 255)):
        if not item[key]:
            errors.append(f"{key} is required")
        elif len(item[key]) > limit:
            errors.append(f"{key} must not exceed {limit} characters")
    if errors:
        raise ValidationFailed(errors)
    validate_campaign_exists(db, sandbox, campaign_id)
    mapping = find_mapping(db, sandbox, campaign_id, lead_id)
    lead = find_lead(db, sandbox, lead_id)
    phone = normalize(item["phone"])
    other = db.scalar(select(Lead).where(Lead.sandbox_id == sandbox, Lead.phone == phone, Lead.id != lead_id))
    if other is not None:
        raise BusinessException(ErrorCodes.LEAD_PHONE_ALREADY_EXISTS, "A lead with this phone number already exists")
    lead.name = item["name"]
    lead.phone = phone
    lead.email = item["email"]
    lead.address = item["address"]
    lead.product = item["product"]
    lead.updated_by = ctx.current_user()
    lead.updated_at = now_utc()
    db.flush()
    return lead_response(lead, mapping)


# ----------------------------------------------------------------------------- status moves
def _history_for_status(db: Session, sandbox: str, campaign_id: int, mappings: list[CampaignLead], new_status: str,
                        by: str, now: datetime, ids: list[int]) -> None:
    for m, hid in zip(mappings, ids):
        old = m.status
        db.add(LeadAssignmentHistory(
            sandbox_id=sandbox, id=hid, lead_id=m.lead_id, campaign_id=campaign_id,
            from_employee_id=None, to_employee_id=None, assigned_by_user_id=by, assigned_at=now,
            unassigned_at=now if new_status == "UNALLOCATED" else None,
            reason=STATUS_CHANGE_TEMPLATE % (old or UNKNOWN_STATUS, new_status),
            old_status=old, new_status=new_status))


def _process_chunk(db: Session, sandbox: str, campaign_id: int, mappings: list[CampaignLead], new_status: str,
                   by: str, now: datetime) -> int:
    first = next_id(db, LeadAssignmentHistory, sandbox)
    _history_for_status(db, sandbox, campaign_id, mappings, new_status, by, now,
                        list(range(first, first + len(mappings))))
    clear_assignment = new_status == "UNALLOCATED"
    clear_substatus = new_status in ("UNALLOCATED", "CONVERTED")
    for m in mappings:
        m.status = new_status
        if clear_substatus:
            m.substatus = None
        if clear_assignment:
            m.assigned_employee_id = None
            m.assigned_at = None
        m.updated_at = now
        m.updated_by = by
    db.flush()
    return len(mappings)


def update_lead_status(db: Session, ctx: LoginContext, path_campaign_id: int, body: dict):
    body = body or {}
    errors = []
    if body.get("campaignId") is None:
        errors.append("campaignId is required")
    if body.get("toStatus") in (None, ""):
        errors.append("toStatus is required")
    if errors:
        raise ValidationFailed(errors)
    try:
        campaign_id = int(body["campaignId"])
    except (TypeError, ValueError) as exc:
        raise BadRequest(f"Invalid campaignId: {body['campaignId']}") from exc
    if campaign_id != path_campaign_id:
        raise BadRequest("Campaign ID in path must match Campaign ID in payload")
    to_status = _status(body.get("toStatus"), "toStatus")
    from_status = _status(body.get("fromStatus"), "fromStatus")
    sandbox = ctx.sandbox
    validate_campaign_exists(db, sandbox, campaign_id)
    by = ctx.current_user()
    now = now_utc()
    lead_id = body.get("leadId")
    if lead_id is not None:
        lead_id = int(lead_id)
        mapping = find_mapping(db, sandbox, campaign_id, lead_id)
        _process_chunk(db, sandbox, campaign_id, [mapping], to_status, by, now)
        lead = find_lead(db, sandbox, lead_id)
        return lead_response(lead, mapping)
    if from_status is None:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, "fromStatus is required for bulk updates")
    employee_id = body.get("employeeId")
    total = 0
    last_lead_id = 0
    while True:
        query = select(CampaignLead).where(
            CampaignLead.sandbox_id == sandbox, CampaignLead.campaign_id == campaign_id,
            CampaignLead.status == from_status, CampaignLead.lead_id > last_lead_id)
        if employee_id is not None:
            query = query.where(CampaignLead.assigned_employee_id == int(employee_id))
        batch = list(db.scalars(query.order_by(CampaignLead.lead_id).limit(BATCH_SIZE)).all())
        if not batch:
            break
        total += _process_chunk(db, sandbox, campaign_id, batch, to_status, by, now)
        last_lead_id = batch[-1].lead_id
        if len(batch) < BATCH_SIZE:
            break
    return {"updatedCount": total, "message": "Batch update successful"}


# ----------------------------------------------------------------------------- lead list (CampaignLeadListJpaEntity)
def employee_names(db: Session, sandbox: str) -> dict[int, dict]:
    """employee.id -> {code, name, branch_code} (first execution's org_hierarchy row)."""
    refs = {r.member_id: r.name for r in db.execute(
        select(MemberReference.member_id, MemberReference.name).where(MemberReference.sandbox_id == sandbox)).all()}
    org = {(o.branch_id, o.route): o for o in db.scalars(
        select(OrgHierarchy).where(OrgHierarchy.sandbox_id == sandbox)).all()}
    first_exec: dict[int, EmployeeExecution] = {}
    for ex in db.scalars(select(EmployeeExecution).where(EmployeeExecution.sandbox_id == sandbox)
                         .order_by(EmployeeExecution.id)).all():
        first_exec.setdefault(ex.employee_id, ex)
    out = {}
    for e in db.scalars(select(Employee).where(Employee.sandbox_id == sandbox)).all():
        ex = first_exec.get(e.id)
        oh = org.get((ex.branch_id, ex.hierarchy_route_code)) if ex else None
        out[e.id] = {"code": e.employee_id, "name": refs.get(e.member_id), "branch": oh.branch_code if oh else None,
                     "org": oh, "member_id": e.member_id}
    return out


def lead_list_rows(db: Session, sandbox: str) -> list[dict]:
    emps = employee_names(db, sandbox)
    by_code = {v["code"]: v for v in emps.values() if v["code"]}
    campaigns = {c.id: c for c in db.scalars(select(Campaign).where(Campaign.sandbox_id == sandbox)).all()}
    leads = {lead.id: lead for lead in db.scalars(select(Lead).where(Lead.sandbox_id == sandbox)).all()}
    rows = []
    for cl in db.scalars(select(CampaignLead).where(CampaignLead.sandbox_id == sandbox)).all():
        lead = leads.get(cl.lead_id)
        campaign = campaigns.get(cl.campaign_id)
        if lead is None or campaign is None:
            continue
        assignee = emps.get(cl.assigned_employee_id) if cl.assigned_employee_id is not None else None
        creator = by_code.get(lead.created_by)
        rows.append({
            "id": lead.id,
            "customerName": lead.name,
            "phoneNumber": lead.phone,
            "email": lead.email,
            "address": lead.address,
            "product": lead.product,
            "leadsGeneratedBy": lead.created_by,
            "leadsGeneratedByName": f"{creator['name']}-{lead.created_by}" if creator and creator["name"]
            else lead.created_by,
            "generatedDate": aware(lead.created_at),
            "leadStatus": cl.status,
            "substatus": cl.substatus,
            "campaignId": cl.campaign_id,
            "employeeId": cl.assigned_employee_id,
            "campaignName": campaign.name,
            "campaignStatus": campaign.priority,
            "branch": assignee["branch"] if assignee else None,
            "assignedEmployeeDbId": cl.assigned_employee_id if assignee else None,
            "assignedEmployeeName": assignee["name"] if assignee else None,
        })
    return rows


def filtered_leads(db: Session, sandbox: str, search: dict | None) -> dict:
    rows = lead_list_rows(db, sandbox)
    known = set(rows[0].keys()) if rows else {"id", "campaignId"}
    filtered = filter_rows(rows, search, LEAD_LIST_TEXT_FIELDS, known)
    page, total = page_rows(filtered, search)
    return {"data": page, "totalNoOfData": total, "aggrigates": None}


def lead_search_dto(campaign_id: int, search: dict | None) -> dict:
    """CampaignLeadController.getFilteredLeads: campaignId 0 means 'all campaigns'."""
    search = dict(search or {})
    criteria = [c for c in (search.get("searchCriteriaList") or []) if c]
    if campaign_id:
        criteria = [c for c in criteria if str(c.get("filterKey", "")).lower() != "campaignid"]
        criteria.append({"filterKey": "campaignId", "operation": "EQUAL", "value": str(campaign_id)})
    search["searchCriteriaList"] = criteria
    return search


# ----------------------------------------------------------------------------- assignment
def _resolve_employee_ids(db: Session, sandbox: str, body: dict) -> list[int]:
    from .employees import employee_list_rows, EMPLOYEE_LIST_TEXT_FIELDS

    explicit = [int(x) for x in (body.get("employeeIds") or [])]
    employee_filter = body.get("employeeFilter")
    if employee_filter is not None:
        rows = employee_list_rows(db, sandbox)
        known = set(rows[0].keys()) if rows else {"id"}
        from_db = [r["id"] for r in filter_rows(rows, employee_filter, EMPLOYEE_LIST_TEXT_FIELDS, known)]
        if explicit:
            missing = [i for i in explicit if i not in from_db]
            if missing:
                raise BusinessException(
                    ErrorCodes.VALIDATION_ERROR,
                    "Employee ID mismatch. The following requested IDs are missing from the backend filter "
                    f"results: [{', '.join(str(m) for m in missing)}]")
            return explicit
        return from_db
    return explicit


def _resolve_lead_ids(db: Session, sandbox: str, campaign_id: int, body: dict) -> list[int]:
    explicit = [int(x) for x in (body.get("leadIds") or [])]
    if explicit:
        return explicit
    lead_filter = body.get("leadFilter")
    if lead_filter is not None:
        search = dict(lead_filter)
        criteria = [c for c in (search.get("searchCriteriaList") or []) if c and c.get("filterKey") != "campaignId"]
        criteria.append({"filterKey": "campaignId", "operation": "EQUAL", "value": campaign_id})
        search["searchCriteriaList"] = criteria
        rows = lead_list_rows(db, sandbox)
        known = set(rows[0].keys()) if rows else {"id", "campaignId"}
        return [r["id"] for r in page_rows(filter_rows(rows, search, LEAD_LIST_TEXT_FIELDS, known),
                                           {**search, "pagination": {**(search.get("pagination") or {}),
                                                                     "status": "OFF"}})[0]]
    return []


def assign_leads(db: Session, ctx: LoginContext, campaign_id: int, body: dict) -> list[dict]:
    """LeadAssignmentService.assignLeads: round-robin over the employees, in the order given."""
    body = body or {}
    errors = []
    if not body.get("employeeIds") and body.get("employeeFilter") is None:
        errors.append("employeeIds or employeeFilter is required")
    if not body.get("leadIds") and body.get("leadFilter") is None:
        errors.append("leadIds or leadFilter is required")
    if errors:
        raise ValidationFailed(errors)
    sandbox = ctx.sandbox
    is_reassign = bool(body.get("isReassign"))
    validate_campaign_exists(db, sandbox, campaign_id)
    employee_ids = _resolve_employee_ids(db, sandbox, body)
    if not employee_ids:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, "No employees selected for assignment.")
    lead_ids = _resolve_lead_ids(db, sandbox, campaign_id, body)
    if not lead_ids:
        raise BusinessException(ErrorCodes.VALIDATION_ERROR, "No leads selected for assignment.")
    now = now_utc()
    actor = ctx.current_user()
    responses = []
    index = 0
    for lead_id in lead_ids:
        target = employee_ids[index]
        mapping = find_mapping(db, sandbox, campaign_id, lead_id)
        lead = find_lead(db, sandbox, lead_id)
        current = mapping.assigned_employee_id
        if current is not None and current != target and not is_reassign:
            raise BusinessException(ErrorCodes.LEAD_ALREADY_ASSIGNED,
                                    f"Lead is already assigned to a different employee. Lead id: {lead_id}")
        if current is not None and current == target:
            responses.append(lead_response(lead, mapping))
            index = (index + 1) % len(employee_ids)
            continue
        old_status = mapping.status
        new_status = mapping.status if is_reassign else "ACTIVE"
        if is_reassign:
            reason = REASSIGNMENT_TEMPLATE % (str(current) if current is not None else "Unassigned", target)
        else:
            reason = INITIAL_ASSIGNMENT
        db.add(LeadAssignmentHistory(
            sandbox_id=sandbox, id=next_id(db, LeadAssignmentHistory, sandbox), lead_id=lead_id,
            campaign_id=campaign_id, from_employee_id=current, to_employee_id=target, assigned_by_user_id=actor,
            assigned_at=now, unassigned_at=None, reason=reason, old_status=old_status, new_status=new_status))
        mapping.status = new_status
        mapping.assigned_employee_id = target
        mapping.assigned_at = now
        mapping.updated_by = actor
        mapping.updated_at = now
        db.flush()
        responses.append(lead_response(lead, mapping))
        index = (index + 1) % len(employee_ids)
    return responses


def has_active_leads(db: Session, sandbox: str, employee_db_id: int) -> bool:
    return bool(db.scalar(select(func.count()).select_from(CampaignLead).where(
        CampaignLead.sandbox_id == sandbox, CampaignLead.assigned_employee_id == employee_db_id,
        CampaignLead.status == "ACTIVE")))

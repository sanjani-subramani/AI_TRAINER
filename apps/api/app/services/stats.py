"""LeadStatsService + LeadStatsRepositoryAdapter of the real backend: status counts, the dashboard trend chart
and the dashboard list (8 scenarios).

ASSUMPTION A-124: the real code uses the server's default time zone for day boundaries; the clone uses
settings.app_timezone (Asia/Kolkata), where the trainees are.
"""
from __future__ import annotations

import calendar
import math
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..core.errors import BusinessException, ErrorCodes
from ..core.serialize import aware
from ..models import Campaign, CampaignLead, Employee, MemberReference
from .campaigns import LEAD_STATUSES

CHART_X_INTERVALS = 10
CHART_Y_INTERVALS = 5
DAILY_INTERVAL_MAX_DAYS = 70
WEEKLY_INTERVAL_MAX_DAYS = 304


def zone() -> ZoneInfo:
    return ZoneInfo(settings.app_timezone)


def today() -> date:
    return datetime.now(zone()).date()


def zero_filled(counts: dict[str, int] | None) -> dict[str, int]:
    counts = counts or {}
    return {s: int(counts.get(s, 0)) for s in LEAD_STATUSES}


def _mappings(db: Session, sandbox: str) -> list[CampaignLead]:
    return list(db.scalars(select(CampaignLead).where(CampaignLead.sandbox_id == sandbox)).all())


def campaign_lead_stats(db: Session, sandbox: str, campaign_id: int) -> dict:
    campaign = db.get(Campaign, (sandbox, campaign_id))
    if campaign is None:
        raise BusinessException(ErrorCodes.CAMPAIGN_NOT_FOUND, f"Campaign not found: {campaign_id}")
    counts: dict[str, int] = {}
    for m in _mappings(db, sandbox):
        if m.campaign_id == campaign_id:
            counts[m.status] = counts.get(m.status, 0) + 1
    filled = zero_filled(counts)
    return {"campaignId": campaign.id, "campaignName": campaign.name, "leadsByStatus": filled,
            "totalLeads": sum(filled.values())}


def _count_in_period(mappings: list[CampaignLead], campaign_id: int | None, start: datetime, end: datetime,
                     inclusive_end: bool) -> dict[str, int]:
    counts: dict[str, int] = {}
    for m in mappings:
        if campaign_id is not None and m.campaign_id != campaign_id:
            continue
        created = aware(m.created_at)
        if created is None or created < start:
            continue
        if created > end or (not inclusive_end and created == end):
            continue
        counts[m.status] = counts.get(m.status, 0) + 1
    return counts


# --- java.time arithmetic helpers ------------------------------------------------------
def java_round(value: float) -> int:
    """Math.round: half up."""
    return math.floor(value + 0.5)


def _plus_months(dt: datetime, months: int) -> datetime:
    month_index = dt.month - 1 + months
    year = dt.year + month_index // 12
    month = month_index % 12 + 1
    day = min(dt.day, calendar.monthrange(year, month)[1])
    return dt.replace(year=year, month=month, day=day)


def _plus(dt: datetime, amount: int, unit: str) -> datetime:
    if unit == "MINUTES":
        return dt + timedelta(minutes=amount)
    if unit == "DAYS":
        return dt + timedelta(days=amount)
    if unit == "WEEKS":
        return dt + timedelta(weeks=amount)
    return _plus_months(dt, amount)


def _between(start: datetime, end: datetime, unit: str) -> int:
    if unit == "MINUTES":
        return int((end - start).total_seconds() // 60)
    if unit == "DAYS":
        return (end - start).days
    if unit == "WEEKS":
        return (end - start).days // 7
    months = (end.year - start.year) * 12 + (end.month - start.month)
    if months > 0 and (end.day, end.time()) < (start.day, start.time()):
        months -= 1
    return months


def nice_interval_ceil(raw: int) -> int:
    if raw <= 1:
        return 1
    exponent = math.floor(math.log10(raw))
    fraction = raw / (10 ** exponent)
    for limit in (1.0, 1.2, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0, 4.0, 5.0, 6.0, 7.0, 7.5, 8.0, 9.0):
        if fraction <= limit:
            nice = limit
            break
    else:
        nice = 10.0
    return int(math.ceil(nice * (10 ** exponent)))


def y_axis_values(max_count: int) -> list[int]:
    if max_count == 0:
        return [1, 2, 3, 4, 5]
    interval = nice_interval_ceil(math.ceil(max_count / CHART_Y_INTERVALS))
    if interval * CHART_Y_INTERVALS <= max_count:
        interval = nice_interval_ceil(interval + 1)
    return [interval * i for i in range(1, CHART_Y_INTERVALS + 1)]


def build_trend_chart(mappings: list[CampaignLead], campaign_id: int | None, start_date: date,
                      end_date: date) -> dict:
    tz = zone()
    days_diff = (end_date - start_date).days
    cursor_start = datetime.combine(start_date, time.min, tzinfo=tz)
    if days_diff == 0:
        interval_type, unit = "HOURLY", "MINUTES"
        cursor_end = datetime.combine(start_date, time.max, tzinfo=tz)
    else:
        cursor_end = datetime.combine(end_date, time.min, tzinfo=tz)
        if days_diff <= DAILY_INTERVAL_MAX_DAYS:
            interval_type, unit = "DAILY", "DAYS"
        elif days_diff <= WEEKLY_INTERVAL_MAX_DAYS:
            interval_type, unit = "WEEKLY", "WEEKS"
        else:
            interval_type, unit = "MONTHLY", "MONTHS"
    total_units = _between(cursor_start, cursor_end, unit)
    if total_units < CHART_X_INTERVALS - 1:
        total_units = CHART_X_INTERVALS - 1
    step = total_units / (CHART_X_INTERVALS - 1)
    points = [_plus(cursor_start, java_round(i * step), unit) for i in range(CHART_X_INTERVALS)]
    data_points = []
    max_count = 0
    for i, point_start in enumerate(points):
        if i == CHART_X_INTERVALS - 1:
            point_end = _plus(point_start, java_round(step if step > 1 else 1), unit)
        else:
            point_end = points[i + 1]
        counts = zero_filled(_count_in_period(mappings, campaign_id, point_start, point_end, inclusive_end=False))
        max_count = max([max_count, *counts.values()])
        if interval_type == "HOURLY":
            label = point_start.strftime("%H:%M")
        elif interval_type == "WEEKLY":
            label = f"Week {i + 1}"
        elif interval_type == "MONTHLY":
            label = point_start.strftime("%b %Y")
        else:
            label = point_start.strftime("%d/%m/%Y")
        data_points.append({"label": label, "periodStart": point_start, "periodEnd": point_end,
                            "countsByStatus": counts})
    return {"intervalType": interval_type, "xAxisLabels": [p["label"] for p in data_points],
            "yAxisValues": y_axis_values(max_count), "dataPoints": data_points}


def all_campaign_lead_stats(db: Session, sandbox: str, campaign_id: int | None, start_date: date | None,
                            end_date: date | None) -> dict:
    tz = zone()
    start_date = start_date or today().replace(day=1)
    end_date = end_date or today()
    start_instant = datetime.combine(start_date, time.min, tzinfo=tz)
    end_instant = datetime.combine(end_date, time.max, tzinfo=tz)
    effective = campaign_id if campaign_id is not None and campaign_id > 0 else None
    if effective is not None:
        campaign = db.get(Campaign, (sandbox, effective))
        if campaign is None:
            raise BusinessException(ErrorCodes.CAMPAIGN_NOT_FOUND, f"Campaign not found: {effective}")
        campaigns = [campaign]
    else:
        campaigns = list(db.scalars(select(Campaign).where(Campaign.sandbox_id == sandbox)
                                    .order_by(Campaign.id)).all())
    mappings = _mappings(db, sandbox)
    per_campaign = []
    for c in campaigns:
        counts = zero_filled(_count_in_period(mappings, c.id, start_instant, end_instant, inclusive_end=True))
        per_campaign.append({"campaignId": c.id, "campaignName": c.name, "leadsByStatus": counts,
                             "totalLeads": sum(counts.values())})
    chart = build_trend_chart(mappings, effective, start_date, end_date)
    return {"campaigns": per_campaign, "chart": chart}


# ----------------------------------------------------------------------------- dashboard list
def _sum(rows, pred) -> int:
    return sum(1 for r in rows if pred(r))


def lead_stats_list(db: Session, sandbox: str, campaign_id: int | None, lead_status: str | None,
                    start_date: date | None, end_date: date | None, page: int, size: int) -> dict:
    """getLeadStatsFlow: groups by campaign or by assigned employee, depending on the filters."""
    tz = zone()
    start_date = start_date or today().replace(day=1)
    end_date = end_date or today()
    start = datetime.combine(start_date, time.min, tzinfo=tz)
    end = datetime.combine(end_date, time.max, tzinfo=tz)
    mappings = [m for m in _mappings(db, sandbox) if aware(m.created_at) and start <= aware(m.created_at) <= end]
    employee_grouping = campaign_id is not None and lead_status != "UNALLOCATED"
    groups: list[dict] = []
    if not employee_grouping:
        campaigns = [c for c in db.scalars(select(Campaign).where(Campaign.sandbox_id == sandbox)).all()
                     if aware(c.created_at) <= end and (campaign_id is None or c.id == campaign_id)]
        for c in campaigns:
            rows = [m for m in mappings if m.campaign_id == c.id and (lead_status is None or m.status == lead_status)]
            groups.append({"campaign": c, "rows": rows})
    else:
        names = {r.member_id: r.name for r in db.execute(
            select(MemberReference.member_id, MemberReference.name).where(MemberReference.sandbox_id == sandbox))}
        emp_member = {e.id: e.member_id for e in db.scalars(select(Employee).where(Employee.sandbox_id == sandbox))}
        rows = [m for m in mappings if m.campaign_id == campaign_id and (lead_status is None or m.status == lead_status)]
        by_emp: dict[int | None, list] = {}
        for m in rows:
            emp = m.assigned_employee_id if m.assigned_employee_id in emp_member else None
            by_emp.setdefault(emp, []).append(m)
        for emp, items in by_emp.items():
            groups.append({"employee_id": emp, "name": names.get(emp_member.get(emp)) if emp is not None else None,
                           "rows": items})

    def campaign_cols(g):
        c = g["campaign"]
        return {"Campaign Name": c.name, "Campaign ID": c.id, "Campaign Created Date": aware(c.created_at),
                "Category": c.category}

    def substatus_cols(rows, status):
        if status == "ACTIVE":
            return {"Hot": _sum(rows, lambda r: r.substatus == "HOT"), "Warm": _sum(rows, lambda r: r.substatus == "WARM"),
                    "Cold": _sum(rows, lambda r: r.substatus == "COLD")}
        return {"RNR": _sum(rows, lambda r: r.substatus == "RNR"),
                "Not Interested": _sum(rows, lambda r: r.substatus == "NOT_INTERESTED"),
                "Not Now": _sum(rows, lambda r: r.substatus == "NOT_NOW")}

    def status_counts(rows):
        return {s: _sum(rows, lambda r, s=s: r.status == s) for s in LEAD_STATUSES}

    content: list[dict] = []
    if campaign_id is None and lead_status is None:  # scenario 1 & 2
        for g in groups:
            sc = status_counts(g["rows"])
            content.append({**campaign_cols(g), "All": len(g["rows"]), "Unallocated": sc["UNALLOCATED"],
                            "Active": sc["ACTIVE"], "Converted": sc["CONVERTED"], "Inactive": sc["INACTIVE"],
                            "Void": sc["VOID"]})
    elif campaign_id is not None and lead_status is None:  # scenario 3
        for g in groups:
            sc = status_counts(g["rows"])
            content.append({"Allocation List": g["name"] or "Unallocated lead", "Employee ID": g["employee_id"],
                            "All": len(g["rows"]), "Unallocated Lead": sc["UNALLOCATED"], "Active": sc["ACTIVE"],
                            "Converted": sc["CONVERTED"], "Inactive": sc["INACTIVE"], "Void": sc["VOID"]})
    elif lead_status == "UNALLOCATED":  # scenario 4
        for g in groups:
            content.append({**campaign_cols(g), "Unallocated Lead List": len(g["rows"])})
    elif campaign_id is None and lead_status in ("ACTIVE", "INACTIVE", "VOID"):  # 5.1, 7.1, 8.1
        for g in groups:
            content.append({**campaign_cols(g), "All": len(g["rows"]), **substatus_cols(g["rows"], lead_status)})
    elif campaign_id is not None and lead_status in ("ACTIVE", "INACTIVE", "VOID"):  # 5.2, 7.2, 8.2
        for g in groups:
            content.append({"Employee Name": g["name"], "Employee ID": g["employee_id"], "All": len(g["rows"]),
                            **substatus_cols(g["rows"], lead_status)})
    elif campaign_id is None and lead_status == "CONVERTED":  # 6.1
        for g in groups:
            content.append({**campaign_cols(g), "Converted": len(g["rows"])})
    else:  # 6.2
        for g in groups:
            content.append({"Employee Name": g["name"], "Employee ID": g["employee_id"], "Converted": len(g["rows"])})

    if employee_grouping:
        # ORDER BY CASE WHEN mr.name IS NULL THEN 0 ELSE 1 END, COUNT(cl.lead_id) DESC
        named_key = "Employee Name" if "Employee Name" in (content[0] if content else {}) else "Allocation List"

        def emp_order(r):
            unnamed = r.get("Employee ID") is None if named_key == "Allocation List" else r.get(named_key) is None
            count = r.get("All", r.get("Converted", 0))
            return (0 if unnamed else 1, -count)
        content.sort(key=emp_order)
    else:
        def camp_order(r):
            count = next((r[k] for k in ("All", "Unallocated Lead List", "Converted") if k in r), 0)
            return (-count, -(r["Campaign Created Date"].timestamp() if r["Campaign Created Date"] else 0))
        content.sort(key=camp_order)
    total = len(content)
    total_pages = math.ceil(total / size) if size > 0 else 1
    page_content = content[page * size:(page + 1) * size] if size > 0 else content
    return {"content": page_content, "totalElements": total, "totalPages": total_pages, "page": page, "size": size}

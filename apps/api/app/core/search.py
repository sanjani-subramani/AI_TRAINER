"""SearchDTO handling, copied from the real SearchServiceImpl (JPA Criteria) and done in Python.

Supported operations: EQUAL, CONTAINS (filterKey 'commonSearch' = any text column),
DATE_GREATER_THAN_EQUAL, DATE_LESS_THAN_EQUAL. Empty values and 'ALL' are ignored.
Pagination status 'OFF' returns every row.
"""
from __future__ import annotations

from datetime import date, datetime, time, timezone
from typing import Any, Iterable

from .errors import BadRequest
from .serialize import aware


def _parse_instant(text: str, start_of_day: bool) -> datetime:
    value = text.strip()
    try:
        return aware(datetime.fromisoformat(value.replace("Z", "+00:00")))  # type: ignore[return-value]
    except ValueError:
        pass
    try:
        day = date.fromisoformat(value[:10])
    except ValueError as exc:
        raise BadRequest(f"Text '{value}' could not be parsed at index 0") from exc
    if start_of_day:
        return datetime.combine(day, time.min, tzinfo=timezone.utc)
    return datetime.combine(day, time(23, 59, 59, 999_000), tzinfo=timezone.utc)


def _as_instant(value: Any) -> datetime | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return aware(value)
    if isinstance(value, date):
        return datetime.combine(value, time.min, tzinfo=timezone.utc)
    return None


def _convert(sample: Any, value: Any) -> Any:
    if isinstance(sample, bool):
        return value if isinstance(value, bool) else str(value).strip().lower() == "true"
    if isinstance(sample, int):
        try:
            return int(str(value).strip())
        except ValueError:
            return value
    if isinstance(sample, float):
        try:
            return float(str(value).strip())
        except ValueError:
            return value
    return value


def _matches(row: dict, crit: dict, text_fields: Iterable[str], known_fields: set[str]) -> bool:
    key = crit.get("filterKey")
    op = str(crit.get("operation") or "").upper()
    raw = crit.get("value")
    search_str = str(raw).lower()
    if op == "CONTAINS" and str(key).lower() == "commonsearch":
        return any(search_str in str(row.get(f) or "").lower() for f in text_fields if row.get(f) is not None)
    if key not in known_fields:
        raise BadRequest(f"Unable to locate Attribute with the given name [{key}] on this ManagedType")
    current = row.get(key)
    if op == "EQUAL":
        if current is None:
            return False
        return current == _convert(current, raw) or (
            not isinstance(current, (int, float, bool)) and str(current) == str(raw)
        )
    if op == "CONTAINS":
        return current is not None and search_str in str(current).lower()
    if op == "DATE_GREATER_THAN_EQUAL":
        inst = _as_instant(current)
        return inst is not None and inst >= _parse_instant(str(raw), True)
    if op == "DATE_LESS_THAN_EQUAL":
        inst = _as_instant(current)
        return inst is not None and inst <= _parse_instant(str(raw), False)
    raise BadRequest(f"Unknown Search Operation: {crit.get('operation')}")


def active_criteria(search: dict | None) -> list[dict]:
    out = []
    for crit in (search or {}).get("searchCriteriaList") or []:
        if not crit:
            continue
        value = crit.get("value")
        if value is None or str(value).strip() == "" or str(value).strip().upper() == "ALL":
            continue
        out.append(crit)
    return out


def filter_rows(rows: list[dict], search: dict | None, text_fields: Iterable[str], known_fields: set[str]) -> list[dict]:
    criteria = active_criteria(search)
    text_fields = list(text_fields)
    return [r for r in rows if all(_matches(r, c, text_fields, known_fields) for c in criteria)]


def _sort_key(value: Any):
    if value is None:
        return (0, "")
    if isinstance(value, datetime):
        return (1, aware(value).timestamp())
    if isinstance(value, date):
        return (1, datetime.combine(value, time.min).timestamp())
    if isinstance(value, (int, float)):
        return (1, value)
    return (1, str(value))


def page_rows(rows: list[dict], search: dict | None, default_size: int = 20) -> tuple[list[dict], int]:
    pagination = (search or {}).get("pagination") or {}
    sort_by = pagination.get("sortBy") or "id"
    desc = str(pagination.get("sortMode") or "").upper() == "DESC"
    if rows and sort_by not in rows[0]:
        raise BadRequest(f"No property '{sort_by}' found")
    ordered = sorted(rows, key=lambda r: _sort_key(r.get(sort_by)), reverse=desc)
    total = len(ordered)
    if str(pagination.get("status") or "ON") != "ON":
        return ordered, total
    size = int(pagination.get("recordsPerPage") or default_size)
    page = int(pagination.get("pageNumber") or 0)
    if size <= 0:
        size = default_size
    return ordered[page * size:(page + 1) * size], total


def search_page(rows: list[dict], search: dict | None, text_fields: Iterable[str]) -> dict:
    """Returns the real PageProperties shape: {data, totalNoOfData}."""
    known = set(rows[0].keys()) if rows else set()
    if not rows:
        # Still validate operations so bad requests fail the same way when the table is empty.
        for crit in active_criteria(search):
            op = str(crit.get("operation") or "").upper()
            if op not in {"EQUAL", "CONTAINS", "DATE_GREATER_THAN_EQUAL", "DATE_LESS_THAN_EQUAL"}:
                raise BadRequest(f"Unknown Search Operation: {crit.get('operation')}")
        return {"data": [], "totalNoOfData": 0}
    filtered = filter_rows(rows, search, text_fields, known)
    page, total = page_rows(filtered, search)
    return {"data": page, "totalNoOfData": total}

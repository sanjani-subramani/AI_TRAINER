"""Org hierarchy trees (DepartmentService.getOrgHierarchy, CompanyConfigService.getOrgHierarchy)."""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.context import current_user_or_system
from ..core.ids import next_id
from ..core.serialize import now_utc
from ..models import OrgHierarchy

DEFAULT_NATION = "India"
DEFAULT_STATE = "Karnataka"
ZONE_PREFIX = "Zone "
DEFAULT_ROUTE_SUFFIX = "-R1"


def _records(db: Session, sandbox: str):
    return db.scalars(select(OrgHierarchy).where(OrgHierarchy.sandbox_id == sandbox).order_by(OrgHierarchy.id)).all()


def department_org_hierarchy(db: Session, sandbox: str) -> list[dict]:
    """GET /departments/org-hierarchy: list of nation nodes, each {name, children}."""
    root_list: list[dict] = []
    cache: dict[str, dict] = {"ROOT-": {"name": "ROOT", "children": root_list}}

    def add(parent_key: str, level: str, value: str | None) -> None:
        if value is None or not str(value).strip():
            return
        key = f"{level}-{value}"
        if key not in cache:
            node = {"name": value, "children": []}
            parent = cache.get(parent_key)
            if parent is not None:
                parent["children"].append(node)
            cache[key] = node

    for r in _records(db, sandbox):
        add("ROOT-", "NATION", r.nation)
        add(f"NATION-{r.nation}", "STATE", r.state)
        add(f"STATE-{r.state}", "ZONE", r.zone)
        add(f"ZONE-{r.zone}", "SUBZONE", r.subzone)
        add(f"SUBZONE-{r.subzone}", "BRANCH", r.branch_code)
        add(f"BRANCH-{r.branch_code}", "ROUTE", r.route)
    return root_list


def company_org_hierarchy(db: Session, sandbox: str) -> list[dict]:
    """GET /company-configs/org-hierarchy: [ {name: "", children: [...]} ] (raw list)."""
    root = {"name": "", "children": []}
    cache: dict[str, dict] = {"ROOT-": root}

    def add(parent_type: str, current_type: str, parent: str | None, name: str | None) -> None:
        key = f"{current_type}-{name}"
        if key not in cache:
            node = {"name": name if name is not None else "NotSet", "children": []}
            parent_key = f"{parent_type}-{parent if parent is not None else ''}"
            if parent_key in cache:
                cache[parent_key]["children"].append(node)
            cache[key] = node

    for r in _records(db, sandbox):
        add("ROOT", "NATION", "", r.nation)
        add("NATION", "STATE", r.nation, r.state)
        add("STATE", "ZONE", r.state, r.zone)
        add("ZONE", "SUBZONE", r.zone, r.subzone)
        add("SUBZONE", "BRANCH", r.subzone, r.branch_code)
        add("BRANCH", "ROUTE", r.branch_code, r.route)
    return [root]


LEVEL_COLUMNS = {"ROUTE": "route", "BRANCH": "branch_code", "SUBZONE": "subzone", "ZONE": "zone",
                 "STATE": "state", "NATION": "nation"}


def level_values(db: Session, sandbox: str, level: str) -> list[str]:
    column = LEVEL_COLUMNS.get((level or "").upper(), "nation")
    col = getattr(OrgHierarchy, column)
    values = db.scalars(select(col).where(OrgHierarchy.sandbox_id == sandbox).distinct()).all()
    return sorted({v for v in values if v})


def find_by_branch_and_route(db: Session, sandbox: str, branch: str | None, route: str | None):
    q = select(OrgHierarchy).where(OrgHierarchy.sandbox_id == sandbox, OrgHierarchy.branch_code == branch)
    q = q.where(OrgHierarchy.route.is_(None)) if route is None else q.where(OrgHierarchy.route == route)
    return db.scalars(q.order_by(OrgHierarchy.id)).all()


def save_org_hierarchy(db: Session, sandbox: str, branch_id: int, branch: str, sub_zone: str | None,
                       route: str | None) -> OrgHierarchy:
    """CompanyBranchConfigService.saveOrgHierarchy."""
    resolved_route = route if route is not None else branch + DEFAULT_ROUTE_SUFFIX
    existing = find_by_branch_and_route(db, sandbox, branch, resolved_route)
    if existing:
        return existing[0]
    zone = None
    resolved_sub = None
    if sub_zone and sub_zone.strip():
        zone = ZONE_PREFIX + (sub_zone[1] if len(sub_zone) > 1 else sub_zone[0])
        resolved_sub = sub_zone
    org = OrgHierarchy(sandbox_id=sandbox, id=next_id(db, OrgHierarchy, sandbox), nation=DEFAULT_NATION,
                       state=DEFAULT_STATE, zone=zone, subzone=resolved_sub, branch_code=branch,
                       branch_id=branch_id, route=resolved_route, last_modified_by=current_user_or_system(),
                       last_modified_on=now_utc())
    db.add(org)
    return org

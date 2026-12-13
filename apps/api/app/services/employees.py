"""EmployeeService of the real backend (save rules, list view, org list, status, branches)."""
from __future__ import annotations

import re
import uuid
from datetime import date, datetime, timezone

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from ..core.context import current_user_or_system
from ..core.errors import BadRequest, BusinessException, ErrorCodes, NotFound
from ..core.ids import next_id
from ..core.security import hash_password, random_password
from ..core.serialize import aware, epoch_millis, now_utc
from ..models import (
    CampaignLead,
    CompanyBranchConfig,
    Employee,
    EmployeeExecution,
    EmployeeSupervision,
    MailboxMessage,
    MemberReference,
    OrgHierarchy,
    SandboxAdminUser,
)
from .page_docs import get_resource_bundle

BLOCKING_STATUSES = ("LOCKED", "RESIGNED", "DEACTIVATE", "DEACTIVATED")


def _blank(value) -> bool:
    return value is None or (isinstance(value, str) and not value.strip())


def java_date(value: date | None) -> str | None:
    """java.util.Date as Spring Boot's Jackson writes it (zone UTC)."""
    if value is None:
        return None
    return f"{value.isoformat()}T00:00:00.000+00:00"


def parse_joining_date(value) -> date | None:
    if value in (None, ""):
        return None
    if isinstance(value, (int, float)):
        return datetime.fromtimestamp(value / 1000, tz=timezone.utc).date()
    text = str(value).strip()
    try:
        return date.fromisoformat(text[:10])
    except ValueError as exc:
        raise BadRequest(f"JSON parse error: Cannot deserialize value of type `java.util.Date` from String \"{text}\"") from exc


# --------------------------------------------------------------------------- branches of a login
def employee_branches(db: Session, sandbox: str, member_id: str | None) -> dict[str, int]:
    """EmployeeJpaRepository.getEmployeeBranches: execution branches + branches under supervised hierarchy."""
    if not member_id:
        return {}
    emps = db.scalars(select(Employee).where(Employee.sandbox_id == sandbox, Employee.member_id == member_id,
                                             Employee.employee_status == "ACTIVE")).all()
    if not emps:
        return {}
    ids = [e.id for e in emps]
    branches = db.scalars(select(CompanyBranchConfig).where(CompanyBranchConfig.sandbox_id == sandbox,
                                                            CompanyBranchConfig.deleted.is_(False))).all()
    by_id = {b.id: b for b in branches}
    out: dict[str, int] = {}
    for ex in db.scalars(select(EmployeeExecution).where(EmployeeExecution.sandbox_id == sandbox,
                                                         EmployeeExecution.employee_id.in_(ids))).all():
        b = by_id.get(ex.branch_id)
        if b is not None:
            out[b.operational_name] = b.id
    for sup in db.scalars(select(EmployeeSupervision).where(EmployeeSupervision.sandbox_id == sandbox,
                                                            EmployeeSupervision.employee_id.in_(ids))).all():
        level = (sup.hierarchy_level or "").upper()
        value = (sup.hierarchy_value or "").upper()
        for b in branches:
            match = (
                (level == "NATION" and value == (b.nation or "").upper())
                or (level == "STATE" and value == (b.state or "").upper())
                or (level == "ZONE" and value == (b.zone or "").upper())
                or (level == "SUBZONE" and value == (b.sub_zone or "").upper())
                or (level == "BRANCH" and value == (b.operational_name or "").upper())
                or (level == "ROUTE" and (re.match(r"[\w ]+", sup.hierarchy_value or "") or [""])[0].upper()
                    == (b.operational_name or "").upper())
            )
            if match:
                out[b.operational_name] = b.id
    return out


# --------------------------------------------------------------------------- list view (EmployeeListJpaEntity)
EMPLOYEE_LIST_TEXT_FIELDS = [
    "employeeId", "employeeName", "phoneNumber", "department", "nation", "state", "zone", "subzone", "branch",
    "route", "lastModifiedBy", "designation", "rolesAndPermission", "designationLevel", "executionAtBranch",
    "executionAtRoute", "status", "memberId", "statusChangeComment", "emailId",
]


def employee_list_rows(db: Session, sandbox: str) -> list[dict]:
    refs = {r.member_id: r for r in db.scalars(select(MemberReference).where(MemberReference.sandbox_id == sandbox)).all()}
    users: dict[str, str] = {}
    for u in db.scalars(select(SandboxAdminUser).where(SandboxAdminUser.sandbox_id == sandbox)
                        .order_by(SandboxAdminUser.id)).all():
        if u.employee_id:
            users[u.employee_id] = u.user_name  # last (highest id) wins, like DISTINCT ON ... ORDER BY id DESC
    execs: dict[int, EmployeeExecution] = {}
    for ex in db.scalars(select(EmployeeExecution).where(EmployeeExecution.sandbox_id == sandbox)
                         .order_by(EmployeeExecution.id)).all():
        execs.setdefault(ex.employee_id, ex)
    sups: dict[int, EmployeeSupervision] = {}
    for s in db.scalars(select(EmployeeSupervision).where(EmployeeSupervision.sandbox_id == sandbox)
                        .order_by(EmployeeSupervision.id)).all():
        sups.setdefault(s.employee_id, s)
    branches = {b.id: b for b in db.scalars(select(CompanyBranchConfig).where(CompanyBranchConfig.sandbox_id == sandbox)).all()}
    orgs = {}
    for o in db.scalars(select(OrgHierarchy).where(OrgHierarchy.sandbox_id == sandbox).order_by(OrgHierarchy.id)).all():
        orgs.setdefault((o.branch_id, o.route), o)
    rows = []
    for e in db.scalars(select(Employee).where(Employee.sandbox_id == sandbox).order_by(Employee.id)).all():
        ref = refs.get(e.member_id)
        if ref is None:
            continue  # inner join on member_reference
        ex = execs.get(e.id)
        sup = sups.get(e.id)
        org = orgs.get((ex.branch_id, ex.hierarchy_route_code)) if ex else None
        branch = branches.get(ex.branch_id) if ex else None
        rows.append({
            "id": e.id, "serialNumber": None, "employeeId": e.employee_id, "employeeName": ref.name,
            "phoneNumber": ref.phone_number, "department": e.department,
            "nation": org.nation if org else None, "state": org.state if org else None,
            "zone": org.zone if org else None, "subzone": org.subzone if org else None,
            "branch": org.branch_code if org else None, "route": org.route if org else None,
            "lastModifiedOn": aware(e.last_modified_on), "lastModifiedBy": e.last_modified_by,
            "joiningDate": e.joining_date, "designation": e.designation,
            "rolesAndPermission": e.roles_and_permission, "designationLevel": e.designation_level,
            "supervisonMinTarget": sup.minimum_target if sup else None,
            "exeMinimumTarget": ex.exe_minimum_target if ex else None,
            "executionAtBranch": branch.operational_name if branch else None,
            "executionAtRoute": org.route if org else None,
            "status": "RESIGNED" if e.is_resigned else e.employee_status,
            "memberId": e.member_id, "statusChangeComment": e.status_change_comment,
            "emailId": users.get(e.employee_id) or e.email_id,
        })
    for serial, row in enumerate(sorted(rows, key=lambda r: r["phoneNumber"] or ""), start=1):
        row["serialNumber"] = serial
    return rows


def ensure_status_filter(search: dict) -> dict:
    crits = search.get("searchCriteriaList") or []
    search["searchCriteriaList"] = crits

    def is_status(c):
        return str((c or {}).get("filterKey") or "").lower() in ("status", "employeestatus")

    if any(is_status(c) and c.get("value") is not None and str(c["value"]).strip().upper() == "ALL" for c in crits):
        search["searchCriteriaList"] = [c for c in crits if not is_status(c)]
        return search
    if not any(is_status(c) and c.get("value") is not None and str(c["value"]).strip() for c in crits):
        crits.append({"filterKey": "status", "value": "ACTIVE", "operation": "EQUAL", "dataType": "VARCHAR"})
    # 'employeeStatus' is not a column of the list view; map it to 'status'.
    for c in crits:
        if str((c or {}).get("filterKey") or "") == "employeeStatus":
            c["filterKey"] = "status"
    return search


# --------------------------------------------------------------------------- org list
def _members_by_employee(db: Session, sandbox: str) -> dict[int, tuple[Employee, MemberReference]]:
    refs = {r.member_id: r for r in db.scalars(select(MemberReference).where(MemberReference.sandbox_id == sandbox)).all()}
    out = {}
    for e in db.scalars(select(Employee).where(Employee.sandbox_id == sandbox)).all():
        if e.member_id in refs:
            out[e.id] = (e, refs[e.member_id])
    return out


ORG_LEVELS = {
    "ALL": (["nation", "sub_department", "supervision"], "nation", "nation", "NATION"),
    "NATION": (["state", "sub_department", "supervision"], "state", "nation", "STATE"),
    "STATE": (["zone", "sub_department", "supervision"], "zone", "state", "ZONE"),
    "ZONE": (["subzone", "sub_department", "supervision"], "subzone", "zone", "SUBZONE"),
    "SUBZONE": (["supervision", "branch_code", "subzone", "zone", "state", "nation", "sub_department"],
                "branch_code", "subzone", "BRANCH"),
}


def list_employees_by_org(db: Session, sandbox: str, level: str, key: str) -> list[dict]:
    level = (level or "").replace(" ", "").upper()
    orgs = db.scalars(select(OrgHierarchy).where(OrgHierarchy.sandbox_id == sandbox).order_by(OrgHierarchy.id)).all()
    people = _members_by_employee(db, sandbox)
    rows: list[tuple] = []
    if level in ORG_LEVELS:
        cols, child_col, parent_col, sup_level = ORG_LEVELS[level]
        vals = {getattr(o, child_col) for o in orgs
                if key.upper() == "ALL" or (getattr(o, parent_col) or "").upper() == key.upper()}
        level_cols = {"NATION": "nation", "STATE": "state", "ZONE": "zone", "SUBZONE": "subzone",
                      "BRANCH": "branch_code", "ROUTE": "route"}
        for sup in db.scalars(select(EmployeeSupervision).where(EmployeeSupervision.sandbox_id == sandbox)).all():
            if (sup.hierarchy_level or "").upper() != sup_level or sup.employee_id not in people:
                continue
            emp, ref = people[sup.employee_id]
            sup_col = level_cols.get((sup.hierarchy_level or "").upper())
            for o in orgs:
                if sup_col is None or getattr(o, sup_col) not in vals:
                    continue
                if sup.hierarchy_value != getattr(o, child_col):
                    continue
                record = {"supervision": f"{ref.name}({emp.employee_id})", "sub_department": sup.sub_department,
                          "nation": o.nation, "state": o.state, "zone": o.zone, "subzone": o.subzone,
                          "branch_code": o.branch_code}
                rows.append(tuple(record.get(c) for c in cols))
    elif level in ("BRANCH", "ROUTE"):
        if level == "BRANCH":
            cols = ["name", "designation", "sub_department", "route", "supervisor", "supervisor_subdpt", "subzone", "zone", "state"]
        else:
            cols = ["name", "designation", "sub_department", "route", "subzone", "zone", "state"]
        branches = set(db.scalars(select(CompanyBranchConfig.id).where(CompanyBranchConfig.sandbox_id == sandbox)))
        branch_sups = []
        for sup in db.scalars(select(EmployeeSupervision).where(EmployeeSupervision.sandbox_id == sandbox)).all():
            if (sup.hierarchy_level or "").upper() == "BRANCH" and sup.employee_id in people:
                emp, ref = people[sup.employee_id]
                branch_sups.append((f"{ref.name}({emp.employee_id})", sup.hierarchy_value or "", sup.sub_department))
        for ex in db.scalars(select(EmployeeExecution).where(EmployeeExecution.sandbox_id == sandbox)).all():
            if ex.employee_id not in people or ex.branch_id not in branches:
                continue
            emp, ref = people[ex.employee_id]
            for o in orgs:
                if o.route != ex.hierarchy_route_code:
                    continue
                if not ((level == "ROUTE" and (ex.hierarchy_route_code or "").upper() == key.upper())
                        or (level == "BRANCH" and (o.branch_code or "").upper() == key.upper())):
                    continue
                matches = [s for s in branch_sups if (ex.hierarchy_route_code or "").startswith(s[1])] or [(None, None, None)]
                for sup_name, _, sup_sub in matches:
                    record = {"name": f"{ref.name}({emp.employee_id})", "designation": emp.designation,
                              "sub_department": ex.sub_department, "route": o.route, "supervisor": sup_name,
                              "supervisor_subdpt": sup_sub, "subzone": o.subzone, "zone": o.zone, "state": o.state}
                    rows.append(tuple(record.get(c) for c in cols))
    else:
        raise BadRequest(f"Unsupported level: {level}")
    seen = []
    for row in rows:
        if row not in seen:
            seen.append(row)
    out = []
    for index, row in enumerate(seen):
        details = {"id": str(index)}
        for col, val in zip(cols, row):
            details[col] = str(val) if val is not None else None
        out.append({"details": details})
    return out


# --------------------------------------------------------------------------- save
def _find_branch(db: Session, sandbox: str, name: str) -> CompanyBranchConfig | None:
    return db.scalar(select(CompanyBranchConfig).where(CompanyBranchConfig.sandbox_id == sandbox,
                                                       CompanyBranchConfig.operational_name == name,
                                                       CompanyBranchConfig.deleted.is_(False)))


def save_employee(db: Session, sandbox: str, dto: dict) -> dict:
    if dto is None:
        raise BadRequest("Employee info cannot be null")
    emp_db_id = dto.get("id")
    emp_db_id = int(emp_db_id) if emp_db_id not in (None, "") else None
    is_new = emp_db_id is None or emp_db_id == 0
    code = dto.get("employeeId")
    if is_new and not _blank(code):
        if db.scalar(select(Employee.id).where(Employee.sandbox_id == sandbox, Employee.employee_id == code)):
            raise BadRequest("This Employee ID already exists")
    exit_employee = None
    member_id = dto.get("memberId")
    if is_new and not _blank(member_id):
        exit_employee = db.scalar(select(Employee).where(Employee.sandbox_id == sandbox, Employee.member_id == member_id)
                                  .order_by(Employee.id))
        if exit_employee is not None:
            if (exit_employee.employee_status or "").upper() == "DEACTIVATE":
                raise BadRequest(f"Employee for member id {exit_employee.member_id} is mapped to {exit_employee.employee_id}")
        else:
            ref = db.scalar(select(MemberReference).where(MemberReference.sandbox_id == sandbox,
                                                          MemberReference.member_id == member_id))
            if ref is not None and not _blank(ref.phone_number):
                same_phone = db.scalars(select(MemberReference).where(MemberReference.sandbox_id == sandbox,
                                                                      MemberReference.phone_number == ref.phone_number)).all()
                if any(str((r or {}).get("role") or "").upper() == "E"
                       for m in same_phone for r in ((m.document or {}).get("roles") or [])):
                    raise BadRequest("This phone number is already associated with an existing employee.")
    executions = dto.get("executions")
    supervisions = dto.get("supervisions")
    now = now_utc()
    current_user_or_system()
    if executions is not None:
        for ee in executions:
            if _blank(ee.get("branchName")):
                raise BusinessException(ErrorCodes.VALIDATION_ERROR, "Branch Name cannot be null in Employee Execution")
            branch = _find_branch(db, sandbox, ee["branchName"])
            if branch is None:
                raise BusinessException(ErrorCodes.RESOURCE_NOT_FOUND, f"Branch not found for name: {ee['branchName']}")
            ee["branchId"] = branch.id
            route = ee.get("hierarchyRouteCode")
            if not _blank(route):
                exists = db.scalar(select(OrgHierarchy.id).where(OrgHierarchy.sandbox_id == sandbox,
                                                                 OrgHierarchy.branch_code == ee["branchName"],
                                                                 OrgHierarchy.route == route))
                if not exists:
                    # The real code looks for a base row with route IS NULL; seeded branches always have a route,
                    # so the clone falls back to any row of the branch (ASSUMPTION A-109).
                    base = db.scalar(select(OrgHierarchy).where(OrgHierarchy.sandbox_id == sandbox,
                                                                OrgHierarchy.branch_code == ee["branchName"])
                                     .order_by(OrgHierarchy.route.is_not(None), OrgHierarchy.id))
                    if base is not None:
                        db.add(OrgHierarchy(sandbox_id=sandbox, id=next_id(db, OrgHierarchy, sandbox),
                                            nation=base.nation, state=base.state, zone=base.zone,
                                            subzone=base.subzone, branch_code=base.branch_code,
                                            branch_id=branch.id, route=route, last_modified_on=now))
                        db.flush()
    status = "ACTIVE" if (emp_db_id is None or emp_db_id < 1) else (
        str(dto.get("employeeStatus")).upper() if not _blank(dto.get("employeeStatus")) else "ACTIVE")
    role = dto.get("rolesAndPermission") if not _blank(dto.get("rolesAndPermission")) else "Default"
    emp = db.get(Employee, (sandbox, emp_db_id)) if emp_db_id else None
    if emp is None:
        emp = Employee(sandbox_id=sandbox, id=emp_db_id if emp_db_id and emp_db_id > 0 else next_id(db, Employee, sandbox))
        db.add(emp)
    emp.employee_id = code
    emp.email_id = dto.get("emailId")
    emp.joining_date = parse_joining_date(dto.get("joiningDate"))
    emp.bank_name = dto.get("bankName")
    emp.roles_and_permission = role
    emp.bank_acc_no = dto.get("bankAccNo")
    emp.ifsc = dto.get("ifsc")
    emp.provident_fund_no = dto.get("providentFundNo")
    emp.grade = dto.get("grade")
    emp.esic_ip = dto.get("esicIp")
    emp.working_branch_id = dto.get("workingBranchId")
    emp.department = dto.get("department")
    emp.sub_department = dto.get("subDepartment")
    emp.designation = dto.get("designation")
    emp.designation_level = dto.get("designationLevel")
    emp.member_id = member_id
    emp.employee_status = status
    emp.status_change_reason = dto.get("statusChangeReason")
    emp.status_change_comment = dto.get("statusChangeComment")
    emp.last_modified_by = None
    emp.last_modified_on = now
    emp.email_unique_code = str(uuid.uuid4())
    emp.email_code_timestamp = now
    emp.is_resigned = bool(dto.get("resigned") or dto.get("isResigned"))
    emp.hierarchy_route = dto.get("hierarchyRoute")
    db.flush()
    if executions:
        db.execute(delete(EmployeeExecution).where(EmployeeExecution.sandbox_id == sandbox,
                                                   EmployeeExecution.employee_id == emp.id))
        for ee in executions:
            db.add(EmployeeExecution(sandbox_id=sandbox, id=next_id(db, EmployeeExecution, sandbox),
                                     employee_id=emp.id, department=ee.get("department"),
                                     sub_department=ee.get("subDepartment"), branch_id=ee.get("branchId"),
                                     branch_name=ee.get("branchName"), hierarchy_route_code=ee.get("hierarchyRouteCode"),
                                     exe_minimum_target=ee.get("exeMinimumTarget"), last_modified_on=now))
            db.flush()
    if supervisions:
        db.execute(delete(EmployeeSupervision).where(EmployeeSupervision.sandbox_id == sandbox,
                                                     EmployeeSupervision.employee_id == emp.id))
        for s in supervisions:
            db.add(EmployeeSupervision(sandbox_id=sandbox, id=next_id(db, EmployeeSupervision, sandbox),
                                       employee_id=emp.id, department=s.get("department"),
                                       sub_department=s.get("subDepartment"), hierarchy_level=s.get("hierarchyLevel"),
                                       hierarchy_value=s.get("hierarchyValue"), minimum_target=s.get("minimumTarget"),
                                       last_modified_on=now))
            db.flush()
    if not _blank(emp.email_id):
        send_welcome = (exit_employee is None or (emp.email_id or "").lower() != (exit_employee.email_id or "").lower()
                        or (exit_employee.employee_status or "").upper() == "DEACTIVATE")
        if send_welcome:
            _welcome_mail(db, sandbox, emp, member_id)
        _update_admin_user(db, sandbox, emp)
    if not _blank(member_id):
        _add_member_role(db, sandbox, member_id)
    db.commit()
    return {
        "id": emp.id, "employeeId": emp.employee_id, "emailId": emp.email_id, "level": None,
        "joiningDate": java_date(emp.joining_date), "bankName": emp.bank_name,
        "rolesAndPermission": emp.roles_and_permission, "bankAccNo": emp.bank_acc_no, "ifsc": emp.ifsc,
        "providentFundNo": emp.provident_fund_no, "grade": emp.grade, "esicIp": emp.esic_ip,
        "workingBranchId": emp.working_branch_id, "workingBranchName": None, "department": emp.department,
        "subDepartment": emp.sub_department, "designation": emp.designation,
        "designationLevel": emp.designation_level, "memberId": emp.member_id, "employeeType": None,
        "employeeStatus": emp.employee_status, "statusChangeReason": emp.status_change_reason,
        "statusChangeComment": emp.status_change_comment, "empStatusWithResigned":
            "RESIGNED" if emp.is_resigned else emp.employee_status,
        "supervisions": supervisions, "executions": executions, "userPreference": dto.get("userPreference"),
        "profilePhoto": None, "hierarchyRoute": emp.hierarchy_route,
        "resigned": bool(emp.is_resigned), "birthdayCardPause": False,
    }


def _welcome_mail(db: Session, sandbox: str, emp: Employee, member_id: str | None) -> None:
    """The real code emails a welcome link with a fixed initial password. The clone writes the mail to the
    local training mailbox only; no login is created for practice employees (they are data, not users)."""
    header = "Dear"
    body = "Welcome! Start your journey by clicking the link below:"
    bundle = get_resource_bundle(db, "emailTemplate", "EN", "ADMIN")
    res = ((bundle or {}).get("resourceBundle") or {}).get("welcomeMessage") or {}
    header = res.get("label") or header
    body = res.get("description") or body
    name = ""
    if member_id:
        ref = db.scalar(select(MemberReference).where(MemberReference.sandbox_id == sandbox,
                                                      MemberReference.member_id == member_id))
        name = (ref.name if ref else "") or ""
    db.add(MailboxMessage(to_user=emp.email_id, subject="Welcome (training mailbox - nothing was really sent)",
                          body=f"{header} {name},\n\n{body}\n(practice data in sandbox {sandbox})\n",
                          created_at=now_utc()))


def _update_admin_user(db: Session, sandbox: str, emp: Employee) -> None:
    user = db.scalar(select(SandboxAdminUser).where(SandboxAdminUser.sandbox_id == sandbox,
                                                    SandboxAdminUser.employee_id == emp.employee_id)
                     .order_by(SandboxAdminUser.id.desc()))
    if user is None:
        db.add(SandboxAdminUser(sandbox_id=sandbox, id=next_id(db, SandboxAdminUser, sandbox), user_name=emp.email_id,
                                member_id=emp.member_id, employee_id=emp.employee_id, last_modified_on=now_utc()))
    elif (user.user_name, user.member_id, user.employee_id) != (emp.email_id, emp.member_id, emp.employee_id):
        user.user_name = emp.email_id
        user.member_id = emp.member_id
        user.employee_id = emp.employee_id
        user.last_modified_on = now_utc()


def _add_member_role(db: Session, sandbox: str, member_id: str) -> None:
    ref = db.scalar(select(MemberReference).where(MemberReference.sandbox_id == sandbox,
                                                  MemberReference.member_id == member_id))
    if ref is None or ref.document is None:
        return
    doc = dict(ref.document)
    roles = list(doc.get("roles") or [])
    if not any(str((r or {}).get("role") or "").upper() == "E" for r in roles):
        roles.append({"role": "E"})
        doc["roles"] = roles
        ref.document = doc


# --------------------------------------------------------------------------- get / status / misc
def get_employee(db: Session, sandbox: str, emp_id: int) -> dict | None:
    emp = db.get(Employee, (sandbox, emp_id))
    if emp is None:
        return None
    branches = {b.id: b.operational_name for b in db.scalars(select(CompanyBranchConfig).where(
        CompanyBranchConfig.sandbox_id == sandbox)).all()}
    executions = [{
        "id": ex.id, "department": ex.department, "subDepartment": ex.sub_department,
        "branchName": branches.get(ex.branch_id), "branchId": ex.branch_id,
        "hierarchyRouteCode": ex.hierarchy_route_code, "employeeId": ex.employee_id,
        "exeMinimumTarget": ex.exe_minimum_target,
    } for ex in db.scalars(select(EmployeeExecution).where(EmployeeExecution.sandbox_id == sandbox,
                                                           EmployeeExecution.employee_id == emp_id)
                           .order_by(EmployeeExecution.id)).all()]
    supervisions = [{
        "id": s.id, "department": s.department, "subDepartment": s.sub_department,
        "hierarchyLevel": s.hierarchy_level, "hierarchyValue": s.hierarchy_value, "employeeId": s.employee_id,
        "minimumTarget": s.minimum_target,
    } for s in db.scalars(select(EmployeeSupervision).where(EmployeeSupervision.sandbox_id == sandbox,
                                                            EmployeeSupervision.employee_id == emp_id)
                          .order_by(EmployeeSupervision.id)).all()]
    working_branch_name = None
    if emp.working_branch_id:
        try:
            working_branch_name = branches.get(int(emp.working_branch_id))
        except ValueError:
            working_branch_name = None
    email = emp.email_id
    if emp.employee_id:
        user = db.scalar(select(SandboxAdminUser.user_name).where(SandboxAdminUser.sandbox_id == sandbox,
                                                                  SandboxAdminUser.employee_id == emp.employee_id)
                         .order_by(SandboxAdminUser.id.desc()))
        email = user or email
    return {
        "id": emp.id, "employeeId": emp.employee_id, "emailId": email, "level": None,
        "joiningDate": java_date(emp.joining_date), "bankName": emp.bank_name,
        "rolesAndPermission": emp.roles_and_permission, "bankAccNo": emp.bank_acc_no, "ifsc": emp.ifsc,
        "providentFundNo": emp.provident_fund_no, "grade": emp.grade, "esicIp": emp.esic_ip,
        "workingBranchId": emp.working_branch_id, "workingBranchName": working_branch_name,
        "department": emp.department, "subDepartment": emp.sub_department, "designation": emp.designation,
        "designationLevel": emp.designation_level, "memberId": emp.member_id, "employeeType": None,
        "employeeStatus": emp.employee_status, "statusChangeReason": emp.status_change_reason,
        "statusChangeComment": emp.status_change_comment,
        "empStatusWithResigned": "RESIGNED" if emp.is_resigned else emp.employee_status,
        "supervisions": supervisions, "executions": executions, "userPreference": None, "profilePhoto": None,
        "hierarchyRoute": emp.hierarchy_route, "resigned": bool(emp.is_resigned), "birthdayCardPause": False,
    }


def update_status(db: Session, sandbox: str, body: dict) -> dict:
    final = str(body.get("employeeStatus")).upper() if body.get("employeeStatus") is not None else "ACTIVE"
    emp_id = body.get("employeeId")
    if final in BLOCKING_STATUSES and emp_id is not None:
        active = db.scalar(select(func.count()).select_from(CampaignLead).where(
            CampaignLead.sandbox_id == sandbox, CampaignLead.assigned_employee_id == int(emp_id),
            CampaignLead.status == "ACTIVE"))
        if active:
            raise BadRequest(f"Cannot change status to {final} because there are active leads assigned to this "
                             f"employee. Please reassign the leads first.")
    emp = db.get(Employee, (sandbox, int(emp_id))) if emp_id is not None else None
    if emp is None:
        raise NotFound(f"No employee found for id={emp_id}")
    emp.employee_status = final
    emp.status_change_reason = body.get("statusChangeReason")
    emp.status_change_comment = body.get("statusChangeComment")
    db.commit()
    return {"employeeId": int(emp_id), "employeeNameId": body.get("employeeNameId"), "employeeStatus": final,
            "statusChangeReason": body.get("statusChangeReason"), "statusChangeComment": body.get("statusChangeComment")}


def email_exists(db: Session, sandbox: str, email: str | None, employee_id: str | None) -> bool:
    if email is None or not email.strip():
        return False
    clean_emp = employee_id.strip() if employee_id and employee_id.strip() else None
    for u in db.scalars(select(SandboxAdminUser).where(SandboxAdminUser.sandbox_id == sandbox)).all():
        if (u.user_name or "").strip().lower() == email.strip().lower():
            if clean_emp is None or u.employee_id is None or u.employee_id != clean_emp:
                return True
    return False


def top_employee_id(db: Session, sandbox: str, prefix: str) -> dict:
    codes = [c for c in db.scalars(select(Employee.employee_id).where(Employee.sandbox_id == sandbox)).all()
             if c and c.startswith(prefix)]
    if not codes:
        return {"message": "No employee found for the given prefix"}
    codes.sort(key=lambda c: (len(c), c), reverse=True)
    return {"employeeId": codes[0]}


def employees_by_member(db: Session, sandbox: str, member_id: str) -> list[dict]:
    emps = db.scalars(select(Employee).where(Employee.sandbox_id == sandbox, Employee.member_id == member_id)).all()
    emps = sorted(emps, key=lambda e: 0 if e.employee_status == "ACTIVE" else 1)
    branches = {b.id: b.operational_name for b in db.scalars(select(CompanyBranchConfig).where(
        CompanyBranchConfig.sandbox_id == sandbox)).all()}
    out = []
    for e in emps:
        sups = [{"id": s.id, "lastModifiedOn": epoch_millis(s.last_modified_on), "lastModifiedBy": s.last_modified_by,
                 "department": s.department, "subDepartment": s.sub_department, "hierarchyLevel": s.hierarchy_level,
                 "hierarchyValue": s.hierarchy_value, "employeeId": s.employee_id, "minimumTarget": s.minimum_target,
                 "uid": None}
                for s in db.scalars(select(EmployeeSupervision).where(EmployeeSupervision.sandbox_id == sandbox,
                                                                      EmployeeSupervision.employee_id == e.id)).all()]
        exes = [{"id": x.id, "lastModifiedOn": epoch_millis(x.last_modified_on), "lastModifiedBy": x.last_modified_by,
                 "department": x.department, "subDepartment": x.sub_department,
                 "branchName": branches.get(x.branch_id, str(x.branch_id) if x.branch_id is not None else None),
                 "hierarchyRouteCode": x.hierarchy_route_code, "employeeId": x.employee_id,
                 "exeMinimumTarget": x.exe_minimum_target, "uid": None}
                for x in db.scalars(select(EmployeeExecution).where(EmployeeExecution.sandbox_id == sandbox,
                                                                    EmployeeExecution.employee_id == e.id)).all()]
        out.append({
            "id": e.id, "lastModifiedOn": epoch_millis(e.last_modified_on), "lastModifiedBy": e.last_modified_by,
            "employeeId": e.employee_id, "emailId": e.email_id, "level": e.level,
            "joiningDate": epoch_millis(datetime.combine(e.joining_date, datetime.min.time(), tzinfo=timezone.utc))
            if e.joining_date else None,
            "bankName": e.bank_name, "rolesAndPermission": e.roles_and_permission, "bankAccNo": e.bank_acc_no,
            "ifsc": e.ifsc, "providentFundNo": e.provident_fund_no, "grade": e.grade, "esicIp": e.esic_ip,
            "workingBranchId": e.working_branch_id, "workingBranchName": None, "department": e.department,
            "subDepartment": e.sub_department, "designation": e.designation, "designationLevel": e.designation_level,
            "memberId": e.member_id, "employeeType": e.employee_type, "employeeStatus": e.employee_status,
            "statusChangeReason": e.status_change_reason, "statusChangeComment": e.status_change_comment,
            "empStatusWithResigned": "RESIGNED" if e.is_resigned else e.employee_status,
            "supervisions": sups, "executions": exes, "profilePhoto": e.profile_photo,
            "hierarchyRoute": e.hierarchy_route, "resigned": bool(e.is_resigned),
            "birthdayCardPause": bool(e.is_birthday_card_pause), "uid": None,
        })
    return out


def new_login_password_hash() -> str:
    return hash_password(random_password())

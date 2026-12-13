"""Builds the 'template' sandbox and the global reference tables. Deterministic (fixed seeds)."""
from __future__ import annotations

import csv
import json
import random
import uuid
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path

from faker import Faker
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..config import REPO_DIR
from ..core.serialize import now_utc
from ..models import (
    TEMPLATE_SANDBOX,
    ApiPermission,
    AppPermission,
    Campaign,
    CampaignLead,
    CompanyBranchConfig,
    CompanyConfig,
    Department,
    Employee,
    EmployeeExecution,
    EmployeeSupervision,
    Lead,
    LeadAssignmentHistory,
    MemberReference,
    OrgHierarchy,
    PageDocument,
    PincodeMaster,
    Sandbox,
    SandboxAdminUser,
)
from ..services.permissions import build_perm_name
from ..services.sandbox import clear_sandbox
from . import data

SEED = 20240611
SB = TEMPLATE_SANDBOX
REFERENCE_DATA = REPO_DIR / "reference" / "real-crm" / "backend" / "crm-boot" / "src" / "main" / "resources" / "db" / "data"
LOCAL_DATA = Path(__file__).parent / "permission_data"
BUNDLES = Path(__file__).parent / "resource_bundles"
SYSTEM = "SYSTEM"


def _csv_rows(name: str) -> list[dict]:
    """Read a real permission CSV (copied into the app so the clone does not need reference/ at runtime)."""
    path = LOCAL_DATA / name
    with path.open(encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh))


def seed_global(db: Session) -> None:
    db.execute(delete(ApiPermission))
    for i, row in enumerate(_csv_rows("api_permission.csv"), start=1):
        db.add(ApiPermission(id=i, perm_name=row["perm_name"].strip(), api=row["api"].strip().lower(),
                             last_modified_by=SYSTEM, last_modified_on=now_utc()))
    # TRAINING CLONE (ASSUMPTION A-102): the branch delete endpoint exists only in the clone, guarded by branch-edit.
    extra = [("branch-edit", "/api/v1/company-branch-configs/delete/{id}")]
    for j, (perm, api) in enumerate(extra, start=10_000):
        db.add(ApiPermission(id=j, perm_name=perm, api=api, last_modified_by=SYSTEM, last_modified_on=now_utc()))
    db.execute(delete(PincodeMaster))
    for i, (pin, city, district, state) in enumerate(data.PINCODES, start=1):
        db.add(PincodeMaster(id=i, pincode=pin, city=city, district_name=district, state_name=state,
                             last_modified_by=SYSTEM, last_modified_on=None))
    db.execute(delete(PageDocument))
    for path in sorted(BUNDLES.glob("*.json")):
        body = json.loads(path.read_text(encoding="utf-8"))
        db.add(PageDocument(kind="RESOURCE_BUNDLE", page_name=body["pageName"].upper(), service_type=body["serviceType"],
                            language=(body.get("language") or "EN").upper(), body=body))
    db.flush()


class TemplateBuilder:
    def __init__(self, db: Session):
        self.db = db
        self.fake = Faker("en_IN")
        self.fake.seed_instance(SEED)
        self.rng = random.Random(SEED)
        self.now = now_utc().replace(minute=0, second=0, microsecond=0)
        self.ids: dict[str, int] = {}
        self.branches: dict[str, CompanyBranchConfig] = {}
        self.routes: dict[str, list[str]] = {}
        self.employees: list[Employee] = []
        self.login_employees: dict[str, Employee] = {}
        self.used_phones: set[str] = set()
        self.used_aadhaar: set[str] = set()

    def next(self, key: str) -> int:
        self.ids[key] = self.ids.get(key, 0) + 1
        return self.ids[key]

    # ------------------------------------------------------------------ fake identifiers
    def phone(self, prefix: str) -> str:
        while True:
            value = prefix + "".join(str(self.rng.randint(0, 9)) for _ in range(10 - len(prefix)))
            if value not in self.used_phones:
                self.used_phones.add(value)
                return value

    def aadhaar(self) -> str:
        while True:
            value = "99" + "".join(str(self.rng.randint(0, 9)) for _ in range(10))
            if value not in self.used_aadhaar:
                self.used_aadhaar.add(value)
                return value

    def pan(self) -> str:
        letters = "ABCDEFGHJKLMNPRSTUVWXY"
        return ("ZZ" + self.rng.choice(letters) + "P" + self.rng.choice(letters)
                + "".join(str(self.rng.randint(0, 9)) for _ in range(4)) + self.rng.choice(letters))

    # ------------------------------------------------------------------ build
    def build(self) -> None:
        db = self.db
        clear_sandbox(db, SB)
        if db.get(Sandbox, SB) is None:
            db.add(Sandbox(id=SB, owner_username=None, created_at=now_utc()))
        self.company()
        self.departments()
        self.permissions()
        self.employees_and_members()
        self.customers()
        self.campaigns()
        db.flush()

    def company(self) -> None:
        db = self.db
        member_id = str(uuid.UUID(int=self.rng.getrandbits(128)))
        db.add(CompanyConfig(
            sandbox_id=SB, id=1, company_id=str(uuid.UUID(int=self.rng.getrandbits(128))), company_member_id=member_id,
            company_name=data.COMPANY_NAME, company_operation_name=data.COMPANY_OPERATION_NAME,
            company_type="Private Limited", company_city="Mysuru", company_address="12, Practice Road, Mysuru",
            website_address="https://practice.example", cin_number="U00000KA2020PTC000000", pan_number="ZZACP0000Z",
            gst_number="29ZZACP0000Z1Z0", tan_number="ZZZZ00000Z", last_modified_by=SYSTEM, last_modified_on=self.now))
        db.add(MemberReference(sandbox_id=SB, id=self.next("member"), member_id=member_id, phone_number="0000000000",
                               name=data.COMPANY_NAME, aadhaar_number="000000000000", member_type="SELF",
                               document=None, last_modified_by=SYSTEM, last_modified_on=self.now))
        created = self.now - timedelta(days=400)
        for state, zones in data.ORG.items():
            for zone, subzones in zones.items():
                for subzone, branches in subzones.items():
                    for code, city, pin in branches:
                        bid = self.next("branch")
                        branch = CompanyBranchConfig(
                            sandbox_id=SB, id=bid, company_branch_id=str(uuid.UUID(int=self.rng.getrandbits(128))),
                            company_sub_zone_code=subzone, operational_name=code,
                            phone_number_operational=self.phone("90000"), phone_number_customer=self.phone("90000"),
                            company_branch_city=city, company_branch_address=f"{self.rng.randint(1, 99)}, Main Road, {city} {pin}",
                            branch_hierarchy_sub_zone=subzone, aro_city=city, aro_branch_name=code,
                            state=state, zone=zone, sub_zone=subzone, nation="India", created_on=created,
                            last_modified_by=SYSTEM, last_modified_on=created)
                        self.db.add(branch)
                        self.branches[code] = branch
                        self.routes[code] = []
                        for r in (1, 2):
                            route = f"{code}-R{r}"
                            self.db.add(OrgHierarchy(sandbox_id=SB, id=self.next("org"), nation="India", state=state,
                                                     zone=zone, subzone=subzone, branch_code=code, branch_id=bid,
                                                     route=route, last_modified_by=SYSTEM, last_modified_on=created))
                            self.routes[code].append(route)
        # Corporate branches created by the real company-config save (no zone/subzone).
        for code in (data.COMPANY_OPERATION_NAME, "MOBILE_BRANCH"):
            bid = self.next("branch")
            self.db.add(CompanyBranchConfig(sandbox_id=SB, id=bid, company_branch_id=str(uuid.UUID(int=self.rng.getrandbits(128))),
                                            operational_name=code, created_on=created, last_modified_by=SYSTEM,
                                            last_modified_on=created))
            self.db.add(OrgHierarchy(sandbox_id=SB, id=self.next("org"), nation="India", state="Karnataka",
                                     branch_code=code, branch_id=bid, route=f"{code}-R1", last_modified_on=created))

    def departments(self) -> None:
        for dep, subs in data.DEPARTMENTS.items():
            for sub, designations in subs.items():
                for designation, level in designations:
                    self.db.add(Department(sandbox_id=SB, id=self.next("dept"), department=dep, sub_department=sub,
                                           designation=designation, designation_level=level))

    def permissions(self) -> None:
        when = self.now
        for row in _csv_rows("app_permission.csv"):
            self.db.add(AppPermission(sandbox_id=SB, id=self.next("perm"), role_name=row["role_name"],
                                      perm_name=build_perm_name(row["page"], row["action"]), category=row["category"],
                                      page=row["page"], action=row["action"], last_modified_by=SYSTEM,
                                      last_modified_on=when))
        for role, perms in (("Supervisor", data.SUPERVISOR_PERMISSIONS), ("CRM_DIALER", data.DIALER_PERMISSIONS)):
            for category, page, action in perms:
                self.db.add(AppPermission(sandbox_id=SB, id=self.next("perm"), role_name=role,
                                          perm_name=build_perm_name(page, action), category=category, page=page,
                                          action=action, last_modified_by=SYSTEM, last_modified_on=when))

    # ------------------------------------------------------------------ people
    def _member_doc(self, member_id: str, phone: str, name: str, gender: str, email: str | None, employee: bool,
                    branch: str, with_kyc: bool) -> dict:
        city = self.branches[branch].company_branch_city if branch in self.branches else "Mysuru"
        pin = next((p for p, c, _, _ in data.PINCODES if c == city), 570001)
        state = next((s for p, c, _, s in data.PINCODES if c == city), "Karnataka")
        documents = []
        if with_kyc:
            documents.append({"type": "AADHAR", "number": self.aadhaar(), "fileUrl": None, "location": None})
            if self.rng.random() < 0.6:
                documents.append({"type": "PAN", "number": self.pan(), "fileUrl": None, "location": None})
        dob = self.fake.date_of_birth(minimum_age=21, maximum_age=60)
        return {
            "id": member_id,
            "phoneNumber": phone,
            "kycStatus": "COMPLETE" if with_kyc else "INCOMPLETE",
            "memberAccount": {"primaryMemberAccountId": member_id, "memberId": member_id, "isPrimary": True,
                              "accType": "INDIVIDUAL", "phoneNumber": phone, "totalDueAmount": None,
                              "walletBalance": None},
            "individualMemberAccount": {
                "type": "INDIVIDUAL", "salutation": "Mr" if gender == "Male" else "Ms", "name": name,
                "gender": gender, "dob": dob.isoformat(), "age": (date.today() - dob).days // 365, "email": email,
                "altPhoneNumber": [], "relation": "Father", "relationName": self.fake.name_male(),
                "baseBranch": branch,
                "address": [{"type": "PERMANENT", "doorNo": str(self.rng.randint(1, 300)),
                             "address": self.fake.street_address(), "landmark": None, "city": city,
                             "pincode": str(pin), "district": city, "state": state, "country": "India"}],
                "occupation": {"type": "SALARIED" if employee else self.rng.choice(["SALARIED", "BUSINESS", "OTHERS"]),
                               "annualIncome": None, "employeeDetails": None, "businessDetails": None,
                               "otherDetails": None},
                "document": documents,
                "jointMemberAccounts": None, "companyMemberAccounts": None, "bankDetailsList": [],
            },
            "type": "EMPLOYEE" if employee else "MEMBER",
            "roles": [{"role": "E"}] if employee else [{"role": "M"}],
            "employeeId": None,
        }

    def _add_member(self, doc: dict, created: datetime) -> None:
        ind = doc["individualMemberAccount"]
        aadhaar = next((d["number"] for d in ind["document"] if d["type"] in ("AADHAR", "AADHAAR")), None)
        pan = next((d["number"] for d in ind["document"] if d["type"] == "PAN"), None)
        self.db.add(MemberReference(
            sandbox_id=SB, id=self.next("member"), member_id=doc["id"], phone_number=doc["phoneNumber"],
            name=ind["name"], aadhaar_number=aadhaar, pan_number=pan, email=ind["email"],
            occupation=ind["occupation"]["type"], salutation=ind["salutation"], gender=ind["gender"],
            dob=datetime.combine(date.fromisoformat(ind["dob"]), time.min, tzinfo=timezone.utc),
            base_branch=ind["baseBranch"], address=ind["address"][0]["address"], kyc_status=doc["kycStatus"],
            member_type=doc["type"], document=doc, last_modified_by=SYSTEM, last_modified_on=created))

    def _employee(self, code: str, email: str, name: str, gender: str, dept: tuple, role: str, branch: str,
                  route: str, joining: date, status: str = "ACTIVE") -> Employee:
        member_id = str(uuid.UUID(int=self.rng.getrandbits(128)))
        phone = self.phone("90001")
        created = datetime.combine(joining, time(9, 0), tzinfo=timezone.utc)
        self._add_member(self._member_doc(member_id, phone, name, gender, email, True, branch, True), created)
        department, sub, designation, level = dept
        emp = Employee(
            sandbox_id=SB, id=self.next("employee"), employee_id=code, email_id=email, joining_date=joining,
            roles_and_permission=role, department=department, sub_department=sub, designation=designation,
            designation_level=level, member_id=member_id, employee_status=status,
            employee_type={"KCEM": "Full Time", "KCEP": "Part Time", "KCAD": "Agent"}[code[:4]],
            working_branch_id=str(self.branches[branch].id), hierarchy_route=route,
            bank_name="Practice Bank", ifsc="PRAC0000001", bank_acc_no="".join(str(self.rng.randint(0, 9)) for _ in range(12)),
            is_resigned=False, last_modified_by=SYSTEM, last_modified_on=created,
            email_unique_code=str(uuid.UUID(int=self.rng.getrandbits(128))), email_code_timestamp=created)
        self.db.add(emp)
        self.db.add(EmployeeExecution(sandbox_id=SB, id=self.next("exec"), employee_id=emp.id, department=department,
                                      sub_department=sub, branch_id=self.branches[branch].id, branch_name=branch,
                                      hierarchy_route_code=route, exe_minimum_target=self.rng.choice([20, 30, 40]),
                                      last_modified_on=created))
        self.db.add(SandboxAdminUser(sandbox_id=SB, id=self.next("adminuser"), user_name=email, member_id=member_id,
                                     employee_id=code, last_modified_on=created))
        self.employees.append(emp)
        return emp

    def employees_and_members(self) -> None:
        tele = ("Operations", "Tele Calling", "Tele Caller", "L1")
        for index, (user, _troles, role, dept, display) in enumerate(data.LOGINS, start=1):
            branch = "MYSURU" if user != "admin" else data.COMPANY_OPERATION_NAME
            if branch not in self.branches:
                branch = "MYSURU"
            route = self.routes[branch][0] if branch in self.routes else None
            emp = self._employee(f"KCEM{index:04d}", user, display, self.rng.choice(["Male", "Female"]), dept, role,
                                 branch, route, date(2024, 4, 1) + timedelta(days=index))
            self.login_employees[user] = emp
        # The supervisor supervises Zone 1 (all its branches).
        sup = self.login_employees["supervisor"]
        self.db.add(EmployeeSupervision(sandbox_id=SB, id=self.next("sup"), employee_id=sup.id, department="Operations",
                                        sub_department="Tele Calling", hierarchy_level="Zone", hierarchy_value="Zone 1",
                                        minimum_target=100, last_modified_on=self.now))
        all_branches = [b for b in self.branches if b in self.routes and self.branches[b].sub_zone]
        prefixes = ["KCEM"] * 30 + ["KCEP"] * 6 + ["KCAD"] * 4
        counters = {"KCEM": 100, "KCEP": 100, "KCAD": 100}
        designations = [(dep, sub, d, lvl) for dep, subs in data.DEPARTMENTS.items() for sub, ds in subs.items()
                        for d, lvl in ds]
        for i, prefix in enumerate(prefixes):
            counters[prefix] += 1
            gender = self.rng.choice(["Male", "Female"])
            name = self.fake.name_male() if gender == "Male" else self.fake.name_female()
            local = name.lower().replace(" ", ".").replace("'", "")[:20] + str(counters[prefix])
            branch = all_branches[i % len(all_branches)]
            route = self.rng.choice(self.routes[branch])
            dept = tele if i % 3 == 0 else self.rng.choice(designations)
            status = "ACTIVE" if i not in (7, 19) else ("RESIGNED" if i == 7 else "LOCKED")
            emp = self._employee(f"{prefix}{counters[prefix]:04d}", local, name, gender, dept, "Default", branch, route,
                                 date(2023, 1, 1) + timedelta(days=self.rng.randint(0, 600)), status)
            if dept[2] in ("Branch Manager", "Cluster Manager", "Zonal Manager"):
                level, value = {"Branch Manager": ("Branch", branch),
                                "Cluster Manager": ("Subzone", self.branches[branch].sub_zone),
                                "Zonal Manager": ("Zone", self.branches[branch].zone)}[dept[2]]
                self.db.add(EmployeeSupervision(sandbox_id=SB, id=self.next("sup"), employee_id=emp.id,
                                                department=dept[0], sub_department=dept[1], hierarchy_level=level,
                                                hierarchy_value=value, minimum_target=50, last_modified_on=self.now))

        # Top of the org chart (ASSUMPTION A-111): the admin login heads the nation, and one manager per state
        # supervises that state, so the Organization hierarchy screen has data at every level.
        admin_emp = self.login_employees["admin"]
        self.db.add(EmployeeSupervision(sandbox_id=SB, id=self.next("sup"), employee_id=admin_emp.id,
                                        department="Management", sub_department="Zonal Office", hierarchy_level="Nation",
                                        hierarchy_value="India", minimum_target=500, last_modified_on=self.now))
        for state in data.ORG:
            head = next((e for e in self.employees if e.department == "Management" and e.employee_status == "ACTIVE"
                         and self.branches.get(self._branch_of(e)) is not None
                         and self.branches[self._branch_of(e)].state == state), None)
            if head is not None:
                self.db.add(EmployeeSupervision(sandbox_id=SB, id=self.next("sup"), employee_id=head.id,
                                                department=head.department, sub_department=head.sub_department,
                                                hierarchy_level="State", hierarchy_value=state, minimum_target=200,
                                                last_modified_on=self.now))

    def _branch_of(self, emp: Employee) -> str | None:
        return next((code for code, b in self.branches.items() if str(b.id) == emp.working_branch_id), None)

    def customers(self) -> None:
        branches = [b for b in self.branches if self.branches[b].sub_zone]
        total = 300 - len(self.employees)
        for _ in range(total):
            gender = self.rng.choice(["Male", "Female"])
            name = self.fake.name_male() if gender == "Male" else self.fake.name_female()
            member_id = str(uuid.UUID(int=self.rng.getrandbits(128)))
            email = name.lower().replace(" ", ".") + "@example.com" if self.rng.random() < 0.6 else None
            created = self.now - timedelta(days=self.rng.randint(1, 365))
            doc = self._member_doc(member_id, self.phone("90002"), name, gender, email, False,
                                   self.rng.choice(branches), self.rng.random() < 0.7)
            self._add_member(doc, created)

    # ------------------------------------------------------------------ campaigns and leads
    def campaigns(self) -> None:
        db = self.db
        sup = self.login_employees["supervisor"]
        trainees = [self.login_employees[f"trainee{i}"] for i in range(1, 6)]
        tele_others = [e for e in self.employees if e.designation == "Tele Caller" and e.employee_id.startswith("KCEM01")
                       and e.employee_status == "ACTIVE"][:4]
        lead_counts = [70, 50, 30]
        for (name, category, priority, days_ago), count in zip(data.CAMPAIGNS, lead_counts):
            cid = self.next("campaign")
            created = self.now - timedelta(days=days_ago)
            db.add(Campaign(sandbox_id=SB, id=cid, name=name, category=category, priority=priority,
                            campaign_date=created.date(), logo_url=None, created_by=sup.employee_id,
                            updated_by=sup.employee_id, created_at=created, updated_at=created))
            for n in range(count):
                lid = self.next("lead")
                gender = self.rng.choice(["Male", "Female"])
                lname = self.fake.name_male() if gender == "Male" else self.fake.name_female()
                lcreated = created + timedelta(days=self.rng.randint(0, max(days_ago - 1, 0)),
                                               hours=self.rng.randint(0, 9))
                if lcreated > self.now:
                    lcreated = self.now - timedelta(hours=1)
                db.add(Lead(sandbox_id=SB, id=lid, name=lname, phone=self.phone("80000"),
                            email=(lname.lower().replace(" ", ".") + "@example.com") if self.rng.random() < 0.5 else None,
                            address=self.fake.city() + ", " + self.rng.choice(["Karnataka", "Tamil Nadu"]),
                            product=self.rng.choice(data.PRODUCTS), created_by=sup.employee_id,
                            updated_by=sup.employee_id, created_at=lcreated, updated_at=lcreated))
                status, substatus, assignee = self._lead_plan(cid, n, trainees, tele_others)
                assigned_at = lcreated + timedelta(hours=2) if assignee else None
                db.add(CampaignLead(sandbox_id=SB, campaign_id=cid, lead_id=lid, status=status, substatus=substatus,
                                    assigned_employee_id=assignee.id if assignee else None, assigned_at=assigned_at,
                                    created_by=sup.employee_id, updated_by=sup.employee_id, created_at=lcreated,
                                    updated_at=assigned_at or lcreated))
                if assignee:
                    db.add(LeadAssignmentHistory(sandbox_id=SB, id=self.next("history"), lead_id=lid, campaign_id=cid,
                                                 from_employee_id=None, to_employee_id=assignee.id,
                                                 assigned_by_user_id=sup.employee_id, assigned_at=assigned_at,
                                                 reason="Initial Assignment", old_status="UNALLOCATED",
                                                 new_status="ACTIVE"))
                    if status != "ACTIVE":
                        db.add(LeadAssignmentHistory(sandbox_id=SB, id=self.next("history"), lead_id=lid,
                                                     campaign_id=cid, from_employee_id=assignee.id,
                                                     to_employee_id=assignee.id, assigned_by_user_id=sup.employee_id,
                                                     assigned_at=assigned_at + timedelta(days=1),
                                                     reason=f"Status changed from ACTIVE to {status}",
                                                     old_status="ACTIVE", new_status=status))

    def _lead_plan(self, cid: int, n: int, trainees: list[Employee], others: list[Employee]):
        """Deterministic status plan so every trainee has a queue and every practice task has data."""
        hot = ["HOT", "WARM", "COLD"]
        closed = ["RNR", "NOT_INTERESTED", "NOT_NOW"]
        if cid == 1:
            if n < 30:  # 6 ACTIVE leads per trainee
                return "ACTIVE", hot[n % 3] if n % 2 == 0 else None, trainees[n % 5]
            if n < 35:  # 1 CONVERTED per trainee
                return "CONVERTED", None, trainees[n % 5]
            if n < 45 and others:  # VOID leads held by other tele callers (bulk-move practice)
                return "VOID", closed[n % 3], others[n % len(others)]
            if n < 50 and others:
                return "INACTIVE", closed[n % 3], others[n % len(others)]
            return "UNALLOCATED", None, None
        if cid == 2:
            if n < 15:
                return "ACTIVE", None, trainees[n % 5]
            if n < 20 and others:
                return "ACTIVE", hot[n % 3], others[n % len(others)]
            if n < 24 and others:
                return "CONVERTED", None, others[n % len(others)]
            return "UNALLOCATED", None, None
        return "UNALLOCATED", None, None


def build_template(db: Session) -> TemplateBuilder:
    seed_global(db)
    builder = TemplateBuilder(db)
    builder.build()
    return builder


def login_employee_codes(db: Session) -> dict[str, tuple[str, str]]:
    """user name -> (employee code, member id) in the template sandbox."""
    out = {}
    for emp in db.scalars(select(Employee).where(Employee.sandbox_id == SB)).all():
        if emp.email_id in {u for u, *_ in data.LOGINS}:
            out[emp.email_id] = (emp.employee_id, emp.member_id)
    return out

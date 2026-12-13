"""Seed rows for the simple list/create screens that share the generic ``records`` table.

Each entity name matches a screen in the web app (apps/web/src/pages/generic/entities.ts).
"""
from __future__ import annotations

import random
from datetime import date, timedelta

from faker import Faker
from sqlalchemy.orm import Session

from .. import models as m

# Entities a trainee may create/edit through /api/records/<entity>
ENTITIES = {
    # settings
    "company", "department", "collection_bucket", "document_kyc", "sms_configuration", "roles_permission",
    # operation
    "proxy_form", "request_info", "website_enquiry", "processing_list", "autopay", "agent_transfer",
    # accounts
    "vendor", "bank", "charges", "gst_tds", "cdr", "advisor_paid", "vendor_paid",
    # hr
    "advisor", "employee_camp", "incentive", "holiday", "designation", "dynamic_value", "attendance",
    # legal
    "legal_prospect",
}


def seed_records(db: Session, sid: int, rng: random.Random, fake: Faker, today: date,
                 employees: list[m.Employee], members: list[m.Member]) -> None:
    rows: list[tuple[str, dict]] = []

    def add(entity: str, **data) -> None:
        rows.append((entity, data))

    add("company", name="Kodachadri Chits Pvt Ltd (TRAINING COPY)", short_name="KFT",
        cin="U65992KA2000PTC000000", gstin="29AAAAA0000A1Z5", pan="AAAAA0000A",
        registered_office="No. 1, Training Road, Bengaluru 560022", phone="080-00000000",
        email="info@kcpl-training.test", website="https://example.com", foreman_commission_pct=5, gst_pct=18)
    for d in ["Direct sales", "Digital marketing", "Document collection", "Business development",
              "Sales and collection", "Recovery", "Accounts & admin", "Audit & compliance", "Legal"]:
        add("department", name=d, head=fake.name(), status="Active")
    for name, lo, hi in [("0-30 days", 0, 30), ("31-60 days", 31, 60), ("61-90 days", 61, 90), ("90+ days", 91, 9999)]:
        add("collection_bucket", name=name, from_days=lo, to_days=hi, action="Reminder call" if hi <= 30 else "Field visit")
    for doc, mand in [("Aadhaar card", "Yes"), ("PAN card", "Yes"), ("Voter ID", "No"), ("Passport", "No"),
                      ("Driving licence", "No"), ("Bank statement (6 months)", "Yes"), ("Salary slip", "No")]:
        add("document_kyc", document=doc, mandatory=mand, applies_to="Individual", status="Active")
    for ev, tmpl in [("Receipt generated", "Dear {name}, we received Rs.{amount} for {group}. Receipt {receipt_no}. -KCPL"),
                     ("Auction reminder", "Dear {name}, auction for {group} is on {date}. -KCPL"),
                     ("Due reminder", "Dear {name}, your installment of Rs.{amount} is due on {date}. -KCPL"),
                     ("Prize payment", "Dear {name}, prize amount Rs.{amount} has been released. -KCPL")]:
        add("sms_configuration", event=ev, template=tmpl, sender_id="KCPLTR", status="Active")
    for role, mods in [("Admin", "All modules - full"), ("Supervisor", "CRM full, others view/create/edit"),
                       ("Telecaller", "CRM view/create/edit"), ("Collection agent", "Operation view/create/edit"),
                       ("Operations staff", "Operation full"), ("Accounts staff", "Accounts full")]:
        add("roles_permission", role=role, permissions=mods, users=rng.randint(1, 12), status="Active")

    for i in range(1, 7):
        mem = rng.choice(members)
        add("proxy_form", proxy_no=f"PX-{i:04d}", member=mem.name, member_code=mem.code, proxy_name=fake.name(),
            relation=rng.choice(["Brother", "Spouse", "Friend"]), auction_date=str(today + timedelta(days=rng.randint(1, 20))),
            status=rng.choice(["Pending", "Approved"]))
    for i in range(1, 9):
        mem = rng.choice(members)
        add("request_info", request_no=f"RQ-{i:04d}", member=mem.name, member_code=mem.code,
            request_type=rng.choice(["Account copy", "Address change", "Nominee change", "Statement", "NOC"]),
            requested_on=str(today - timedelta(days=rng.randint(0, 25))), status=rng.choice(["Open", "Closed", "In progress"]))
    for i in range(1, 16):
        add("website_enquiry", name=fake.name(), phone=f"9{rng.randint(100000000, 999999999)}",
            email=f"enq{i}@example.com", plan=rng.choice(["3x30", "4x40", "5x25", "6x40", "9x60"]),
            city=rng.choice(["Bengaluru", "Mysuru", "Shivamogga"]), enquired_on=str(today - timedelta(days=rng.randint(0, 30))),
            status=rng.choice(["New", "Called", "Converted"]))
    for i in range(1, 6):
        add("processing_list", job=rng.choice(["Bulk receipt upload", "Due list generation", "SMS batch", "Ledger posting"]),
            started=str(today - timedelta(days=i)), records=rng.randint(50, 900),
            status=rng.choice(["Completed", "Completed", "Failed", "Running"]))
    for i in range(1, 9):
        mem = rng.choice(members)
        add("autopay", member=mem.name, member_code=mem.code, mandate_ref=f"NACH{rng.randint(10**7, 10**8 - 1)}",
            bank=rng.choice(["SBI", "Canara Bank", "HDFC Bank", "Karnataka Bank"]), debit_day=rng.choice([5, 10, 15]),
            amount=rng.choice([10000, 15000, 20000]), status=rng.choice(["Active", "Active", "Paused"]))

    for i, (vname, cat) in enumerate([("Sri Ganesh Printers", "Printing"), ("Swift Couriers", "Courier"),
                                     ("Bescom", "Electricity"), ("Om Sai Furniture", "Furniture"),
                                     ("NetSpeed Broadband", "Internet"), ("CleanPro Services", "Housekeeping")], start=1):
        add("vendor", vendor_code=f"V-{i:03d}", name=vname, category=cat, gstin=f"29ABCDE{1000 + i}F1Z{i}",
            phone=f"080-{rng.randint(20000000, 29999999)}", status="Active")
    for bank, br, acc in [("State Bank of India", "Yeshwanthpur", "SBI current account"),
                          ("Canara Bank", "Shivamogga", "Canara Bank current account")]:
        add("bank", bank_name=bank, branch=br, account_no=f"XXXXXX{rng.randint(1000, 9999)}", ifsc="TEST0000001",
            ledger=acc, account_type="Current", status="Active")
    for name, amt, typ in [("Late fee", 100, "Per month"), ("Cheque bounce charge", 500, "Per instance"),
                           ("Document charge", 250, "One time"), ("Transfer fee", 1000, "One time")]:
        add("charges", name=name, amount=amt, type=typ, gst_applicable="Yes", status="Active")
    for name, rate, kind in [("GST on foreman commission", 18, "GST"), ("TDS on commission (194H)", 5, "TDS"),
                             ("TDS on rent (194I)", 10, "TDS"), ("TDS on contracts (194C)", 1, "TDS")]:
        add("gst_tds", name=name, rate_pct=rate, kind=kind, status="Active")
    for i in range(1, 9):
        add("cdr", cheque_no=f"{rng.randint(100000, 999999)}", member=rng.choice(members).name,
            bank=rng.choice(["SBI", "Canara Bank", "HDFC Bank"]), amount=rng.choice([10000, 15000, 20000]),
            deposited_on=str(today - timedelta(days=rng.randint(0, 15))),
            status=rng.choice(["Deposited", "Cleared", "Cleared", "Bounced"]))

    advisors = []
    for i in range(1, 9):
        nm = fake.name()
        advisors.append(nm)
        add("advisor", advisor_code=f"ADV-{i:03d}", name=nm, phone=f"9{rng.randint(100000000, 999999999)}",
            branch=rng.choice(["YPR", "RNR", "SMG", "SGR"]), commission_pct=rng.choice([1, 1.5, 2]), status="Active")
    for i, nm in enumerate(advisors[:5], start=1):
        add("advisor_paid", advisor=nm, period=f"{today.strftime('%b %Y')}", business=rng.randint(3, 15) * 100000,
            commission=rng.randint(3000, 20000), paid_on=str(today - timedelta(days=rng.randint(1, 20))), mode="NEFT")
    for i, vname in enumerate(["Sri Ganesh Printers", "Swift Couriers", "Bescom"], start=1):
        add("vendor_paid", vendor=vname, bill_no=f"B-{rng.randint(1000, 9999)}", amount=rng.randint(2000, 15000),
            paid_on=str(today - timedelta(days=rng.randint(1, 20))), mode=rng.choice(["NEFT", "Cheque"]))
    for i in range(1, 5):
        add("employee_camp", camp_name=f"{rng.choice(['Market', 'Temple fair', 'Apartment', 'Factory'])} camp {i}",
            location=rng.choice(["Malleshwaram", "Vijayanagar", "Sagar town", "Shivamogga bus stand"]),
            date=str(today + timedelta(days=rng.randint(-20, 20))), staff=rng.randint(2, 6), leads=rng.randint(0, 40))
    for e in employees[1:8]:
        add("incentive", employee=e.name, designation=e.designation, month=today.strftime("%b %Y"),
            target=rng.choice([5, 8, 10]), achieved=rng.randint(2, 12), amount=rng.choice([0, 2000, 3500, 5000]))
    for d, nm in [((1, 26), "Republic Day"), ((5, 1), "May Day"), ((8, 15), "Independence Day"),
                  ((10, 2), "Gandhi Jayanti"), ((11, 1), "Kannada Rajyotsava"), ((12, 25), "Christmas")]:
        add("holiday", date=str(date(today.year, *d)), name=nm, type="Public", branches="All")
    for name, level in [("Telecaller", 1), ("DSR executive", 1), ("Collection agent", 1), ("Operations executive", 2),
                        ("Accounts executive", 2), ("Telecalling supervisor", 3), ("Branch manager", 4), ("Zonal manager", 5)]:
        add("designation", name=name, level=level, status="Active")
    for key, val, desc in [("Max call attempts before void", "3", "Dispose lead rule"),
                           ("Inactive after days without progress", "90", "Lead lifecycle"),
                           ("Max leads per allocation", "200", "Allocation"),
                           ("Foreman commission %", "5", "Auction"), ("GST on commission %", "18", "Auction")]:
        add("dynamic_value", key=key, value=val, description=desc)
    for e in employees[:10]:
        add("attendance", employee=e.name, date=str(today), status=rng.choice(["Present", "Present", "Present", "Leave"]))

    for i in range(1, 11):
        mem = rng.choice(members)
        stage = rng.choice(["Notice sent", "Reply awaited", "Suit filed", "Hearing", "Decree", "Settled"])
        add("legal_prospect", case_no=f"LP-{i:04d}", member=mem.name, member_code=mem.code,
            overdue_amount=rng.randint(3, 30) * 10000, overdue_months=rng.randint(3, 12), stage=stage,
            # a court is known only once a suit is filed
            court="-" if stage in ("Notice sent", "Reply awaited") else rng.choice(["City Civil Court, Bengaluru", "JMFC Shivamogga"]),
            next_hearing=str(today + timedelta(days=rng.randint(5, 60))), advocate=fake.name())

    db.add_all([m.Record(sandbox_id=sid, entity=e, data=d) for e, d in rows])

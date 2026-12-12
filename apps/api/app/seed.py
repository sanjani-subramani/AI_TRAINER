"""Seed generator: builds a realistic fake chit-fund company inside one sandbox.

Every sandbox gets the *same* data (fixed random seed) so training tasks can refer to fixed records
such as lead ``L-102``. All names, phones, IDs and amounts are invented (Faker en_IN) - no real data.

Lead code plan (tasks depend on this - change with care):
  L-101..L-120  Active, allocated to the trainee ("You"), fresh (never called)
  L-121..L-130  Active, allocated to the trainee, already in progress with follow-ups
  L-131..L-200  Active, allocated to other telecallers
  L-201..L-250  Un-allocated
  L-251..L-270  Converted
  L-271..L-285  Void (3 failed call attempts)
  L-286..L-300  Inactive
"""
from __future__ import annotations

import random
import threading
from datetime import date, datetime, timedelta

from faker import Faker
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from . import models as m
from .config import settings
from .services.records_seed import seed_records

BRANCHES = [
    # code, name, zone, subzone  (ASSUMPTION: full branch names guessed from the codes seen on the live site)
    ("YPR", "Yeshwanthpur", "KA-Zone 1", "Bengaluru North"),
    ("RNR", "Rajarajeshwari Nagar", "KA-Zone 1", "Bengaluru South"),
    ("RMN", "Ramanagara", "KA-Zone 1", "Bengaluru South"),
    ("SGR", "Sagar", "KA-Zone 2", "Malnad"),
    ("SMG", "Shivamogga", "KA-Zone 2", "Malnad"),
    ("DSH", "Dasarahalli", "KA-Zone 1", "Bengaluru North"),
]
DEPARTMENTS = [
    "Direct sales", "Digital marketing", "Document collection", "Business development",
    "Sales and collection", "Recovery", "Accounts & admin", "Audit & compliance", "Legal",
]
CAMPAIGNS = [
    ("Facebook", "Facebook Diwali savings", "High", "#1877F2"),
    ("DSR", "DSR field enquiries", "High", "#FF4A00"),
    ("WhatsApp", "WhatsApp referral drive", "Medium", "#25D366"),
    ("Instagram", "Instagram reels leads", "Medium", "#C13584"),
    ("Online", "Website chit plan enquiry", "Low", "#072E77"),
    ("Snapchat", "Snapchat youth savers", "Low", "#E6C300"),
]
# ASSUMPTION: "3x30" = chit value 3 lakh, 30 months (= 30 members). Confirm with sir.
SCHEMES = [
    ("3x30", 300000, 30), ("4x40", 400000, 40), ("5x25", 500000, 25),
    ("6x40", 600000, 40), ("9x60", 900000, 60), ("25x50", 2500000, 50),
]
NOT_CONNECTED_REASONS = [
    "Phone switched off", "Out of coverage area", "Busy on another call", "Did not answer",
    "Rejected the call", "Ringing, but no response", "Wrong number / Number not in service",
    "Customer unavailable / not near phone", "Called outside working hours", "Do Not Disturb (DND) activated",
]

ROLE_DESIGNATION = {
    "telecaller": ("Telecaller", "Digital marketing"),
    "dsr": ("DSR executive", "Direct sales"),
    "collection_agent": ("Collection agent", "Sales and collection"),
    "operations": ("Operations executive", "Document collection"),
    "accounts": ("Accounts executive", "Accounts & admin"),
    "supervisor": ("Telecalling supervisor", "Digital marketing"),
    "admin": ("Branch manager", "Accounts & admin"),
}

BUSINESS_TABLES = [
    m.Record, m.Voucher, m.Ledger, m.PaymentVoucher, m.MinuteForm, m.Guarantor, m.Bid, m.Auction,
    m.Receipt, m.Due, m.Enrollment, m.Member, m.ChitGroup, m.Scheme, m.LeadActivity, m.Lead,
    m.Campaign, m.Employee, m.Branch,
]


def phone(rng: random.Random) -> str:
    return f"{rng.choice('6789')}{rng.randint(100000000, 999999999)}"


def fake_pan(rng: random.Random) -> str:
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    return "".join(rng.choice(letters) for _ in range(5)) + f"{rng.randint(1000, 9999)}" + rng.choice(letters)


def masked_aadhaar(rng: random.Random) -> str:
    return f"XXXX-XXXX-{rng.randint(1000, 9999)}"


def wipe_sandbox(db: Session, sandbox_id: int) -> None:
    for table in BUSINESS_TABLES:
        db.execute(delete(table).where(table.sandbox_id == sandbox_id))


_LOCK = threading.Lock()


def ensure_sandbox(db: Session, user: m.User) -> m.Sandbox:
    """Create + seed the user's sandbox once. The lock stops two first requests seeding twice."""
    with _LOCK:
        db.expire_all()
        return _ensure_sandbox(db, user)


def _ensure_sandbox(db: Session, user: m.User) -> m.Sandbox:
    sb = db.scalar(select(m.Sandbox).where(m.Sandbox.user_id == user.id))
    if sb is None:
        sb = m.Sandbox(user_id=user.id)
        db.add(sb)
        db.flush()
    if sb.seeded_at is None:
        seed_sandbox(db, sb.id, user)
        sb.seeded_at = datetime.now()
    db.commit()
    return sb


def reset_sandbox(db: Session, user: m.User) -> m.Sandbox:
    with _LOCK:
        return _reset_sandbox(db, user)


def _reset_sandbox(db: Session, user: m.User) -> m.Sandbox:
    sb = db.scalar(select(m.Sandbox).where(m.Sandbox.user_id == user.id))
    if sb is None:
        return _ensure_sandbox(db, user)
    wipe_sandbox(db, sb.id)
    seed_sandbox(db, sb.id, user)
    sb.seeded_at = datetime.now()
    sb.reset_count += 1
    db.commit()
    return sb


def seed_sandbox(db: Session, sid: int, user: m.User) -> None:  # noqa: PLR0915 - one long, readable recipe
    rng = random.Random(settings.seed)
    fake = Faker("en_IN")
    fake.seed_instance(settings.seed)
    today = date.today()

    # ---------------------------------------------------------------- organisation
    for code, name, zone, subzone in BRANCHES:
        db.add(m.Branch(sandbox_id=sid, code=code, name=name, zone=zone, subzone=subzone,
                        routes=[f"{code}-R{i}" for i in range(1, 4)],
                        address=f"{fake.building_number()}, {fake.street_name()}, {name}",
                        phone=f"080-{rng.randint(20000000, 29999999)}"))

    employees: list[m.Employee] = []
    designation, department = ROLE_DESIGNATION.get(user.role, ("Telecaller", "Digital marketing"))
    me = m.Employee(sandbox_id=sid, code="EMP-001", name=f"{user.full_name} (You)", phone=phone(rng),
                    email=f"{user.username}@kcpl-training.test", designation=designation, department=department,
                    branch_code=user.branch_code or "YPR", zone="KA-Zone 1", subzone="Bengaluru North",
                    route=f"{user.branch_code or 'YPR'}-R1", joined_on=today - timedelta(days=3), is_self=True)
    employees.append(me)
    staff_plan = ([("Telecaller", "Digital marketing")] * 7 + [("DSR executive", "Direct sales")] * 4
                  + [("Collection agent", "Sales and collection")] * 4 + [("Accounts executive", "Accounts & admin")]
                  + [("Branch manager", "Business development")] * 2)
    for i, (desig, dept) in enumerate(staff_plan, start=2):
        code, _bname, zone, subzone = BRANCHES[i % len(BRANCHES)]
        employees.append(m.Employee(
            sandbox_id=sid, code=f"EMP-{i:03d}", name=fake.name(), phone=phone(rng),
            email=f"emp{i:03d}@kcpl-training.test", designation=desig, department=dept, branch_code=code,
            zone=zone, subzone=subzone, route=f"{code}-R{rng.randint(1, 3)}",
            joined_on=today - timedelta(days=rng.randint(60, 1500))))
    db.add_all(employees)
    db.flush()
    telecallers = [e for e in employees if e.designation in ("Telecaller", "DSR executive") and not e.is_self]
    agents = [e for e in employees if e.designation == "Collection agent"]

    # ---------------------------------------------------------------- campaigns + leads
    campaigns = []
    for i, (cat, name, prio, color) in enumerate(CAMPAIGNS, start=1):
        c = m.Campaign(sandbox_id=sid, code=f"CMP-{i:03d}", name=name, category=cat, priority=prio,
                       created_date=today - timedelta(days=60 - i * 7), logo_color=color,
                       description=f"{cat} campaign for chit savings plans")
        campaigns.append(c)
    db.add_all(campaigns)
    db.flush()

    products = [s[0] for s in SCHEMES[:5]]
    leads: list[m.Lead] = []
    for n in range(101, 301):
        camp = campaigns[(n - 101) % len(campaigns)]
        code, bname, _z, _s = BRANCHES[rng.randrange(len(BRANCHES))]
        lead = m.Lead(
            sandbox_id=sid, code=f"L-{n}", campaign_id=camp.id, name=fake.name(), phone=phone(rng),
            email=f"lead{n}@example.com", address=f"{fake.building_number()}, {fake.street_name()}",
            city=rng.choice(["Bengaluru", "Shivamogga", "Ramanagara", "Sagar", "Tumakuru", "Mysuru"]),
            product=rng.choice(products), initiator=rng.choice(["Self", "Referral", "Walk-in", camp.category]),
            wing=rng.choice(DEPARTMENTS[:5]), branch_code=code,
            created_at=datetime.combine(today - timedelta(days=rng.randint(1, 45)), datetime.min.time())
            + timedelta(hours=rng.randint(9, 18)),
        )
        if n <= 130:
            lead.status, lead.allocated_to = "active", me.id
            lead.assigned_date = today - timedelta(days=rng.randint(0, 3))
            if n > 120:
                lead.stage = "in_progress"
                lead.tag = rng.choice(["Hot", "Warm", "Cold"])
                lead.next_followup_date = today + timedelta(days=rng.randint(-2, 5))
                lead.remarks = "Asked to call back with scheme details"
        elif n <= 200:
            lead.status, lead.allocated_to = "active", rng.choice(telecallers).id
            lead.assigned_date = today - timedelta(days=rng.randint(0, 20))
            if rng.random() < 0.55:
                lead.stage, lead.tag = "in_progress", rng.choice(["Hot", "Warm", "Cold", "Other"])
                lead.next_followup_date = today + timedelta(days=rng.randint(-3, 7))
        elif n <= 250:
            lead.status = "unallocated"
        elif n <= 270:
            lead.status, lead.stage, lead.allocated_to = "converted", "converted", rng.choice(telecallers).id
            lead.converted_scheme = lead.product
            lead.assigned_date = today - timedelta(days=rng.randint(5, 40))
        elif n <= 285:
            lead.status, lead.allocated_to, lead.failed_attempts = "void", rng.choice(telecallers).id, 3
            lead.assigned_date = today - timedelta(days=rng.randint(5, 40))
        else:
            lead.status, lead.allocated_to = "inactive", rng.choice(telecallers).id
            lead.stage, lead.tag = "in_progress", "Cold"
            lead.assigned_date = today - timedelta(days=rng.randint(95, 140))
        leads.append(lead)
    db.add_all(leads)
    db.flush()

    acts: list[m.LeadActivity] = []
    by_id = {e.id: e for e in employees}
    for lead in leads:
        acts.append(m.LeadActivity(sandbox_id=sid, lead_id=lead.id, kind="status", text="Lead created",
                                   created_by="System", created_at=lead.created_at))
        if lead.allocated_to and lead.assigned_date:
            who = by_id[lead.allocated_to].name
            acts.append(m.LeadActivity(sandbox_id=sid, lead_id=lead.id, kind="allocation",
                                       text=f"Allocated to {who}", created_by="Supervisor",
                                       created_at=datetime.combine(lead.assigned_date, datetime.min.time())
                                       + timedelta(hours=10)))
        if lead.status == "void":
            for k in range(3):
                reason = rng.choice(NOT_CONNECTED_REASONS)
                acts.append(m.LeadActivity(
                    sandbox_id=sid, lead_id=lead.id, kind="disposition", text=f"Not connected - {reason}",
                    data={"connected": False, "reason": reason, "attempt": k + 1},
                    created_by=by_id[lead.allocated_to].name, employee_id=lead.allocated_to,
                    created_at=lead.created_at + timedelta(days=k + 1)))
        if lead.stage in ("in_progress", "converted"):
            dur = rng.randint(60, 420)
            when = lead.created_at + timedelta(days=1, hours=1)
            acts.append(m.LeadActivity(sandbox_id=sid, lead_id=lead.id, kind="call", text="Outgoing call",
                                       duration_sec=dur, data={"recording": True},
                                       created_by=by_id[lead.allocated_to].name, employee_id=lead.allocated_to,
                                       created_at=when))
            stage_txt = "Converted" if lead.stage == "converted" else f"In progress - {lead.tag}"
            acts.append(m.LeadActivity(sandbox_id=sid, lead_id=lead.id, kind="disposition",
                                       text=f"Connected - {stage_txt}",
                                       data={"connected": True, "stage": lead.stage, "tag": lead.tag,
                                             "scheme": lead.converted_scheme},
                                       created_by=by_id[lead.allocated_to].name, employee_id=lead.allocated_to,
                                       created_at=when + timedelta(seconds=dur)))
            lead.last_activity_at = when + timedelta(seconds=dur)
    db.add_all(acts)

    # ---------------------------------------------------------------- schemes, groups, members
    schemes = []
    for code, value, months in SCHEMES:
        schemes.append(m.Scheme(
            sandbox_id=sid, code=code, name=f"{value // 100000} Lakh / {months} months", chit_value=value,
            duration_months=months, members_count=months, installment=round(value / months, 2),
            audit_status=rng.choice(["verified", "verified", "pending"])))
    db.add_all(schemes)
    db.flush()

    groups: list[m.ChitGroup] = []
    plan = [(0, 2), (1, 1), (2, 2), (3, 1), (4, 1), (5, 1)]
    gnum = 1
    for idx, count in plan:
        s = schemes[idx]
        for k in range(count):
            cur = rng.randint(3, min(12, s.duration_months - 2))
            start = (today.replace(day=1) - timedelta(days=30 * (cur - 1))).replace(day=1)
            groups.append(m.ChitGroup(
                sandbox_id=sid, code=f"KC{s.code.upper()}-{gnum:02d}", scheme_id=s.id,
                branch_code=BRANCHES[gnum % len(BRANCHES)][0], start_date=start, auction_day=10 + k * 5,
                current_month=cur, status="running", pso_number=f"PSO/{today.year}/{1000 + gnum}"))
            gnum += 1
    # one group still forming (no auctions yet) - used by the "enrol a member" task
    groups.append(m.ChitGroup(sandbox_id=sid, code=f"KC3X30-{gnum:02d}", scheme_id=schemes[0].id,
                              branch_code="YPR", start_date=today.replace(day=1) + timedelta(days=32),
                              auction_day=15, current_month=0, status="forming", pso_number=""))
    db.add_all(groups)
    db.flush()
    scheme_by_id = {s.id: s for s in schemes}

    members: list[m.Member] = []
    for i in range(1, 181):
        mtype = "individual" if i % 12 else ("joint" if i % 24 else "company")
        name = fake.name() if mtype != "company" else f"{fake.last_name()} {rng.choice(['Traders', 'Enterprises', 'Agencies'])}"
        members.append(m.Member(
            sandbox_id=sid, code=f"M-{1000 + i}", member_type=mtype,
            company_type=rng.choice(["proprietorship", "partnership", "others"]) if mtype == "company" else None,
            name=name, joint_name=fake.name() if mtype == "joint" else None, phone=phone(rng),
            email=f"member{1000 + i}@example.com", dob=date(rng.randint(1965, 2000), rng.randint(1, 12), rng.randint(1, 28)),
            gender=rng.choice(["Male", "Female"]), address=f"{fake.building_number()}, {fake.street_name()}",
            city=rng.choice(["Bengaluru", "Shivamogga", "Ramanagara", "Sagar", "Mysuru"]),
            pincode=f"5{rng.randint(60000, 77999)}", aadhaar=masked_aadhaar(rng), pan=fake_pan(rng),
            occupation=rng.choice(["Employee", "Business", "Other"]), employer=fake.company(),
            monthly_income=rng.choice([25000, 35000, 50000, 75000, 120000]), nominee_name=fake.name(),
            nominee_relation=rng.choice(["Spouse", "Son", "Daughter", "Father", "Mother"]), nominee_phone=phone(rng),
            kyc_status="verified" if rng.random() < 0.85 else "pending",
            branch_code=BRANCHES[i % len(BRANCHES)][0],
            created_at=datetime.combine(today - timedelta(days=rng.randint(30, 400)), datetime.min.time())))
    db.add_all(members)
    db.flush()

    enrollments: list[m.Enrollment] = []
    member_cycle = 0
    for g in groups:
        s = scheme_by_id[g.scheme_id]
        fill = 0.9 if g.status == "running" else 0.5
        for t in range(1, s.members_count + 1):
            e = m.Enrollment(sandbox_id=sid, group_id=g.id, ticket_no=t, agent_id=rng.choice(agents).id, status="Vacant")
            if rng.random() < fill:
                e.member_id = members[member_cycle % len(members)].id
                member_cycle += 1
                e.status = "NPS"
                e.enrolled_date = g.start_date - timedelta(days=rng.randint(1, 20))
                e.agreement_status = rng.choice(["signed", "signed", "signed", "pending", "revise"])
            enrollments.append(e)
    db.add_all(enrollments)
    db.flush()
    ens_by_group: dict[int, list[m.Enrollment]] = {}
    for e in enrollments:
        ens_by_group.setdefault(e.group_id, []).append(e)

    # ---------------------------------------------------------------- auctions, dues, receipts
    dues: list[m.Due] = []
    receipts: list[m.Receipt] = []
    auctions: list[m.Auction] = []
    bids: list[m.Bid] = []
    rno = 1
    monthly_collection: dict[tuple[int, int], float] = {}
    for g in groups:
        if g.status != "running":
            continue
        s = scheme_by_id[g.scheme_id]
        filled = [e for e in ens_by_group[g.id] if e.member_id]
        dividend_by_month: dict[int, float] = {}
        unprized = list(filled)
        for month in range(1, g.current_month + 1):
            adate = _month_date(g.start_date, month, g.auction_day)
            if month == 1:
                # ASSUMPTION: month 1 is taken by the foreman (company) without bidding.
                auctions.append(m.Auction(sandbox_id=sid, group_id=g.id, month_no=1, auction_date=adate,
                                          kind="foreman", status="completed", min_bid=0, winning_bid=0,
                                          prize_amount=s.chit_value))
                dividend_by_month[1] = 0
                continue
            if month == g.current_month:
                auctions.append(m.Auction(sandbox_id=sid, group_id=g.id, month_no=month, auction_date=adate,
                                          status="scheduled", min_bid=s.chit_value * s.min_bid_pct / 100))
                continue
            bid_pct = rng.uniform(max(s.min_bid_pct, 30 - month * 1.5), 38)
            winning = round(s.chit_value * bid_pct / 100, -2)
            commission = s.chit_value * s.foreman_commission_pct / 100
            gst = round(commission * s.gst_pct / 100, 2)
            dividend = round((winning - commission) / s.members_count, 2)
            dividend_by_month[month] = dividend
            winner = unprized.pop(rng.randrange(len(unprized))) if unprized else None
            a = m.Auction(sandbox_id=sid, group_id=g.id, month_no=month, auction_date=adate, status="completed",
                          min_bid=s.chit_value * s.min_bid_pct / 100, winning_bid=winning,
                          winner_enrollment_id=winner.id if winner else None, foreman_commission=commission,
                          gst_on_commission=gst, dividend_per_member=dividend,
                          prize_amount=s.chit_value - winning)
            auctions.append(a)
            if winner:
                winner.prized_month = month
                winner.prize_amount = s.chit_value - winning
                recent = month >= g.current_month - 2
                winner.status = "SB" if recent else rng.choice(["Prized subscriber", "Prized subscriber", "APS"])
                winner.payable_released = not recent
            a._bidders = [winner] + rng.sample(unprized, min(3, len(unprized))) if winner else []  # type: ignore[attr-defined]
        # dues + receipts
        for e in filled:
            for month in range(1, g.current_month + 1):
                ddate = _month_date(g.start_date, month, 5)
                div = dividend_by_month.get(month - 1, 0) if month > 1 else 0
                amount = round(s.installment - div, 2)
                d = m.Due(sandbox_id=sid, enrollment_id=e.id, month_no=month, due_date=ddate, amount=amount,
                          dividend=div, status="pending", paid_amount=0)
                late_payer = (e.id % 9 == 0)
                if month < g.current_month and not (late_payer and month >= g.current_month - 2):
                    d.paid_amount, d.status = amount, "paid"
                    rdate = ddate + timedelta(days=rng.randint(0, 8))
                    receipts.append(m.Receipt(
                        sandbox_id=sid, receipt_no=f"RC-{rno:06d}", enrollment_id=e.id, member_id=e.member_id,
                        amount=amount, mode=rng.choice(["cash", "upi", "upi", "neft_rtgs", "cheque", "nach"]),
                        reference=f"TXN{rng.randint(10**9, 10**10 - 1)}", receipt_date=rdate,
                        collected_by=e.agent_id, settled=True,
                        settled_at=datetime.combine(rdate, datetime.min.time()) + timedelta(hours=18),
                        created_at=datetime.combine(rdate, datetime.min.time()) + timedelta(hours=11)))
                    rno += 1
                    key = (rdate.year, rdate.month)
                    monthly_collection[key] = monthly_collection.get(key, 0) + amount
                dues.append(d)
    # today's unsettled collections (for the Unsettle report and the "settle" task)
    current_dues = [d for d in dues if d.status == "pending"]
    for d in current_dues[:12]:
        e = next(x for x in enrollments if x.id == d.enrollment_id)
        d.paid_amount, d.status = d.amount, "paid"
        receipts.append(m.Receipt(sandbox_id=sid, receipt_no=f"RC-{rno:06d}", enrollment_id=e.id,
                                  member_id=e.member_id, amount=d.amount, mode=rng.choice(["cash", "upi"]),
                                  reference="", receipt_date=today, collected_by=e.agent_id, settled=False,
                                  created_at=datetime.combine(today, datetime.min.time()) + timedelta(hours=10)))
        rno += 1
    db.add_all(dues)
    db.add_all(receipts)
    db.add_all(auctions)
    db.flush()
    for a in auctions:
        for k, bidder in enumerate(getattr(a, "_bidders", []) or []):
            if bidder is None:
                continue
            amt = a.winning_bid if k == 0 else round((a.winning_bid or 0) - rng.randint(1, 5) * 1000, -2)
            bids.append(m.Bid(sandbox_id=sid, auction_id=a.id, enrollment_id=bidder.id, amount=amt,
                              created_at=datetime.combine(a.auction_date, datetime.min.time()) + timedelta(hours=11, minutes=k)))
    db.add_all(bids)

    # a few special statuses so every status in the glossary exists
    statusable = [e for e in enrollments if e.status == "NPS"]
    rng.shuffle(statusable)
    for status, count in [("SF", 3), ("Terminated", 2), ("Transferred", 2), ("Cancelled", 2), ("ASB", 3)]:
        for _ in range(count):
            if statusable:
                statusable.pop().status = status

    # ---------------------------------------------------------------- guarantors + vouchers
    sb_tickets = [e for e in enrollments if e.status in ("SB", "ASB")]
    for k, e in enumerate(sb_tickets):
        st = ["pending", "approved", "secondary_approved"][k % 3]
        db.add(m.Guarantor(sandbox_id=sid, enrollment_id=e.id, name=fake.name(), phone=phone(rng),
                           surety_type=rng.choice(["personal", "government", "private", "asset", "itr"]),
                           details={"employer": fake.company(), "monthly_income": rng.choice([40000, 60000, 90000])},
                           status=st, approved_by="Document admin" if st != "pending" else ""))
    vno = 1
    member_by_id = {x.id: x for x in members}
    for e in enrollments:
        if e.status in ("Prized subscriber", "APS") and e.prize_amount:
            db.add(m.PaymentVoucher(sandbox_id=sid, voucher_no=f"PV-SB-{vno:05d}", kind="SB", enrollment_id=e.id,
                                    payee=member_by_id[e.member_id].name, purpose="Prize amount payment",
                                    gross_amount=e.prize_amount, deductions=0, net_amount=e.prize_amount,
                                    status="paid", reference=f"UTR{rng.randint(10**9, 10**10 - 1)}",
                                    paid_at=datetime.now() - timedelta(days=rng.randint(20, 200))))
            vno += 1
        elif e.status == "ASB" and e.member_id:
            amt = e.prize_amount or 250000
            db.add(m.PaymentVoucher(sandbox_id=sid, voucher_no=f"PV-SB-{vno:05d}", kind="SB", enrollment_id=e.id,
                                    payee=member_by_id[e.member_id].name, purpose="Prize amount payment",
                                    gross_amount=amt, deductions=0, net_amount=amt, status="pending"))
            vno += 1
    for k in range(4):
        e = rng.choice([x for x in enrollments if x.member_id])
        amt = rng.choice([5000, 10000, 15000])
        db.add(m.PaymentVoucher(sandbox_id=sid, voucher_no=f"PV-RP-{k + 1:05d}", kind="REPAYMENT", enrollment_id=e.id,
                                payee=member_by_id[e.member_id].name, purpose="Excess amount refund",
                                gross_amount=amt, net_amount=amt, status="paid" if k < 2 else "pending",
                                paid_at=datetime.now() - timedelta(days=5) if k < 2 else None))
    for k, (payee, purpose, amt) in enumerate([("Sri Ganesh Printers", "Receipt book printing", 12500),
                                               ("Bescom", "Electricity bill", 8400),
                                               ("Swift Couriers", "Courier charges", 2300)]):
        db.add(m.PaymentVoucher(sandbox_id=sid, voucher_no=f"PV-OT-{k + 1:05d}", kind="OTHER", payee=payee,
                                purpose=purpose, gross_amount=amt, net_amount=amt,
                                status="paid" if k else "pending",
                                paid_at=datetime.now() - timedelta(days=3) if k else None))

    _seed_accounts(db, sid, rng, today, monthly_collection, auctions)
    seed_records(db, sid, rng, fake, today, employees, members)
    db.flush()


def _month_date(start: date, month: int, day: int) -> date:
    y, mth = start.year, start.month + month - 1
    y += (mth - 1) // 12
    mth = (mth - 1) % 12 + 1
    return date(y, mth, min(day, 28))


LEDGERS = [
    ("Cash in hand", "Assets", "Cash-in-hand", 150000),
    ("Petty cash", "Assets", "Cash-in-hand", 20000),
    ("Cheque in hand", "Assets", "Cash-in-hand", 0),
    ("SBI current account", "Assets", "Bank accounts", 2500000),
    ("Canara Bank current account", "Assets", "Bank accounts", 1200000),
    ("Fixed deposits", "Assets", "Investments", 1000000),
    ("Furniture and fixtures", "Assets", "Fixed assets", 350000),
    ("Computers", "Assets", "Fixed assets", 220000),
    ("GST input credit", "Assets", "Duties and taxes", 0),
    ("Share capital", "Equity", "Capital account", -5000000),
    ("Subscription received (chit groups)", "Liabilities", "Chit liabilities", 0),
    ("Prize money payable", "Liabilities", "Chit liabilities", 0),
    ("GST output payable", "Liabilities", "Duties and taxes", 0),
    ("TDS payable", "Liabilities", "Duties and taxes", 0),
    ("Sundry creditors", "Liabilities", "Current liabilities", -40000),
    ("Foreman commission", "Income", "Direct income", 0),
    ("Interest on FD", "Income", "Indirect income", 0),
    ("Late fee / penalty", "Income", "Indirect income", 0),
    ("Salaries", "Expenses", "Indirect expenses", 0),
    ("Office rent", "Expenses", "Indirect expenses", 0),
    ("Electricity", "Expenses", "Indirect expenses", 0),
    ("Printing and stationery", "Expenses", "Indirect expenses", 0),
    ("Advertisement", "Expenses", "Indirect expenses", 0),
    ("Advisor commission", "Expenses", "Direct expenses", 0),
    ("Travel and conveyance", "Expenses", "Indirect expenses", 0),
]


def _seed_accounts(db: Session, sid: int, rng: random.Random, today: date,
                   monthly_collection: dict[tuple[int, int], float], auctions: list[m.Auction]) -> None:
    # Opening balances must balance; put the difference into Share capital.
    total = sum(x[3] for x in LEDGERS)
    for name, nature, group, ob in LEDGERS:
        if name == "Share capital":
            ob -= total
        db.add(m.Ledger(sandbox_id=sid, name=name, nature=nature, group=group, opening_balance=ob))

    vouchers: list[m.Voucher] = []
    n = 1

    def v(kind: str, d: date, narration: str, lines: list[tuple[str, float, float]], **kw) -> None:
        nonlocal n
        vouchers.append(m.Voucher(sandbox_id=sid, voucher_no=f"{kind[:3].upper()}-{n:05d}", kind=kind,
                                  voucher_date=d, narration=narration,
                                  lines=[{"ledger": a, "debit": dr, "credit": cr} for a, dr, cr in lines], **kw))
        n += 1

    for (y, mth), amount in sorted(monthly_collection.items()):
        d = date(y, mth, 28)
        if d > today:
            d = today
        bank_part = round(amount * 0.7, 2)
        v("receipt", d, f"Subscription collected {mth:02d}/{y}",
          [("SBI current account", bank_part, 0), ("Cash in hand", round(amount - bank_part, 2), 0),
           ("Subscription received (chit groups)", 0, amount)], source="receipts:monthly")
    for a in auctions:
        if a.status == "completed" and a.foreman_commission:
            v("journal", a.auction_date, f"Foreman commission auction month {a.month_no}",
              [("Subscription received (chit groups)", a.foreman_commission + a.gst_on_commission, 0),
               ("Foreman commission", 0, a.foreman_commission), ("GST output payable", 0, a.gst_on_commission)],
              gst_amount=a.gst_on_commission, source=f"auction:{a.id}")
            v("journal", a.auction_date, f"Prize money due for auction month {a.month_no}",
              [("Subscription received (chit groups)", a.prize_amount, 0), ("Prize money payable", 0, a.prize_amount)],
              source=f"auction:{a.id}")
    for back in range(6, -1, -1):
        d = (today.replace(day=1) - timedelta(days=30 * back)).replace(day=1)
        v("general_payment", d + timedelta(days=0), "Salaries paid", [("Salaries", 420000, 0), ("SBI current account", 0, 420000)])
        v("general_payment", d + timedelta(days=4), "Office rent", [("Office rent", 85000, 0), ("SBI current account", 0, 85000)])
        v("petty", d + timedelta(days=6), "Tea, courier, stationery",
          [("Printing and stationery", 3200, 0), ("Travel and conveyance", 1800, 0), ("Petty cash", 0, 5000)])
        v("contra", d + timedelta(days=7), "Cash deposited to bank", [("SBI current account", 90000, 0), ("Cash in hand", 0, 90000)])
        v("general_payment", d + timedelta(days=9), "Electricity bill", [("Electricity", 8400, 0), ("Canara Bank current account", 0, 8400)])
        if back % 2 == 0:
            v("general_payment", d + timedelta(days=12), "Facebook and Instagram ads",
              [("Advertisement", 25000, 0), ("GST input credit", 4500, 0), ("Canara Bank current account", 0, 29500)],
              gst_amount=4500)
    v("fd", today - timedelta(days=90), "FD with SBI 1 year @ 7%", [("Fixed deposits", 500000, 0), ("SBI current account", 0, 500000)])
    v("general_receipt", today - timedelta(days=20), "FD interest credited",
      [("SBI current account", 8750, 0), ("Interest on FD", 0, 8750)])
    db.add_all(vouchers)

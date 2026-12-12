"""All database tables.

Two kinds of tables:
* Global tables (users, sandboxes, trainer progress) - about the trainee, never reset.
* Business tables (everything with ``sandbox_id``) - the fake CRM data. Each trainee has a private copy
  (a "sandbox") that can be wiped and re-seeded with one click.
"""
from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import JSON, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


def now() -> datetime:
    return datetime.now()


# --------------------------------------------------------------------------- global tables
class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(60), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(200))
    full_name: Mapped[str] = mapped_column(String(120))
    role: Mapped[str] = mapped_column(String(40))  # see roles.py
    language: Mapped[str] = mapped_column(String(5), default="en")
    branch_code: Mapped[str] = mapped_column(String(10), default="YPR")
    supervisor_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    voice_consent: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class Sandbox(Base):
    __tablename__ = "sandboxes"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    seeded_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    reset_count: Mapped[int] = mapped_column(Integer, default=0)


# --------------------------------------------------------------------------- sandbox mixin
class SandboxMixin:
    id: Mapped[int] = mapped_column(primary_key=True)
    sandbox_id: Mapped[int] = mapped_column(ForeignKey("sandboxes.id", ondelete="CASCADE"), index=True)


# --------------------------------------------------------------------------- organisation
class Branch(SandboxMixin, Base):
    __tablename__ = "branches"
    code: Mapped[str] = mapped_column(String(10))
    name: Mapped[str] = mapped_column(String(80))
    nation: Mapped[str] = mapped_column(String(40), default="India")
    state: Mapped[str] = mapped_column(String(40), default="Karnataka")
    zone: Mapped[str] = mapped_column(String(40))
    subzone: Mapped[str] = mapped_column(String(40))
    routes: Mapped[list] = mapped_column(JSON, default=list)
    address: Mapped[str] = mapped_column(String(200), default="")
    phone: Mapped[str] = mapped_column(String(20), default="")
    active: Mapped[bool] = mapped_column(Boolean, default=True)


class Employee(SandboxMixin, Base):
    __tablename__ = "employees"
    code: Mapped[str] = mapped_column(String(20))
    name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str] = mapped_column(String(20))
    email: Mapped[str] = mapped_column(String(120), default="")
    designation: Mapped[str] = mapped_column(String(60))
    department: Mapped[str] = mapped_column(String(60))
    branch_code: Mapped[str] = mapped_column(String(10))
    zone: Mapped[str] = mapped_column(String(40), default="")
    subzone: Mapped[str] = mapped_column(String(40), default="")
    state: Mapped[str] = mapped_column(String(40), default="Karnataka")
    route: Mapped[str] = mapped_column(String(40), default="")
    joined_on: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_self: Mapped[bool] = mapped_column(Boolean, default=False)  # the trainee's own seat in the sandbox
    active: Mapped[bool] = mapped_column(Boolean, default=True)


# --------------------------------------------------------------------------- DSR / telecalling CRM
class Campaign(SandboxMixin, Base):
    __tablename__ = "campaigns"
    code: Mapped[str] = mapped_column(String(20))
    name: Mapped[str] = mapped_column(String(120))
    category: Mapped[str] = mapped_column(String(40))  # channel: Facebook, DSR, WhatsApp ...
    priority: Mapped[str] = mapped_column(String(10), default="Medium")
    created_date: Mapped[date] = mapped_column(Date)
    logo_color: Mapped[str] = mapped_column(String(10), default="#072E77")
    description: Mapped[str] = mapped_column(Text, default="")
    active: Mapped[bool] = mapped_column(Boolean, default=True)


class Lead(SandboxMixin, Base):
    __tablename__ = "leads"
    code: Mapped[str] = mapped_column(String(20), index=True)
    campaign_id: Mapped[int] = mapped_column(ForeignKey("campaigns.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str] = mapped_column(String(20), index=True)
    alt_phone: Mapped[str] = mapped_column(String(20), default="")
    email: Mapped[str] = mapped_column(String(120), default="")
    address: Mapped[str] = mapped_column(String(250), default="")
    city: Mapped[str] = mapped_column(String(60), default="")
    product: Mapped[str] = mapped_column(String(20), default="")  # scheme code of interest, e.g. 3x30
    initiator: Mapped[str] = mapped_column(String(120), default="")
    wing: Mapped[str] = mapped_column(String(60), default="Direct sales")
    branch_code: Mapped[str] = mapped_column(String(10), default="")
    allocated_to: Mapped[int | None] = mapped_column(ForeignKey("employees.id", ondelete="SET NULL"), nullable=True)
    assigned_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    # unallocated | active | converted | void | inactive
    status: Mapped[str] = mapped_column(String(20), default="unallocated", index=True)
    # in_progress | lost | converted (set by the dispose flow)
    stage: Mapped[str | None] = mapped_column(String(20), nullable=True)
    tag: Mapped[str | None] = mapped_column(String(40), nullable=True)
    next_followup_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    remarks: Mapped[str] = mapped_column(Text, default="")
    failed_attempts: Mapped[int] = mapped_column(Integer, default=0)
    converted_scheme: Mapped[str | None] = mapped_column(String(20), nullable=True)
    moved_to_campaign_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    last_activity_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class LeadActivity(SandboxMixin, Base):
    __tablename__ = "lead_activities"
    lead_id: Mapped[int] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), index=True)
    # comment | attachment | voice | call | disposition | allocation | status | whatsapp | sms | email
    kind: Mapped[str] = mapped_column(String(20))
    text: Mapped[str] = mapped_column(Text, default="")
    file_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    file_path: Mapped[str | None] = mapped_column(String(400), nullable=True)
    duration_sec: Mapped[int] = mapped_column(Integer, default=0)
    data: Mapped[dict] = mapped_column(JSON, default=dict)
    created_by: Mapped[str] = mapped_column(String(120), default="")
    employee_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


# --------------------------------------------------------------------------- chit operations
class Scheme(SandboxMixin, Base):
    __tablename__ = "schemes"
    code: Mapped[str] = mapped_column(String(20))
    name: Mapped[str] = mapped_column(String(120))
    chit_value: Mapped[float] = mapped_column(Float)
    duration_months: Mapped[int] = mapped_column(Integer)
    members_count: Mapped[int] = mapped_column(Integer)
    installment: Mapped[float] = mapped_column(Float)
    foreman_commission_pct: Mapped[float] = mapped_column(Float, default=5.0)
    gst_pct: Mapped[float] = mapped_column(Float, default=18.0)
    min_bid_pct: Mapped[float] = mapped_column(Float, default=5.0)
    max_bid_pct: Mapped[float] = mapped_column(Float, default=40.0)
    status: Mapped[str] = mapped_column(String(20), default="active")  # draft | active | closed
    audit_status: Mapped[str] = mapped_column(String(20), default="pending")  # pending | verified | rejected
    audit_note: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class ChitGroup(SandboxMixin, Base):
    __tablename__ = "chit_groups"
    code: Mapped[str] = mapped_column(String(30))
    scheme_id: Mapped[int] = mapped_column(ForeignKey("schemes.id", ondelete="CASCADE"))
    branch_code: Mapped[str] = mapped_column(String(10))
    start_date: Mapped[date] = mapped_column(Date)
    auction_day: Mapped[int] = mapped_column(Integer, default=10)
    current_month: Mapped[int] = mapped_column(Integer, default=1)
    status: Mapped[str] = mapped_column(String(20), default="running")  # forming | running | closed
    pso_number: Mapped[str] = mapped_column(String(40), default="")  # registrar order no. (fake)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class Member(SandboxMixin, Base):
    __tablename__ = "members"
    code: Mapped[str] = mapped_column(String(20), index=True)
    member_type: Mapped[str] = mapped_column(String(20), default="individual")  # individual | joint | company
    company_type: Mapped[str | None] = mapped_column(String(30), nullable=True)  # proprietorship | partnership | others
    name: Mapped[str] = mapped_column(String(120))
    joint_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    phone: Mapped[str] = mapped_column(String(20), index=True)
    email: Mapped[str] = mapped_column(String(120), default="")
    dob: Mapped[date | None] = mapped_column(Date, nullable=True)
    gender: Mapped[str] = mapped_column(String(10), default="")
    address: Mapped[str] = mapped_column(String(250), default="")
    city: Mapped[str] = mapped_column(String(60), default="")
    pincode: Mapped[str] = mapped_column(String(10), default="")
    aadhaar: Mapped[str] = mapped_column(String(20), default="")  # fake, stored masked XXXX-XXXX-1234
    pan: Mapped[str] = mapped_column(String(12), default="")
    occupation: Mapped[str] = mapped_column(String(30), default="Employee")  # Employee | Business | Other
    employer: Mapped[str] = mapped_column(String(120), default="")
    monthly_income: Mapped[float] = mapped_column(Float, default=0)
    nominee_name: Mapped[str] = mapped_column(String(120), default="")
    nominee_relation: Mapped[str] = mapped_column(String(30), default="")
    nominee_phone: Mapped[str] = mapped_column(String(20), default="")
    kyc_status: Mapped[str] = mapped_column(String(20), default="pending")  # pending | verified
    branch_code: Mapped[str] = mapped_column(String(10), default="YPR")
    lead_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class Enrollment(SandboxMixin, Base):
    """One ticket in a chit group. member_id is empty for a Vacant ticket."""

    __tablename__ = "enrollments"
    group_id: Mapped[int] = mapped_column(ForeignKey("chit_groups.id", ondelete="CASCADE"), index=True)
    member_id: Mapped[int | None] = mapped_column(ForeignKey("members.id", ondelete="SET NULL"), nullable=True)
    ticket_no: Mapped[int] = mapped_column(Integer)
    # Vacant | Active | Prized subscriber | NPS | SB | ASB | APS | SF | Terminated | Transferred | Cancelled
    status: Mapped[str] = mapped_column(String(30), default="Vacant")
    enrolled_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    agreement_status: Mapped[str] = mapped_column(String(20), default="pending")  # pending | signed | revise
    agent_id: Mapped[int | None] = mapped_column(Integer, nullable=True)  # collection agent employee id
    prized_month: Mapped[int | None] = mapped_column(Integer, nullable=True)
    prize_amount: Mapped[float | None] = mapped_column(Float, nullable=True)
    payable_released: Mapped[bool] = mapped_column(Boolean, default=False)


class Due(SandboxMixin, Base):
    __tablename__ = "dues"
    enrollment_id: Mapped[int] = mapped_column(ForeignKey("enrollments.id", ondelete="CASCADE"), index=True)
    month_no: Mapped[int] = mapped_column(Integer)
    due_date: Mapped[date] = mapped_column(Date)
    amount: Mapped[float] = mapped_column(Float)
    dividend: Mapped[float] = mapped_column(Float, default=0)
    paid_amount: Mapped[float] = mapped_column(Float, default=0)
    status: Mapped[str] = mapped_column(String(10), default="pending")  # pending | partial | paid


class Receipt(SandboxMixin, Base):
    __tablename__ = "receipts"
    receipt_no: Mapped[str] = mapped_column(String(30), index=True)
    enrollment_id: Mapped[int | None] = mapped_column(ForeignKey("enrollments.id", ondelete="SET NULL"), nullable=True)
    member_id: Mapped[int | None] = mapped_column(ForeignKey("members.id", ondelete="SET NULL"), nullable=True)
    amount: Mapped[float] = mapped_column(Float)
    # cash | upi | neft_rtgs | cheque | nach | wallet | multiple | autopay
    mode: Mapped[str] = mapped_column(String(20))
    reference: Mapped[str] = mapped_column(String(60), default="")
    bank: Mapped[str] = mapped_column(String(60), default="")
    receipt_date: Mapped[date] = mapped_column(Date)
    collected_by: Mapped[int | None] = mapped_column(Integer, nullable=True)  # employee id
    settled: Mapped[bool] = mapped_column(Boolean, default=False)
    settled_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    bp_adjustment: Mapped[float] = mapped_column(Float, default=0)
    advance_adjustment: Mapped[float] = mapped_column(Float, default=0)
    split: Mapped[list] = mapped_column(JSON, default=list)  # for "multiple" mode
    status: Mapped[str] = mapped_column(String(15), default="active")  # active | cancelled
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class Auction(SandboxMixin, Base):
    __tablename__ = "auctions"
    group_id: Mapped[int] = mapped_column(ForeignKey("chit_groups.id", ondelete="CASCADE"), index=True)
    month_no: Mapped[int] = mapped_column(Integer)
    auction_date: Mapped[date] = mapped_column(Date)
    kind: Mapped[str] = mapped_column(String(20), default="normal")  # normal | foreman | re_auction
    # scheduled | live | completed | cancelled
    status: Mapped[str] = mapped_column(String(20), default="scheduled")
    min_bid: Mapped[float] = mapped_column(Float, default=0)
    winning_bid: Mapped[float | None] = mapped_column(Float, nullable=True)
    winner_enrollment_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    foreman_commission: Mapped[float] = mapped_column(Float, default=0)
    gst_on_commission: Mapped[float] = mapped_column(Float, default=0)
    dividend_per_member: Mapped[float] = mapped_column(Float, default=0)
    prize_amount: Mapped[float] = mapped_column(Float, default=0)
    cancel_reason: Mapped[str] = mapped_column(Text, default="")


class Bid(SandboxMixin, Base):
    __tablename__ = "bids"
    auction_id: Mapped[int] = mapped_column(ForeignKey("auctions.id", ondelete="CASCADE"), index=True)
    enrollment_id: Mapped[int] = mapped_column(Integer)
    amount: Mapped[float] = mapped_column(Float)  # discount offered (bid amount)
    status: Mapped[str] = mapped_column(String(15), default="active")  # active | cancelled
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class Guarantor(SandboxMixin, Base):
    __tablename__ = "guarantors"
    enrollment_id: Mapped[int] = mapped_column(ForeignKey("enrollments.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str] = mapped_column(String(20))
    surety_type: Mapped[str] = mapped_column(String(20))  # personal | asset | government | private | itr
    details: Mapped[dict] = mapped_column(JSON, default=dict)
    # pending | approved | rejected | secondary_approved | secondary_rejected
    status: Mapped[str] = mapped_column(String(25), default="pending")
    remarks: Mapped[str] = mapped_column(Text, default="")
    approved_by: Mapped[str] = mapped_column(String(120), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class MinuteForm(SandboxMixin, Base):
    __tablename__ = "minute_forms"
    enrollment_id: Mapped[int] = mapped_column(ForeignKey("enrollments.id", ondelete="CASCADE"))
    auction_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    meeting_date: Mapped[date] = mapped_column(Date)
    attendees: Mapped[str] = mapped_column(Text, default="")
    decision: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class PaymentVoucher(SandboxMixin, Base):
    __tablename__ = "payment_vouchers"
    voucher_no: Mapped[str] = mapped_column(String(30))
    kind: Mapped[str] = mapped_column(String(15))  # SB | REPAYMENT | OTHER
    enrollment_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    payee: Mapped[str] = mapped_column(String(120))
    purpose: Mapped[str] = mapped_column(String(200), default="")
    gross_amount: Mapped[float] = mapped_column(Float)
    deductions: Mapped[float] = mapped_column(Float, default=0)
    net_amount: Mapped[float] = mapped_column(Float)
    mode: Mapped[str] = mapped_column(String(20), default="neft_rtgs")
    status: Mapped[str] = mapped_column(String(15), default="pending")  # pending | approved | paid | rejected
    reference: Mapped[str] = mapped_column(String(60), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)
    paid_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


# --------------------------------------------------------------------------- accounts
class Ledger(SandboxMixin, Base):
    __tablename__ = "ledgers"
    name: Mapped[str] = mapped_column(String(120))
    # Assets | Liabilities | Income | Expenses | Equity
    nature: Mapped[str] = mapped_column(String(20))
    group: Mapped[str] = mapped_column(String(60))  # e.g. Cash-in-hand, Bank accounts, Sundry creditors
    opening_balance: Mapped[float] = mapped_column(Float, default=0)  # +ve = debit balance


class Voucher(SandboxMixin, Base):
    __tablename__ = "vouchers"
    voucher_no: Mapped[str] = mapped_column(String(30))
    # receipt | payment | journal | contra | deposit | withdrawal | petty | general_receipt | general_payment | fd | expense
    kind: Mapped[str] = mapped_column(String(20), index=True)
    voucher_date: Mapped[date] = mapped_column(Date, index=True)
    narration: Mapped[str] = mapped_column(Text, default="")
    lines: Mapped[list] = mapped_column(JSON, default=list)  # [{"ledger": name, "debit": x, "credit": y}]
    source: Mapped[str] = mapped_column(String(40), default="")  # e.g. receipt:RC-0001
    gst_amount: Mapped[float] = mapped_column(Float, default=0)
    tds_amount: Mapped[float] = mapped_column(Float, default=0)
    posted: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class Record(SandboxMixin, Base):
    """Generic rows for the many simple list/create screens (vendors, holidays, designations ...)."""

    __tablename__ = "records"
    entity: Mapped[str] = mapped_column(String(40), index=True)
    data: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


# --------------------------------------------------------------------------- AI trainer (global, per user)
class TaskAttempt(Base):
    __tablename__ = "task_attempts"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    task_id: Mapped[str] = mapped_column(String(60))
    status: Mapped[str] = mapped_column(String(15), default="started")  # started | passed | failed
    tries: Mapped[int] = mapped_column(Integer, default=0)
    hints_used: Mapped[int] = mapped_column(Integer, default=0)
    last_result: Mapped[list] = mapped_column(JSON, default=list)
    started_at: Mapped[datetime] = mapped_column(DateTime, default=now)
    passed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class AnswerLog(Base):
    __tablename__ = "answer_logs"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    quiz_id: Mapped[str] = mapped_column(String(60))
    question_id: Mapped[str] = mapped_column(String(60))
    topic: Mapped[str] = mapped_column(String(60), index=True)
    correct: Mapped[bool] = mapped_column(Boolean)
    confidence: Mapped[str] = mapped_column(String(10), default="sure")  # sure | unsure
    risky: Mapped[bool] = mapped_column(Boolean, default=False)
    mode: Mapped[str] = mapped_column(String(10), default="quiz")  # quiz | retest
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class LessonProgress(Base):
    __tablename__ = "lesson_progress"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    lesson_id: Mapped[str] = mapped_column(String(60))
    completed_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class TeachBack(Base):
    __tablename__ = "teach_backs"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    topic: Mapped[str] = mapped_column(String(60))
    text: Mapped[str] = mapped_column(Text)
    score: Mapped[float] = mapped_column(Float)
    feedback: Mapped[str] = mapped_column(Text, default="")
    passed: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class RoleplaySession(Base):
    __tablename__ = "roleplay_sessions"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    persona_id: Mapped[str] = mapped_column(String(60))
    language: Mapped[str] = mapped_column(String(5), default="en")
    lead_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    transcript: Mapped[list] = mapped_column(JSON, default=list)
    state: Mapped[dict] = mapped_column(JSON, default=dict)
    disposition: Mapped[dict] = mapped_column(JSON, default=dict)
    score: Mapped[dict] = mapped_column(JSON, default=dict)
    total: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String(15), default="live")  # live | ended | scored
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class Signoff(Base):
    __tablename__ = "signoffs"
    id: Mapped[int] = mapped_column(primary_key=True)
    trainee_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    supervisor_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    decision: Mapped[str] = mapped_column(String(15))  # approved | not_yet | revoked
    note: Mapped[str] = mapped_column(Text, default="")
    readiness_snapshot: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class AskLog(Base):
    __tablename__ = "ask_logs"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    question: Mapped[str] = mapped_column(Text)
    answer: Mapped[str] = mapped_column(Text)
    sources: Mapped[list] = mapped_column(JSON, default=list)
    answered: Mapped[bool] = mapped_column(Boolean, default=True)
    topic: Mapped[str] = mapped_column(String(60), default="")
    route: Mapped[str] = mapped_column(String(120), default="")
    helpful: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=now)


class ContentItem(Base):
    """Approval state for every training content file (lessons, quizzes, tasks, personas, facts)."""

    __tablename__ = "content_items"
    id: Mapped[int] = mapped_column(primary_key=True)
    path: Mapped[str] = mapped_column(String(300), unique=True)  # relative to content/
    kind: Mapped[str] = mapped_column(String(20))
    lang: Mapped[str] = mapped_column(String(5), default="en")
    title: Mapped[str] = mapped_column(String(200), default="")
    status: Mapped[str] = mapped_column(String(15), default="draft")  # draft | approved
    approved_by: Mapped[str] = mapped_column(String(120), default="")
    source: Mapped[str] = mapped_column(String(40), default="repo")  # repo | upload | call-to-lesson
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=now, onupdate=func.now())

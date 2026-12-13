"""Database tables of the training clone.

Business tables copy the real CRM tables (crm-boot Liquibase changelogs) and carry a
`sandbox_id`: every trainee works on a private copy of the practice data. Their primary key
is (sandbox_id, id), so the same id means the same practice record in every sandbox, and a
sandbox reset is a plain copy of the template rows.

Firestore collections of the real CRM (members, page config, resource bundles) are stored
here as JSON columns.
"""
from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    Float,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base

TEMPLATE_SANDBOX = "template"


class SandboxMixin:
    sandbox_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)


# --------------------------------------------------------------------------------------
# Global tables (not per sandbox)
# --------------------------------------------------------------------------------------
class Sandbox(Base):
    __tablename__ = "sandbox"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    owner_username: Mapped[str | None] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    reset_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class TrainingLogin(Base):
    """Clone-only fake logins (admin, supervisor, trainee1-5 and any added with app.manage)."""

    __tablename__ = "training_login"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_name: Mapped[str] = mapped_column(String(100), unique=True)
    pswd: Mapped[str | None] = mapped_column(String(255))
    failed_attempts: Mapped[int] = mapped_column(Integer, default=0)
    training_role: Mapped[str] = mapped_column(String(20))  # admin | supervisor | trainee
    display_name: Mapped[str] = mapped_column(String(150))
    home_sandbox: Mapped[str] = mapped_column(String(64))
    employee_id: Mapped[str | None] = mapped_column(String(50))  # employee code in the sandbox
    member_id: Mapped[str | None] = mapped_column(String(64))
    supervisor_user_name: Mapped[str | None] = mapped_column(String(100))
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    reset_code: Mapped[str | None] = mapped_column(String(64))
    reset_code_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class ApiPermission(Base):
    """Seeded from the real crm-boot/src/main/resources/db/data/api_permission.csv."""

    __tablename__ = "api_permission"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    perm_name: Mapped[str] = mapped_column(String(100), index=True)
    api: Mapped[str] = mapped_column(String(255), index=True)
    last_modified_by: Mapped[str | None] = mapped_column(String(100))
    last_modified_on: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class PincodeMaster(Base):
    __tablename__ = "pincode_master"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    pincode: Mapped[int] = mapped_column(Integer, index=True)
    city: Mapped[str] = mapped_column(String(100))
    district_name: Mapped[str] = mapped_column(String(100))
    state_name: Mapped[str] = mapped_column(String(100))
    last_modified_by: Mapped[str | None] = mapped_column(String(100))
    last_modified_on: Mapped[str | None] = mapped_column(String(50))


class PageDocument(Base):
    """Replaces the Firestore `resourceBundle` and `configurationCollection` collections."""

    __tablename__ = "page_document"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    kind: Mapped[str] = mapped_column(String(20))  # RESOURCE_BUNDLE | CONFIGURATION
    page_name: Mapped[str] = mapped_column(String(100))
    service_type: Mapped[str] = mapped_column(String(50))
    language: Mapped[str] = mapped_column(String(10), default="")
    body: Mapped[dict] = mapped_column(JSON)
    __table_args__ = (UniqueConstraint("kind", "page_name", "service_type", "language"),)


class MailboxMessage(Base):
    """Local dev mailbox: 'emails' (password reset codes, new logins) land here, nothing is sent."""

    __tablename__ = "mailbox_message"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    to_user: Mapped[str] = mapped_column(String(150), index=True)
    subject: Mapped[str] = mapped_column(String(255))
    body: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


# --------------------------------------------------------------------------------------
# Company, org hierarchy, departments (per sandbox)
# --------------------------------------------------------------------------------------
class CompanyConfig(SandboxMixin, Base):
    __tablename__ = "company_config"
    company_id: Mapped[str | None] = mapped_column(String(64))
    company_member_id: Mapped[str | None] = mapped_column(String(64))
    company_name: Mapped[str | None] = mapped_column(String(200))
    company_operation_name: Mapped[str | None] = mapped_column(String(200))
    company_type: Mapped[str | None] = mapped_column(String(100))
    company_city: Mapped[str | None] = mapped_column(String(100))
    company_address: Mapped[str | None] = mapped_column(String(500))
    website_address: Mapped[str | None] = mapped_column(String(200))
    company_logo_path: Mapped[str | None] = mapped_column(String(500))
    cin_number: Mapped[str | None] = mapped_column(String(50))
    mca_number: Mapped[str | None] = mapped_column(String(50))
    mca_path: Mapped[str | None] = mapped_column(String(500))
    pan_number: Mapped[str | None] = mapped_column(String(20))
    pan_path: Mapped[str | None] = mapped_column(String(500))
    gst_number: Mapped[str | None] = mapped_column(String(30))
    gst_path: Mapped[str | None] = mapped_column(String(500))
    tan_number: Mapped[str | None] = mapped_column(String(30))
    tan_path: Mapped[str | None] = mapped_column(String(500))
    se_exp_date: Mapped[date | None] = mapped_column(Date)
    se_exp_path: Mapped[str | None] = mapped_column(String(500))
    labour_exp_date: Mapped[date | None] = mapped_column(Date)
    labour_exp_path: Mapped[str | None] = mapped_column(String(500))
    rental_exp_date: Mapped[date | None] = mapped_column(Date)
    rental_exp_path: Mapped[str | None] = mapped_column(String(500))
    oth_doc_path: Mapped[str | None] = mapped_column(String(500))
    oth_doc_path_name: Mapped[str | None] = mapped_column(String(200))
    last_modified_by: Mapped[str | None] = mapped_column(String(100))
    last_modified_on: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class CompanyBranchConfig(SandboxMixin, Base):
    __tablename__ = "company_branch_config"
    company_branch_id: Mapped[str | None] = mapped_column(String(64))
    company_sub_zone_code: Mapped[str | None] = mapped_column(String(50))
    operational_name: Mapped[str] = mapped_column(String(100))
    phone_number_operational: Mapped[str | None] = mapped_column(String(20))
    phone_number_customer: Mapped[str | None] = mapped_column(String(20))
    company_branch_city: Mapped[str | None] = mapped_column(String(100))
    company_branch_address: Mapped[str | None] = mapped_column(String(500))
    se_doc_exp_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    se_doc_exp_name: Mapped[str | None] = mapped_column(String(200))
    se_doc_exp_path: Mapped[str | None] = mapped_column(String(500))
    labor_doc_exp_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    labor_doc_exp_name: Mapped[str | None] = mapped_column(String(200))
    labor_doc_exp_path: Mapped[str | None] = mapped_column(String(500))
    rental_doc_exp_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    rental_doc_exp_name: Mapped[str | None] = mapped_column(String(200))
    rental_doc_exp_path: Mapped[str | None] = mapped_column(String(500))
    oth_doc_name: Mapped[str | None] = mapped_column(String(200))
    oth_doc_path: Mapped[str | None] = mapped_column(String(500))
    branch_hierarchy_sub_zone: Mapped[str | None] = mapped_column(String(50))
    aro_city: Mapped[str | None] = mapped_column(String(100))
    aro_branch_name: Mapped[str | None] = mapped_column(String(100))
    aro_address: Mapped[str | None] = mapped_column(String(500))
    dro_city: Mapped[str | None] = mapped_column(String(100))
    dro_branch_name: Mapped[str | None] = mapped_column(String(100))
    dro_address: Mapped[str | None] = mapped_column(String(500))
    state: Mapped[str | None] = mapped_column(String(100))
    zone: Mapped[str | None] = mapped_column(String(100))
    sub_zone: Mapped[str | None] = mapped_column(String(100))
    nation: Mapped[str | None] = mapped_column(String(100))
    created_on: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_modified_by: Mapped[str | None] = mapped_column(String(100))
    last_modified_on: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    deleted: Mapped[bool] = mapped_column(Boolean, default=False)


class OrgHierarchy(SandboxMixin, Base):
    __tablename__ = "org_hierarchy"
    nation: Mapped[str | None] = mapped_column(String(100))
    state: Mapped[str | None] = mapped_column(String(100))
    zone: Mapped[str | None] = mapped_column(String(100))
    subzone: Mapped[str | None] = mapped_column(String(100))
    branch_code: Mapped[str | None] = mapped_column(String(100))
    branch_id: Mapped[int | None] = mapped_column(Integer)
    route: Mapped[str | None] = mapped_column(String(100))
    last_modified_by: Mapped[str | None] = mapped_column(String(100))
    last_modified_on: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Department(SandboxMixin, Base):
    __tablename__ = "department"
    department: Mapped[str] = mapped_column(String(100))
    sub_department: Mapped[str | None] = mapped_column(String(100))
    designation: Mapped[str | None] = mapped_column(String(100))
    designation_level: Mapped[str | None] = mapped_column(String(50))


class AppPermission(SandboxMixin, Base):
    """Seeded from the real app_permission.csv; per sandbox so 'create a role' practice stays private."""

    __tablename__ = "app_permission"
    role_name: Mapped[str] = mapped_column(String(100))
    perm_name: Mapped[str] = mapped_column(String(150))
    category: Mapped[str | None] = mapped_column(String(100))
    page: Mapped[str | None] = mapped_column(String(100))
    action: Mapped[str | None] = mapped_column(String(100))
    last_modified_by: Mapped[str | None] = mapped_column(String(100))
    last_modified_on: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


# --------------------------------------------------------------------------------------
# Employees and members (per sandbox)
# --------------------------------------------------------------------------------------
class Employee(SandboxMixin, Base):
    __tablename__ = "employee"
    employee_id: Mapped[str | None] = mapped_column(String(50))  # code, e.g. KCEM0007
    email_id: Mapped[str | None] = mapped_column(String(150))
    level: Mapped[str | None] = mapped_column(String(50))
    joining_date: Mapped[date | None] = mapped_column(Date)
    bank_name: Mapped[str | None] = mapped_column(String(100))
    roles_and_permission: Mapped[str | None] = mapped_column(String(100))
    bank_acc_no: Mapped[str | None] = mapped_column(String(50))
    ifsc: Mapped[str | None] = mapped_column(String(20))
    provident_fund_no: Mapped[str | None] = mapped_column(String(50))
    grade: Mapped[str | None] = mapped_column(String(20))
    esic_ip: Mapped[str | None] = mapped_column(String(50))
    working_branch_id: Mapped[str | None] = mapped_column(String(50))
    working_branch_name: Mapped[str | None] = mapped_column(String(100))
    department: Mapped[str | None] = mapped_column(String(100))
    sub_department: Mapped[str | None] = mapped_column(String(100))
    designation: Mapped[str | None] = mapped_column(String(100))
    designation_level: Mapped[str | None] = mapped_column(String(50))
    member_id: Mapped[str | None] = mapped_column(String(64), index=True)
    employee_type: Mapped[str | None] = mapped_column(String(50))
    employee_status: Mapped[str | None] = mapped_column(String(30))
    status_change_reason: Mapped[str | None] = mapped_column(String(200))
    status_change_comment: Mapped[str | None] = mapped_column(String(500))
    is_resigned: Mapped[bool] = mapped_column(Boolean, default=False)
    is_birthday_card_pause: Mapped[bool] = mapped_column(Boolean, default=False)
    user_preference: Mapped[dict | None] = mapped_column(JSON)
    profile_photo: Mapped[str | None] = mapped_column(String(500))
    hierarchy_route: Mapped[str | None] = mapped_column(String(100))
    email_unique_code: Mapped[str | None] = mapped_column(String(64))
    email_code_timestamp: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_modified_by: Mapped[str | None] = mapped_column(String(100))
    last_modified_on: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class EmployeeExecution(SandboxMixin, Base):
    __tablename__ = "employee_execution"
    employee_id: Mapped[int] = mapped_column(Integer, index=True)  # employee.id
    department: Mapped[str | None] = mapped_column(String(100))
    sub_department: Mapped[str | None] = mapped_column(String(100))
    branch_id: Mapped[int | None] = mapped_column(Integer)
    branch_name: Mapped[str | None] = mapped_column(String(100))
    hierarchy_route_code: Mapped[str | None] = mapped_column(String(100))
    exe_minimum_target: Mapped[int | None] = mapped_column(Integer)
    last_modified_by: Mapped[str | None] = mapped_column(String(100))
    last_modified_on: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class EmployeeSupervision(SandboxMixin, Base):
    __tablename__ = "employee_supervision"
    employee_id: Mapped[int] = mapped_column(Integer, index=True)
    department: Mapped[str | None] = mapped_column(String(100))
    sub_department: Mapped[str | None] = mapped_column(String(100))
    hierarchy_level: Mapped[str | None] = mapped_column(String(50))
    hierarchy_value: Mapped[str | None] = mapped_column(String(100))
    minimum_target: Mapped[int | None] = mapped_column(Integer)
    last_modified_by: Mapped[str | None] = mapped_column(String(100))
    last_modified_on: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class SandboxAdminUser(SandboxMixin, Base):
    """The real admin_user rows created for employees (user_name = employee email id).

    In the clone these do not grant a login; logins are TrainingLogin rows.
    """

    __tablename__ = "admin_user"
    user_name: Mapped[str] = mapped_column(String(150))
    member_id: Mapped[str | None] = mapped_column(String(64))
    employee_id: Mapped[str | None] = mapped_column(String(50))
    last_modified_on: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class MemberReference(SandboxMixin, Base):
    """Search projection of a member (real table member_reference) plus the full Firestore document."""

    __tablename__ = "member_reference"
    member_id: Mapped[str] = mapped_column(String(64), index=True)
    phone_number: Mapped[str | None] = mapped_column(String(20), index=True)
    name: Mapped[str | None] = mapped_column(String(200))
    aadhaar_number: Mapped[str | None] = mapped_column(String(20))
    pan_number: Mapped[str | None] = mapped_column(String(20))
    email: Mapped[str | None] = mapped_column(String(150))
    occupation: Mapped[str | None] = mapped_column(String(100))
    ctc: Mapped[float | None] = mapped_column(Float)
    salutation: Mapped[str | None] = mapped_column(String(20))
    gender: Mapped[str | None] = mapped_column(String(20))
    dob: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    base_branch: Mapped[str | None] = mapped_column(String(100))
    address: Mapped[str | None] = mapped_column(String(500))
    turn_over: Mapped[float | None] = mapped_column(Float)
    kyc_status: Mapped[str | None] = mapped_column(String(20))
    member_type: Mapped[str | None] = mapped_column(String(30))
    document: Mapped[dict | None] = mapped_column(JSON)
    last_modified_by: Mapped[str | None] = mapped_column(String(100))
    last_modified_on: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


# --------------------------------------------------------------------------------------
# Campaigns, leads, assignment, calls (per sandbox)
# --------------------------------------------------------------------------------------
class Campaign(SandboxMixin, Base):
    __tablename__ = "campaigns"
    name: Mapped[str] = mapped_column(String(150))
    category: Mapped[str] = mapped_column(String(100))
    priority: Mapped[str] = mapped_column(String(10))
    campaign_date: Mapped[date | None] = mapped_column(Date)
    logo_url: Mapped[str | None] = mapped_column(String(500))
    created_by: Mapped[str] = mapped_column(String(100))
    updated_by: Mapped[str | None] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Lead(SandboxMixin, Base):
    __tablename__ = "leads"
    name: Mapped[str] = mapped_column(String(200))
    phone: Mapped[str] = mapped_column(String(20))
    email: Mapped[str | None] = mapped_column(String(255))
    address: Mapped[str | None] = mapped_column(String(500))
    product: Mapped[str | None] = mapped_column(String(150))
    created_by: Mapped[str] = mapped_column(String(100))
    updated_by: Mapped[str | None] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    __table_args__ = (UniqueConstraint("sandbox_id", "phone", name="uq_leads_phone"),)


class CampaignLead(Base):
    __tablename__ = "campaign_leads"
    sandbox_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    campaign_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    lead_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    status: Mapped[str] = mapped_column(String(20))
    substatus: Mapped[str | None] = mapped_column(String(30))
    assigned_employee_id: Mapped[int | None] = mapped_column(Integer)
    assigned_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_by: Mapped[str] = mapped_column(String(100))
    updated_by: Mapped[str | None] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    # TRAINING CLONE: Execution queue fields the real mock queue shows (follow-up date, remarks).
    follow_up_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_remarks: Mapped[str | None] = mapped_column(String(1000))
    last_outcome: Mapped[str | None] = mapped_column(String(40))
    __table_args__ = (Index("ix_cl_status", "sandbox_id", "campaign_id", "status"),)


class LeadAssignmentHistory(SandboxMixin, Base):
    __tablename__ = "lead_assignment_history"
    lead_id: Mapped[int] = mapped_column(Integer, index=True)
    campaign_id: Mapped[int | None] = mapped_column(Integer)
    from_employee_id: Mapped[int | None] = mapped_column(Integer)
    to_employee_id: Mapped[int | None] = mapped_column(Integer)
    assigned_by_user_id: Mapped[str] = mapped_column(String(100))
    assigned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    unassigned_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reason: Mapped[str | None] = mapped_column(String(500))
    old_status: Mapped[str | None] = mapped_column(String(20))
    new_status: Mapped[str | None] = mapped_column(String(20))


class CallRecord(SandboxMixin, Base):
    __tablename__ = "call_records"
    call_uuid: Mapped[str] = mapped_column(String(64))
    agent_phone: Mapped[str | None] = mapped_column(String(20))
    agent_employee_id: Mapped[str | None] = mapped_column(String(50))
    agent_employee_db_id: Mapped[int | None] = mapped_column(Integer)
    lead_phone: Mapped[str | None] = mapped_column(String(20))
    lead_id: Mapped[int | None] = mapped_column(Integer)
    campaign_id: Mapped[int | None] = mapped_column(Integer)
    call_direction: Mapped[str | None] = mapped_column(String(20))
    call_status: Mapped[str | None] = mapped_column(String(20))
    start_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    end_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    answered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    duration_seconds: Mapped[int | None] = mapped_column(Integer)
    recording_file_path: Mapped[str | None] = mapped_column(String(500))
    recording_file_name: Mapped[str | None] = mapped_column(String(255))
    file_size_bytes: Mapped[int | None] = mapped_column(Integer)
    content_type: Mapped[str | None] = mapped_column(String(100))
    notes: Mapped[str | None] = mapped_column(Text)
    device_id: Mapped[str | None] = mapped_column(String(100))
    external_call_id: Mapped[str | None] = mapped_column(String(100))
    failure_reason: Mapped[str | None] = mapped_column(String(500))
    app_version: Mapped[str | None] = mapped_column(String(50))
    recording_status: Mapped[str | None] = mapped_column(String(20))
    recording_failure_reason: Mapped[str | None] = mapped_column(String(500))
    recording_uploaded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    raw_payload: Mapped[dict | None] = mapped_column(JSON)
    simulated: Mapped[bool] = mapped_column(Boolean, default=True)
    practice_call_id: Mapped[int | None] = mapped_column(Integer)
    created_by: Mapped[str | None] = mapped_column(String(100))
    created_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    updated_by: Mapped[str | None] = mapped_column(String(100))
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    __table_args__ = (UniqueConstraint("sandbox_id", "call_uuid", name="uq_call_uuid"),)


class LeadActivity(SandboxMixin, Base):
    """TRAINING CLONE ONLY: activity log behind the real ActivityLogsSection (which uses sample data).

    type: DISPOSITION | COMMENT | ATTACHMENT | WHATSAPP | SMS | EMAIL | CALL
    WhatsApp, SMS and Email are simulated: saved here, never sent.
    """

    __tablename__ = "lead_activity"
    campaign_id: Mapped[int] = mapped_column(Integer, index=True)
    lead_id: Mapped[int] = mapped_column(Integer, index=True)
    type: Mapped[str] = mapped_column(String(20))
    outcome: Mapped[str | None] = mapped_column(String(40))
    substatus: Mapped[str | None] = mapped_column(String(30))
    follow_up_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    product_interest: Mapped[str | None] = mapped_column(String(50))
    text: Mapped[str | None] = mapped_column(Text)
    subject: Mapped[str | None] = mapped_column(String(255))
    file_path: Mapped[str | None] = mapped_column(String(500))
    file_name: Mapped[str | None] = mapped_column(String(255))
    call_record_id: Mapped[int | None] = mapped_column(Integer)
    duration: Mapped[str | None] = mapped_column(String(20))
    simulated: Mapped[bool] = mapped_column(Boolean, default=False)
    created_by: Mapped[str] = mapped_column(String(100))
    created_by_name: Mapped[str | None] = mapped_column(String(150))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class StoredFile(SandboxMixin, Base):
    """Local file storage index (replaces GCS). Used for the owner check on download/delete."""

    __tablename__ = "stored_file"
    path: Mapped[str] = mapped_column(String(500), index=True)
    file_name: Mapped[str] = mapped_column(String(255))
    content_type: Mapped[str | None] = mapped_column(String(100))
    size_bytes: Mapped[int] = mapped_column(Integer)
    uploaded_by: Mapped[str] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


SANDBOXED_MODELS = [
    CompanyConfig,
    CompanyBranchConfig,
    OrgHierarchy,
    Department,
    AppPermission,
    Employee,
    EmployeeExecution,
    EmployeeSupervision,
    SandboxAdminUser,
    MemberReference,
    Campaign,
    Lead,
    CampaignLead,
    LeadAssignmentHistory,
    CallRecord,
    LeadActivity,
    StoredFile,
]

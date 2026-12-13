# Real CRM gap report

This compares the **real Kodachadri Chits CRM** (`reference/real-crm/`, read-only) with the training clone as it stood on `main` (v1, built from Figma). It also records what is removed, kept or rebuilt on branch `real-crm-clone`.

The source of truth is the real code. Paths below are relative to `reference/real-crm/`.

---

## 1. Frontend routes (real: `frontend/src/routers/routeConfig.jsx`)

| Route | Screen | Permission | v1 clone had it? | Plan |
|---|---|---|---|---|
| `/login` | LoginView | public | Figma copy | **Replace** with the real code |
| `/auth/email-confirmation` | EmailConfirmationView | – | no | Copy |
| `/dashboard` | DashboardView (counts table, trend chart, filters) | always granted | Figma copy | Copy; backend computes the stats |
| `/campaigns-list-all` … `-unallocated`, `-active`, `-converted`, `-void`, `-inactive` | CampaignStatusListPage (Move / Assign / Allocate) | `campaign-view` | partly | Copy |
| `/assign-leads`, `/assign-campaign-leads` | EmployeeInformation + CampaignLeadsList (round-robin assign) | `assignleads-view` | partly | Copy |
| `/execution` (`/user-dashboard` redirects here) | ExecutionView (call area, queue, member details, activity log) | `execution-view` | Figma dialer | Copy and **wire it to the backend** (the real page uses `mockQueueData.js`) |
| `/member-detail-view`, `/member-dashboard`, `/member-dashboard-detail` | Member screens (mostly static sample content) | – | no | Copy as-is (fake sample text) |
| `/employee-list`, `/employment-entry`, `/employee-work-assignment`, `/employee-view/:id`, `/employment-detail`, `/employee-profile`, `/employee-creation` | Employee HR screens | `employee-view` | old HR (removed) | Copy |
| `/company-view`, `/company-edit` | Company profile | `companyprofile-view/edit` | no | Copy |
| `/branch-list`, `/branch-creation`, `/branch-view/:id`, `/branch-edit/:id` | Branches | `branch-*` | no | Copy |
| `/department`, `/organization-hierarchy` | Department master, org hierarchy | `department-view`, `hierarchy-view` | no | Copy |
| `/roles-permission`, `/roles-permission/:role` | Roles and permission matrix | `rolespermission-view` | no | Copy |
| `/*` | falls back to login | – | – | Copy |

**v1 modules not in the real CRM, all removed:** Scheme, Group, Receipt, Auction, Guarantor, Payment voucher, Collection, Reports, Accounts, the old HR, Audit, Legal, the Settings gear, and the Figma CRM module (`apps/web/src/modules/*`). Their routers (`accounts`, `auction`, `operations`, `legal_hr`, `records`, `crm`, `phase7` ops parts), seeds, tasks (`content/tasks/ops.yaml`), lessons, quizzes and tests go with them.

## 2. API endpoints (real: `backend/crm-web/.../controller/*.java`)

All of these are rebuilt in `apps/api` with the same method, path, body and response shape.

| Area | Endpoints | Response style |
|---|---|---|
| Auth | `POST /api/v1/auth/login` → `{token, role, permissions}` raw; 401 `{message}` bad password; 423 `{message}` locked / not found / deactivated. `POST /reset/password`, `GET /email-confirmation?emailUniqueCode=`, `POST /forgot-password?UserName=` | raw bodies |
| Campaigns | `POST /campaigns/create` (JSON, or multipart `campaign` JSON part + optional `file`), `POST /update/{id}` (same), `GET /get/{id}`, `GET /list` (id + name only) | `ApiResponse` |
| Campaign leads | `POST /campaigns/{id}/leads/add`, `/import` (multipart `file`), `/update/{leadId}`, `/status`, `/list` (SearchDTO; campaignId 0 = all campaigns) | `ApiResponse` |
| Assignment | `POST /campaigns/{id}/assignment` `{employeeIds, employeeFilter, leadIds, leadFilter, isReassign}` | `ApiResponse<List<LeadResponse>>` |
| Stats | `GET /lead-statuses`, `GET /campaigns/{id}/lead-stats`, `GET /campaign-lead-stats?campaignId&startDate&endDate`, `GET /dashboard/list?…&page&size` | `ApiResponse` |
| Employees | `POST /list`, `GET /org_list/{level}/{key}`, `POST /status` (raw), `GET /exists/email` (raw bool), `GET /getTopEmployeeId/{prefix}` (raw map), `GET /member/{memberId}` (raw list), `POST /create`, `POST /update`, `POST ""`, `GET /get/{id}` | mixed |
| Members | `POST /pre-create`, `POST /create` (201), `PUT /{id}`, `POST /update`, `POST /company` (201), `GET /get/{id}`, `POST /list`, `GET /validate-aadhaar/{phone}/{aadhaar}/{memberId}` (409 on conflict) | raw bodies |
| Company | `GET /company-configs/get`, `POST /save`, `GET /org-hierarchy` (raw list) | `ApiResponse` |
| Branches | `POST /company-branch-configs/create` (201), `POST /update/{id}`, `GET /get/{id}`, `GET /zone/branch/list`, `POST /list` | `ApiResponse` |
| Departments | `GET /departments/list`, `/org-hierarchy`, `/org-hierarchy/{level}` | `ApiResponse` |
| Pincode | `GET /pincode/lookUp/{pincode}` (raw, 404 when unknown) | raw |
| Permissions | `GET /app-permissions/allRoles`, `GET /{role}`, `POST /{role}` (replace all) | raw |
| Files | `POST /files/upload` (201), `GET /download`, `GET /signed-url`, `DELETE /delete` (204) | `ApiResponse` / bytes |
| AI | `POST /ai/extract-metadata/{document-type}` | `ApiResponse` |
| Page | `GET /page/filter-options?filterType=ZONE\|SUBZONE\|BRANCH\|ROUTE`, `GET /getResourceBundle`, `POST /saveResourceBundle`, `GET /getConfiguration`, `POST /saveConfiguration` | mixed |
| Dialer webhook | `POST /api/v1/webhook/dialer/call-record` (multipart, upsert on callId), `POST /getLeads/list`, `GET /employees/getByPhoneNumber/{phone}`, `GET /health` | `ApiResponse` |
| Health | `GET /actuator/health` | raw |

**Called by the frontend but missing in the Java code**

- `GET /employees/dropdown-config` — the frontend falls back to built-in lists. The clone serves the same lists. See A-101.
- `DELETE /company-branch-configs/delete/{id}` — the clone implements a soft-safe delete. See A-102.

**Not exposed by the real API, but the trainer needs it**

- Lead activity log (comments, attachments, dispositions, simulated WhatsApp/SMS/Email).
- Reading a lead's assignment history.
- Queue data for Execution.

The clone adds these as clone-only endpoints under `/trainer/crm/*`, kept apart from the real API. See A-103.

## 3. Rules copied

- **Error envelope and status mapping:** see `GlobalExceptionHandler.mapBusinessErrorToStatus`. CAMPAIGN_NOT_FOUND, LEAD_NOT_IN_CAMPAIGN and RESOURCE_NOT_FOUND return 404. LEAD_ALREADY_ASSIGNED, LEAD_PHONE_ALREADY_EXISTS and BRANCH_ALREADY_EXISTS return 409. All others return 400.
- **Phone normalisation:** keep digits only, then take the last 10. A phone is valid when it has 10 digits. Email regex: `^[^@\s]+@[^@\s]+\.[^@\s]+$`.
- **Lead add/import:**
  - Invalid rows are skipped with the reason `name is required`, `invalid phone` or `invalid email`.
  - A phone already in this campaign counts as a duplicate (`duplicate in campaign`).
  - Otherwise the row is imported with `reused existing lead` or `new lead`.
  - The import writes `{campaignId,totalRecords,imported,duplicates,skipped,records[]}`.
- **Status change:**
  - Single (`leadId` given) or bulk (needs `fromStatus`, optional `employeeId`, batches of 5000).
  - UNALLOCATED clears the assignee, assigned-at and sub-status. CONVERTED clears the sub-status.
  - History reason: `Status changed from X to Y`.
  - The path campaignId must match the body campaignId.
- **Assignment:**
  - Round-robin.
  - Already assigned to someone else without `isReassign` → LEAD_ALREADY_ASSIGNED.
  - Same employee → skipped.
  - New status is ACTIVE, or the current status when reassigning.
  - Reasons: `Initial Assignment` / `Reassigned from Employee X to Employee Y`.
- **Dashboard chart and `/dashboard/list` scenarios:** `LeadStatsService` and `LeadStatsRepositoryAdapter`, copied 1:1.
- **Auth:**
  - Lock after 5 failed attempts.
  - Role = the employee's `rolesAndPermission`, or `USER`.
  - Permissions come from `app_permission` for that role. An empty Admin or SUPERADMIN role gets every API permission.
- **Permission check:**
  - `employee.roles_and_permission` → `app_permission.perm_name` → `api_permission.api`, matching the lower-cased route template.
  - Public prefixes: `/api/v1/auth/`, `/api/v1/webhook`, `/page/`, `/actuator`.
  - The real code also makes `/api/v1/app-permissions` public. The clone checks it (known-gap fix, A-104).
- **Search (`SearchDTO`):**
  - Operations: EQUAL, CONTAINS (`commonSearch` = any text field), DATE_GREATER_THAN_EQUAL, DATE_LESS_THAN_EQUAL.
  - Values that are empty or `ALL` are ignored.
  - Pagination `status: "OFF"` returns everything.

## 4. Known real-CRM gaps fixed in the clone (labelled in code)

1. `reset/password` now needs the emailed code. Emails go to a local dev mailbox page.
2. `/page/save*` needs a login with Admin rights.
3. `/app-permissions/**` is permission-checked.
4. File download, delete and signed-url check that the caller owns the file (same sandbox).
5. There is no fixed initial password for new employee logins: a random one is shown once.
6. The webhook is replaced by an internal call-records endpoint that needs a login.

## 5. v1 clone parts kept

- `apps/ai`: RAG, roleplay, compliance, call-to-lesson, speech, teach-back. Content is refreshed for the real CRM.
- Trainer engines in `apps/api/app/services` (task engine, readiness, content loader, ai_client). Rebuilt around the new data model.
- `scripts/*.ps1`, `.claude/launch.json` and Playwright on Edge. Adapted.
- Five practice-call personas.

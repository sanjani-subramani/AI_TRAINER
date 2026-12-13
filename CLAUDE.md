# KCPL CRM Training Clone + AI Trainer — Project Brief v2

This file **replaces the previous CLAUDE.md completely**. Read all of it before doing anything, and re-read the relevant section at the start of every phase.

---

## 1. What changed and why

The user now has the real source code of the Kodachadri Chits CRM:

- `reference/real-crm/frontend/` — React 18 + Vite 7 + MUI 5, JavaScript, React Router 6 (`createBrowserRouter`)
- `reference/real-crm/backend/` — Java 21, Spring Boot 3.5, PostgreSQL + Liquibase, Firestore, GCS, Vertex AI

**Decisions (final, from the user):**

1. **The real code is the only source of truth.** Forget Figma completely. Ignore the old CLAUDE.md, `docs/FIGMA_SCREENS.md` and `docs/REAL_CRM_CHANGES.md`; move them to `docs/archive/`.
2. **Remove the legacy admin modules** that came from Figma and the old dev site: Scheme, Group, Receipt, Auction, Guarantor, Payment voucher, Collection, Reports, Accounts, the old HR, Audit, Legal and the Settings gear. Also remove the Figma-based CRM module and every Figma-only rule. The clone contains **only what the real CRM contains**.
3. **Frontend: copy the real frontend code** into the clone and change as little as possible. Its screens then look and behave exactly like the real CRM.
4. **Backend: Python (FastAPI)**, keeping **exactly the same API** as the real Java backend (same paths, request bodies, response shapes, error codes, rules), but with fake data and no Google Cloud.
5. **Same repo, new branch** `real-crm-clone`. Keep the AI service (`apps/ai`) and reusable AI Trainer logic. Replace the CRM screens and the clone backend.

---

## 2. How we work (strict)

1. **One phase at a time** (Section 9). At the start of a phase, explain in simple English what you will build, why, and how the user will test it.
2. **At the end of every phase, stop.** Give: what was built, the exact Windows PowerShell commands to run it, a numbered click-through checklist, and the open questions. **Then wait for the user to type "done".** Do not start the next phase without "done", even if asked earlier to go end to end.
3. Small steps; run and check each one; one git commit per step on branch `real-crm-clone`. Don't push unless asked.
4. Explain simply. The user is learning.
5. Be honest. Never say something works unless you ran it. Label simulated things as simulated.
6. Anything you cannot find in the real code goes into `docs/ASSUMPTIONS.md` and is marked in code with `ASSUMPTION:`. Pick a safe default and list it at the end of the phase.

---

## 3. Hard rules

- `reference/` is **read-only** and **git-ignored**. Never edit it. Never run it against anything real.
- **No real data.** The real code contains sample names, phone numbers and emails in mock files and tests. Don't reuse them in seeds or content. Generate fake data (Faker `en_IN`, fixed seed).
- **No real credentials.** Don't copy the real super-user name, the default employee password, JWT secrets or any env values. The clone uses its own fake logins (Section 6.3).
- **No Google Cloud.** Firestore → PostgreSQL tables (JSON columns are fine). GCS → local file storage (MinIO or a local folder). Vertex AI document extraction → disabled, or a free local OCR clearly labelled "simulated". Google IAP session handling → turned off.
- **Free tools only.** No paid APIs.
- **"TRAINING MODE — practice data, not the real CRM"** strip on every page.
- Real call recordings stay on the local machine, are masked, and are never sent to an online API.
- Only Apache-2.0 / MIT / BSD models and libraries in the product.

---

## 4. Architecture

```
Trainee / Supervisor / Admin (browser)
   │
   ▼
apps/web   = copy of the real CRM frontend (JS, MUI 5, React Router 6)
             + src/trainer/  (AI Trainer drawer, tours, tasks, quiz, ask, practice calls)
   │  same /api/v1 calls as the real CRM  (+ /trainer/* and /ai/* for the trainer)
   ▼
apps/api   = Python FastAPI clone of the real Java backend
             (same endpoints and rules, fake data, sandbox per trainee)
             + trainer backend (tasks, checks, readiness, content)
   ├── PostgreSQL (or SQLite fallback for the laptop)
   └── local file storage (attachments, call audio)
   ▼
apps/ai    = speech-to-text, text-to-speech, LLM (Ollama), RAG, roleplay, scoring
```

### 4.1 Frontend: copying the real code

- Copy `reference/real-crm/frontend/` (except `node_modules`, `test-report*`, `workspace/`, `.env*`) into `apps/web/`. Keep its structure, JavaScript, Jest tests and `ARCHITECTURE_RULES.md`. **Follow those rules** for any code you add (no Redux/Zustand/React Query, page + section pattern, central route config).
- Point it at the clone backend through its existing settings (`VITE_API_BASE_URL` / `VITE_API_PROXY_TARGET`). Write fresh `.env.development` and `.env.example` files with local values only.
- **Keep changes to the copied code small and listed.** Every file you change in the copied frontend goes in `docs/REAL_CODE_CHANGES.md` (file, what changed, why). That way later versions of the real frontend can be merged in.
- Allowed changes: the training-mode strip; mounting the Trainer drawer in the shared `Layout`; adding `data-tour="..."` attributes to elements that tours point at; turning off the IAP session handling; wiring the Execution page to real data (Section 6.5); fixing anything that breaks without Google Cloud.
- Put all AI Trainer UI in `apps/web/src/trainer/` and its own services in `apps/web/src/services/trainer/`.
- The copied app's own Jest tests must keep passing.

### 4.2 Backend: Python clone with the same API

- FastAPI + SQLAlchemy 2 + Alembic + Pydantic v2, Python 3.11 or 3.12.
- **Read the Java code to get the contract:** controllers in `crm-web`, request/response DTOs in `crm-api`, rules in `crm-application/**/service/*.java`, tables in `crm-boot/src/main/resources/db/changelog/changes/*.xml`, permission seeds in `crm-boot/src/main/resources/db/data/*.csv`, resource bundles in `ResourceBundle/`.
- **Response envelope:** most endpoints return `{ "success": true, "data": ... }`. Errors return `{ "message", "status", "success": false, "error": { "code", "message" } }`. Auth, member and some employee endpoints return raw bodies, exactly as the Java code does. Copy the error codes (for example `LEAD_ALREADY_ASSIGNED`, `CAMPAIGN_NOT_FOUND`, `VALIDATION_ERROR`) and the user-visible messages.
- **Contract tests:** for every endpoint the frontend calls (Section 5), write a pytest test that checks the path, method, request shape, response shape and error codes against the Java DTOs.
- **Sandbox per trainee:** every business row has a `sandbox_id`. Each trainee works on their own copy of the seed data and can reset it ("Reset my practice data"). Supervisors and admins can view trainee sandboxes.

---

## 5. Endpoints the clone backend must implement

Everything the real frontend calls (`src/services/api/endpoints.js`), plus the rest of the real API overview:

- **Auth:** `POST /api/v1/auth/login` (returns `token`, `role`, `permissions`; lock after 5 failed attempts), `POST /auth/forgot-password`, `GET /auth/email-confirmation`, `POST /auth/reset/password` (in the clone, require the emailed code, which fixes a known real-CRM security gap; "emails" are shown in a local dev mailbox page)
- **Campaigns:** `GET /campaigns/list`, `POST /campaigns/create` (JSON or multipart with logo), `GET /campaigns/get/{id}`, `POST /campaigns/update/{id}`
- **Campaign leads:** `POST /campaigns/{id}/leads/add`, `POST /campaigns/{id}/leads/import` (Excel/CSV), `POST /campaigns/{id}/leads/update/{leadId}`, `POST /campaigns/{id}/leads/status`, `POST /campaigns/{id}/leads/list`
- **Assignment:** `POST /campaigns/{id}/assignment`
- **Stats:** `GET /lead-statuses`, `GET /campaigns/{id}/lead-stats`, `GET /campaign-lead-stats`, `GET /dashboard/list`
- **Employees:** `POST /employees/list`, `POST /employees/create`, `POST /employees/update`, `GET /employees/get/{id}`, `GET /employees/dropdown-config`, `GET /employees/exists/email`, `POST /employees/status`, `GET /employees/getTopEmployeeId/{prefix}`, `GET /employees/org_list/{level}/{key}`, `GET /employees/member/{memberId}`
- **Members:** `POST /members/list`, `GET /members/get/{id}`, `POST /members/create`, `POST /members/update`, `POST /members/pre-create`, `POST /members/company`, `GET /members/validate-aadhaar/{phone}/{aadhaar}/{memberId}`
- **Company and org:** `GET /company-configs/get`, `POST /company-configs/save`, `GET /company-configs/org-hierarchy`, `POST /company-branch-configs/create`, `POST /company-branch-configs/update/{id}`, `GET /company-branch-configs/get/{id}`, `DELETE /company-branch-configs/delete/{id}`, `GET /company-branch-configs/zone/branch/list`, `POST /company-branch-configs/list`, `GET /departments/list`, `GET /departments/org-hierarchy`, `GET /departments/org-hierarchy/{level}`, `GET /pincode/lookUp/{pincode}` (seed a small fake pincode table)
- **Permissions:** `GET /app-permissions/allRoles`, `GET /app-permissions/{role}`, `POST /app-permissions/{role}` (in the clone, check permission here too, which fixes another known gap)
- **Files:** `POST /files/upload`, `GET /files/download`, `GET /files/signed-url`, `DELETE /files/delete` (local storage, owner check)
- **AI extraction:** `POST /ai/extract-metadata/{document-type}`: simulated or local OCR, labelled
- **Page config:** `GET /page/filter-options`, `GET /page/getResourceBundle`, `POST /page/saveResourceBundle`, `GET /page/getConfiguration`, `POST /page/saveConfiguration` (serve from local JSON, seeded from the real `ResourceBundle/` files)
- **Call records (for practice calls and Call-to-Lesson):** same fields as the real dialer webhook (Section 6.6), as an internal endpoint
- `GET /actuator/health`

Read each Java controller to confirm the exact method, path and body. If the frontend calls something the backend README doesn't list (for example `employees/dropdown-config`, `company-branch-configs/delete`), find it in the Java code; if it isn't there, add it to `docs/ASSUMPTIONS.md` and implement a safe version.

---

## 6. Business rules to copy exactly

### 6.1 Leads and campaigns
- **Lead:** name, phone (unique across all leads, normalised the way `PhoneNumbers` does), email, address, product. One lead can be in several campaigns, through campaign-lead links holding status, sub-status, assigned employee and assigned-at.
- **Statuses:** `UNALLOCATED` → `ACTIVE` (on assignment) → `CONVERTED` / `INACTIVE` / `VOID`. **Sub-statuses:** `HOT`, `WARM`, `COLD`, `RNR`, `NOT_INTERESTED`, `NOT_NOW`.
- Status changes are **manual**, with one exception (sir, 14-12-2026): a lead that stays in `VOID` for 3 months moves to `INACTIVE` automatically (daily job, written to lead history). Moving to `VOID` stays manual. Moving to `UNALLOCATED` clears the assignee and the sub-status. Moving to `CONVERTED` clears the sub-status. Bulk moves use `fromStatus` → `toStatus`, optionally limited to one employee, processed in batches.
- **Campaign:** name, category (required), priority `HIGH`/`MEDIUM`/`LOW`, campaign date, logo.
- **Lead import:** Excel/CSV with the header `Lead Name, Phone Number, Email Address` (see `reference/real-crm/backend/sample/`). Returns imported / duplicates / skipped counts plus a per-row outcome. An existing phone number counts as a duplicate.
- Audit fields (`created_by`, `updated_by`) always come from the logged-in user, never from the request.

### 6.2 Assignment
- **Round-robin** across the selected employees.
- First assignment sets `ACTIVE`; a reassignment keeps the current status.
- A lead already assigned to a different employee, without `isReassign`, fails with `LEAD_ALREADY_ASSIGNED`.
- Employees can come from an explicit list or from an employee filter. Leads can come from an explicit list or from a lead filter scoped to the campaign.
- Every assign, reassign and status change writes a `lead_assignment_history` row (from, to, by, at, reason, old status, new status), with the same reason texts as `ApplicationConstants`.

### 6.3 Auth, roles, permissions
- JWT (HS512 or similar) with claims `sub`, `employeeId`, `memberId`, `roles`. Login response `{ token, role, permissions }`. Account locks after 5 failed attempts. In the clone, a trainer can unlock it.
- Permission per API path from the `app_permission` / `api_permission` model, seeded from the real CSVs. Permission names follow `<page>-<action>`. Dashboard view is always granted, and campaign add/edit implies upload-leads, as in `screenPermissionDefinitions.js`.
- **Clone-only fake logins**, seeded: `admin` (all permissions), `supervisor` (campaigns, assign leads, execution, employees view), `trainee1`–`trainee5` (execution, dashboard, campaign view). Passwords are set by `python -m app.manage` and printed once, never hard-coded in docs.
- Branch scoping: a user sees only the branches their employee record and work assignment allow, as in `AuthorizationInterceptor`.

### 6.4 Employees, company, hierarchy, members
- Copy the field lists and rules from `crm-domain` (Employee, EmployeeExecution, EmployeeSupervision, Department, OrgHierarchy, CompanyConfig, CompanyBranchConfig) and their services.
- Org hierarchy: nation → state → zone → subzone → branch code → route. Department master: department → sub-department → designation → designation level.
- Members: individual / joint / company, with address, bank, occupation, nominee and documents. **KYC = COMPLETE** if any Aadhaar, PAN, Passport or Driving Licence number is present; otherwise INCOMPLETE. Duplicate checks on Aadhaar, PAN, and employee phone/email, with the real messages.
- Seed a realistic fake company: 1 company, ~2 states, 4 zones, 8 subzones, 12 branches, routes, the real-style department tree, 40 employees, 300 members.

### 6.5 Execution (dialer) page
The real Execution page still uses mock queue data (`mockQueueData.js`). In the clone, wire it to the backend:
- **Queue:** the logged-in trainee's `ACTIVE` leads in the selected campaign, with the same fields the mock uses (generated date, contact number, customer name, campaign, product, branch, zone, subzone, route, leads generated by, address, email, initiator, wings, allocated person, assigned date, status, follow-up date, remarks).
- **Calls are simulated:** the timer runs and nothing is dialled. Each call creates a call record (Section 6.6).
- **Dispose dialog:** keep the real UI exactly: Call Outcome (Connected - Interested, Connected - Not Interested, RNR, Call Back / Follow Up Required, Wrong Number, Line Busy), follow-up date/time for follow-up, Product / Scheme Interest, Disposition Remarks, Cancel / Save Only / Save & Next Lead. Also keep Break reasons and the action areas (View Profiles, Comments, Attachment, Call recording, WhatsApp, SMS, Email). WhatsApp, SMS and Email are **simulated**: they are saved to the activity log, never sent.
- **Saving a disposition** writes an activity log entry and updates the sub-status. ASSUMPTION — mapping to confirm with sir: Interested → HOT or WARM (the trainee picks), Not Interested → NOT_INTERESTED, RNR and Line Busy → RNR, Follow Up → NOT_NOW plus a follow-up date, Wrong Number → remark only. Status never changes from the dispose dialog; only Move does.

### 6.6 Call records
Same model as the real dialer webhook: callId, agentPhone, leadPhone, callDirection (OUTBOUND/INBOUND/UNKNOWN), callStatus (COMPLETED/MISSED/BUSY/FAILED/REJECTED/UNKNOWN), startTime, endTime, answeredAt, durationSeconds (derived when possible), campaignId, notes, recordingStatus (NOT_EXPECTED/PENDING/UPLOADED/FAILED). Upsert on callId: fill only empty fields.

### 6.7 Dashboard chart (exact)
Filter by lead creation date, strictly inside the range. Always 10 x-points, the last one at the end date. Interval: 1 day → hourly; ≤ 70 days → daily; ≤ 304 days → weekly; longer → monthly. Point i = start + round(i × totalUnits / 9). 5 y-bands, with the top tick rounded up to a clean value.

---

## 7. AI Trainer on top of the real CRM

Keep the trainer features, but rebuild them around the real screens and rules:

- **Trainer drawer:** mounted in the real `Layout`, available on every page; knows the current route.
- **Guided tours:** use `data-tour` ids on real elements (dashboard cards, lead lists and their Move/Assign/Allocate actions, assign-leads employee picker, campaign create/upload, Execution queue, call controls, dispose dialog, member detail, activity log).
- **Practice tasks** (YAML in `content/tasks/`), each **checked against the trainee's sandbox data**. Starter set:
  1. Create a campaign and import a lead file, then read the import summary (imported / duplicates / skipped).
  2. Assign 6 leads to 3 employees and check the round-robin result.
  3. In Execution, dispose a lead as "Call Back / Follow Up Required" with a follow-up date.
  4. Dispose a lead as RNR, then find it in the list with sub-status RNR.
  5. Move a Converted lead back to a user ("Reassign to Current User").
  6. Move a lead to Un-allocated, and see that its assignee and sub-status are cleared.
  7. Read a lead's assignment history and answer who moved it and when.
  8. Add a comment and an attachment to a lead's activity log.
  9. (Supervisor) Bulk-move one employee's Void leads to another user.
  10. (Admin) Create a role and give it only Execution and Dashboard.
- **Lessons, quiz, Remedial Tutor, teach-back, retest, Sure/Unsure.** Content in `content/en/`, then `ta/`, then `hi/`. All content teaches **only the real CRM**. Never state what scheme codes mean or are worth until sir confirms. Mark such text "needs confirmation".
- **Ask the Trainer:** RAG over approved content, with sources; says "I don't know" when the answer isn't covered.
- **Voice practice calls inside Execution:** a "Start practice call" button connects to an AI customer (5 personas: interested, doubtful about safety, price-sensitive, angry about a past problem, busy/callback). Push-to-talk, with typing as a fallback; voice consent first. After the call, the trainee uses the real dispose dialog. Score the conversation (greeting, correct facts, objection handling, compliance, next step) and check that the disposition matches what happened.
- **Readiness and sign-off:** per-task results, confident-but-wrong answers flagged first, supervisor sign-off.
- **Compliance Guard:** flags risky promises (guaranteed returns, asking for an OTP, and so on) and wrong facts, but only against **approved** facts.
- **Call-to-Lesson:** input is an uploaded recording or transcript plus call-record metadata (Section 6.6). Personal data is masked. It creates draft lessons and practice scenarios, which an admin must approve.
- **AI models:** install and use **Ollama** with a small model (try Gemma 4 E4B or Qwen3 8B). Speech-to-text: **faster-whisper** for English first, **IndicConformer** for Tamil and Hindi. Text-to-speech: **Indic Parler-TTS**. Browser speech features stay as the fallback. Measure real reply times with the model running.

---

## 8. Testing

- The copied frontend's Jest tests pass; add tests for the trainer UI.
- pytest: unit tests, contract tests for every endpoint (Section 5), and rule tests for Section 6.
- Playwright end-to-end: log in → dashboard → create a campaign and import leads → assign → Execution → dispose → Move → task check passes.
- Voice test set (when the user has the recordings): `tests/recordings/<lang>/<type>/` (git-ignored) with `manifest.csv`. Measure word error rate, Ask-the-Trainer accuracy, scoring agreement with sir, and reply time.
- Keep `docs/TEST_REPORT.md` up to date, with honest notes on what was and wasn't measured.

---

## 9. Phases for this rework

Stop at the end of each phase and wait for "done".

### Phase A — Plan and gap report (no code changes)
- Create branch `real-crm-clone`. Move the old docs to `docs/archive/`.
- Write `docs/REAL_CRM_GAP_REPORT.md`: every route, screen, API endpoint and rule of the real CRM, what the current clone has, and what will be removed, kept or rebuilt.
- Write `docs/PLAN_REAL_CRM.md`: the steps for Phases B–G.
- **Done when:** the user has read both files and says "done".

### Phase B — Copy the real frontend, remove the legacy modules
- Delete the legacy admin modules, the Figma CRM module, and their seeds, tasks, lessons and tests.
- Copy the real frontend into `apps/web/`. Add the training strip. Turn off IAP. Make it start against a stub backend.
- **Done when:** the copied app opens, the login page looks exactly like the real one, and its own Jest tests pass.

### Phase C — Clone backend, part 1: platform
- Auth, roles and permissions, company, branch, department, hierarchy, pincode, page config, files, employees, members (with KYC and duplicate rules). Seed data. Contract tests.
- **Done when:** the user can log in with each fake login, and every Admin and HR screen works with fake data and the right permissions.

### Phase D — Clone backend, part 2: campaigns, leads, Execution
- Campaigns, lead add/import, lists and filters, assignment (round-robin), status moves, history, stats, dashboard chart rules, call records. Execution wired to real data with simulated calls and dispositions.
- **Done when:** a supervisor creates a campaign, imports leads and assigns them; a trainee works the queue in Execution and disposes leads; the dashboard counts and chart update correctly; Playwright flow passes.

### Phase E — AI Trainer on the real screens
- Drawer, tours, the 10 starter tasks with data checks, lessons, quiz, Remedial Tutor, Ask the Trainer, readiness, supervisor sign-off, content admin with draft/approved.
- **Done when:** trainee1 completes the learning path and all 10 tasks pass, and the supervisor signs them off.

### Phase F — Voice practice calls
- Install Ollama and the speech models. Practice calls inside Execution, in English, then Tamil, then Hindi. Scoring plus the disposition check. Real reply-time measurement.
- **Done when:** a full voice practice call plus disposition works in all three languages, with a score.

### Phase G — Compliance Guard, Call-to-Lesson, final testing
- Rebuild both features on the real data model. Run the full test suite. Update README, USER_GUIDE, TEST_REPORT and PILOT_PLAN.
- **Done when:** all tests pass and the docs are ready for sir.

---

## 10. Open questions for sir (repeat at the end of every phase until answered)

1. Is the real Execution dispose dialog final, and is the disposition → sub-status mapping in Section 6.5 right?
2. What are scheme codes like 3x30, 4x40 and 5x50 worth? **Partly answered (14-12-2026):** they are chit fund schemes; amounts and durations still unconfirmed, never state them.
3. ~~Should leads ever move to Void or Inactive automatically?~~ **Answered (14-12-2026):** Void by hand; Void → Inactive automatically after 3 months.
4. ~~Is it OK to reuse the real frontend code?~~ **Answered (14-12-2026): approved.**
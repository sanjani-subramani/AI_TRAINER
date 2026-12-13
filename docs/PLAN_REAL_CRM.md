# Plan: rebuild the training clone on the real CRM code (Phases B–G)

Branch: `real-crm-clone`. One commit per step. Tests run at the end of each phase.

## Phase B — copy the real frontend, remove legacy

1. Delete the legacy v1 web app (`apps/web`), its legacy API routers, seeds and tests, and the ops/accounts/legal content.
2. Copy `reference/real-crm/frontend` into `apps/web`. Leave out `node_modules`, `test-report*`, `workspace/` and `.env*`.
3. Write fresh `.env.development` and `.env.example`, pointing the proxy at `http://localhost:8000`.
4. Make the allowed changes, each listed in `docs/REAL_CODE_CHANGES.md`:
   - training strip in `Layout`;
   - IAP event off;
   - remove the mock logins;
   - scrub real-looking sample data.
5. Use npm for `apps/web`, from its own `package-lock`. Remove it from the pnpm workspace.
6. Run the Jest tests until they pass, then build.

## Phase C — Python clone backend, platform

1. Write the new `apps/api`:
   - FastAPI with an `ApiResponse` envelope and the error mapping;
   - SQLAlchemy models carrying `sandbox_id`;
   - Alembic baseline;
   - SQLite by default, `DATABASE_URL` for PostgreSQL.
2. Auth: JWT HS512, lockout, roles and the permission interceptor, seeded from the real CSVs. Add forgot/reset password with an emailed code and a dev mailbox.
3. Org: company config, branches, departments, org hierarchy, pincode, page config (resource bundles).
4. Employees: list/search, create, update, status, email check, top id, org list, member lookup, dropdown config.
5. Members: list, get, create, update, pre-create, company, Aadhaar validation, KYC and duplicate rules.
6. Files: local storage with an owner check. AI extract: simulated and labelled.
7. Seed data:
   - Faker `en_IN` with a fixed seed;
   - 1 company, 2 states, 4 zones, 8 subzones, 12 branches with routes, departments, 40 employees, 300 members;
   - fake logins `admin`, `supervisor`, `trainee1`–`trainee5`, with passwords set by `python -m app.manage`.
8. Sandboxes: one per trainee, reset on demand. Supervisors and admins can view a trainee's sandbox.
9. Contract tests for every endpoint.

## Phase D — campaigns, leads, Execution

1. Campaigns: create, update, get, list (JSON and multipart), with lead import from CSV/XLSX (also PDF/DOCX text, best effort).
2. Leads: add, update, status (single and bulk), list/search, assignment (round-robin), history.
3. Stats: lead statuses, per campaign, all campaigns plus the chart, and `/dashboard/list` (all 8 scenarios).
4. Call records: internal upsert endpoint.
5. Clone-only `/trainer/crm/*`: Execution queue, simulated call start/end, disposition, activity log (comment, attachment, simulated WhatsApp/SMS/Email), assignment history.
6. Wire the Execution page and ActivityLogsSection to these. Add the HOT/WARM pick for "Interested".
7. Rule tests plus a Playwright flow.

## Phase E — AI Trainer

1. Trainer drawer in `Layout` (`src/trainer/`), aware of the current route. Services live in `src/services/trainer/`.
2. Tours using `data-tour` ids on the real elements.
3. The 10 starter tasks in `content/tasks/real_crm.yaml`, each checked against sandbox data.
4. Lessons (en first, then ta and hi), quiz with Sure/Unsure, Remedial Tutor, teach-back, retest, Ask the Trainer (RAG with sources).
5. Readiness, supervisor sign-off, content admin (draft/approved).

## Phase F — voice

1. Practice call button inside Execution, with 5 personas, push-to-talk plus typing, and consent.
2. Scoring, plus a check that the disposition matches the call.
3. Try to install Ollama and the speech models, then measure reply times. Fall back honestly if they can't be installed.

## Phase G — Compliance Guard, Call-to-Lesson, final

1. Compliance Guard against approved facts. Call-to-Lesson with call-record metadata, masking and approval.
2. Full test run. Update README, USER_GUIDE, TEST_REPORT, PILOT_PLAN, ASSUMPTIONS and PROGRESS.

# Assumptions in the real-CRM training clone (v2)

Everything the real code does **not** settle. Each item has a safe default in the clone and is marked in code with
`ASSUMPTION A-1xx`. Status: `open` = waiting for sir · `confirmed` · `changed`.
The v1 (Figma-era) list is kept in `docs/archive/ASSUMPTIONS_v1.md` for history only.

## Questions only sir can answer (CLAUDE.md section 10)

| # | Assumption (what the clone does today) | Where | Status |
| --- | --- | --- | --- |
| A-100 | Disposition → sub-status: Interested → HOT or WARM (trainee picks), Not Interested → NOT_INTERESTED, RNR and Line Busy → RNR, Call Back / Follow Up → NOT_NOW + follow-up date, Wrong Number → remark only. The dispose dialog never changes the status. | Phase D: `services/execution.py` | open |
| A-113 | Scheme codes 3x30 / 4x40 / 5x50: the clone shows them exactly as the real dispose dialog does and **never** explains what they mean or are worth. Lesson text about them is marked "needs confirmation". | Execution dialog, `content/` | open |
| A-114 | Leads never move to Void or Inactive automatically; only a person using Move does it (same as the real code). | campaigns service | open |
| A-115 | Reusing the real frontend code inside the training app is allowed. | `apps/web` | open |

## Gaps in the real code (clone picks a safe version)

| # | Assumption | Where | Status |
| --- | --- | --- | --- |
| A-101 | `GET /employees/dropdown-config` is listed by the frontend but missing in Java and unused by any screen. The clone returns the option lists (departments, designations, levels, roles, branches) in the normal envelope. | `routers/employees.py` | open |
| A-102 | `DELETE /company-branch-configs/delete/{id}` is listed by the frontend but missing in Java. The clone refuses while employees work at the branch, otherwise removes the branch and its routes. Guarded by `branch-edit` (extra clone-only api_permission row). | `routers/company.py`, `seed/builder.py` | open |
| A-103 | The real CRM has no API for lead activity (comments, attachments, dispositions, WhatsApp/SMS/Email) or for reading assignment history; its Execution page uses mock data. The clone adds `/trainer/crm/*` endpoints for these. | Phase D | open |
| A-104 | `/api/v1/app-permissions/**` is public in the real interceptor. The clone checks the role permission there too (known gap fix). | `core/auth.py` | open |
| A-105 | The real company member name, operation name and corporate sub-zone come from server settings we do not copy. The clone uses "Practice Chits Pvt Ltd" / "PRACTICE HQ" and no sub-zone. | `routers/company.py` | open |
| A-106 | `POST /company-branch-configs/update/{id}` reads the id from the body in Java; when the body has no id the clone uses the path id. | `routers/company.py` | open |
| A-107 | Real KYC check only knows `DRIVING LICENSE`, but the real UI sends `DRIVINGLICENCE`. The clone counts every spelling of driving licence, as CLAUDE.md 6.4 asks. | `services/members.py` | open |
| A-108 | The real duplicate-email check for employee members looks in `email_unique_code` (never an email), so it never fires. The clone compares with the employee email id (the evident intent). | `services/members.py` | open |
| A-109 | When an employee gets a new route, the real code copies a branch row whose route is empty; seeded branches always have routes, so the clone copies any row of that branch. | `services/employees.py` | open |
| A-116 | Branch scoping: the real backend computes the user's branches but only `zone/branch/list` uses them. The clone does the same; other lists are not filtered by branch. | `core/auth.py` | open |
| A-117 | The real reset-password endpoint needs only the user name. The clone also needs the emailed code (security fix). The "email" lands in the local dev mailbox (`GET /trainer/dev/mailbox?userName=`). | `routers/auth.py` | open |
| A-118 | New employees in the real CRM get a fixed initial password. In the clone, practice employees are data only and cannot log in; only the training logins can (passwords set by `python -m app.manage`). | `services/employees.py` | open |
| A-119 | Aadhaar extraction (Vertex AI) is **simulated**: it returns empty fields with a "simulated" note, so the trainee types the details. | `routers/files.py` | open |
| A-120 | GCS signed URLs become short-lived local links (`/trainer/files/signed`, 15 minutes). Download and delete only work inside the caller's own sandbox (owner check). | `routers/files.py` | open |
| A-121 | The real dialer webhook (`/api/v1/webhook/dialer/call-record`) is public. In the clone it needs a training login, so each call record lands in that trainee's sandbox; recording upload is refused (calls are simulated). Practice calls create records through `/trainer/crm/calls/*`. | `routers/execution.py` | open |
| A-122 | On the Execution page a trainee may only call, dispose or comment on leads assigned to them (`LEAD_NOT_ASSIGNED` otherwise); supervisors and admins may work any lead in their own sandbox. | `services/execution.py` | open |
| A-123 | Bad enum values (priority, lead status) and bad dates return 400 `VALIDATION_ERROR` with a plain message; the real Spring messages for unreadable JSON are not copied word for word. | `services/campaigns.py`, `routers/campaigns.py` | open |
| A-124 | Day boundaries for the dashboard (date filters, chart points) use Asia/Kolkata. The real backend uses the server's default time zone. | `services/stats.py` | open |
| A-125 | Execution queue: "Wings" shows the assigned employee's sub-department, "Initiator" shows who created the lead, queue is sorted by follow-up date then assigned date. The real page has only mock values for these. | `services/execution.py` | open |
| A-126 | CLAUDE.md 6.3 gives trainees only Execution, Dashboard and Campaign view, but starter tasks 1, 2, 9 and 10 need campaign, assign and role rights. The trainee role (CRM_DIALER) stays exactly as listed. Instead, in their **own sandbox only**, a trainee can switch "Practise as: Telecaller / Supervisor / Admin" from the Trainer drawer; the real screens then show what that role sees. Supervisors and admins check the results. | Phase E: `routers/trainer.py` | open |
| A-127 | Readiness: overall = 40% tasks + 30% quiz mastery + 30% practice-call average; minus 10 points for each confident mistake on a compliance topic. Mastery = last 4 answers per topic; 75% needed (90% and no confident mistakes on compliance and scheme-code topics). Sign-off gate: all 10 tasks, every topic mastered, risky topics clean, practice calls average 70+ with 3+ customer types. A supervisor can approve before the gate only with a written note. | `services/trainer/readiness.py` | open |
| A-128 | Ask the Trainer answers only from content an admin has **approved** in the Content tab. A fresh install has nothing approved, so it says "I don't know" until the admin reviews the lessons and `facts/approved_facts.json`. | `routers/trainer.py`, `apps/ai/app/rag.py` | open |
| A-129 | Compliance Guard: no money figure or percentage is approved yet (`approved_numbers` is empty), so **every** amount said to a customer is flagged, with or without a rupee sign, and explaining a scheme code is flagged. Safe phrasings ("I will confirm that and call you back", a follow-up time) count as good handling. The phrase list is a draft for the compliance owner. | `apps/ai/app/compliance.py` | open |
| A-130 | Tamil and Hindi: only the compliance and dispose-flow lessons are translated, as machine-assisted drafts marked for review by a native speaker. CRM button and field names stay in English, as on the real screens. Other lessons show in English. | `content/ta/`, `content/hi/` | open |
| A-131 | A supervisor views a trainee's practice data on the real screens through the Trainer drawer (Trainees → "View this trainee's practice data"); the browser tab then sends `X-Training-Sandbox` and the strip turns blue with "Stop viewing". Changes are refused (read-only). | `services/api/axios.interceptor.js`, `trainer/TrainingModeStrip` | open |
| A-132 | Practice task checks look only at rows created or changed in the trainee's own sandbox **after** they press Start; a passed task stays passed if they restart it. Task 7 picks one of the trainee's Active leads with a first-assignment entry when they press Start. | `services/trainer/task_checks.py` | open |
| A-133 | Practice calls: the 5 AI customers never state or ask for scheme amounts. The correct move when asked for numbers, charges or safety guarantees is to acknowledge, offer a branch visit and say "I will confirm and call you back". Persona Tamil/Hindi lines are machine-assisted drafts. | `content/personas/*.yaml` | open |
| A-134 | Practice-call score (100): greeting 15, correct facts 20 (no unapproved figure or scheme explanation), objections 20, compliance 20, next step 10, disposition 15. The disposition check reads what the trainee actually saved in the real Dispose dialog after the call started: a connected outcome (5), the outcome that fits whether the customer agreed (5: agreed → Call Back/Follow Up or Connected-Interested; refused → Follow Up or Not Interested), and the details (5: remark, future follow-up date, Hot/Warm when Interested). Weights are a draft for sir. | `apps/ai/app/roleplay.py` | open |
| A-135 | Reply speed (measured on this laptop's CPU, no GPU): Qwen3 8B re-phrases the AI customer's lines in **English only** (median 6.7 s). Tamil and Hindi use the scripted draft lines (about 0.15 s), because the LLM took 20-25 s per reply in those languages (`ROLEPLAY_LLM_LANGUAGES` changes this). Qwen3 4B was tried and dropped: it wrote its reasoning into the reply. | `apps/ai/app/config.py`, `apps/ai/eval/reply_times.py` | open |
| A-136 | Speech-to-text: with `STT_ENGINE=faster-whisper` the microphone clip goes to the local faster-whisper "small" model and is never stored. Otherwise the browser's own speech recognition is used; Chrome and Edge may send that audio to the browser maker's online service, and the consent text says so. Typing always works. IndicConformer (Tamil/Hindi speech-to-text) and Indic Parler-TTS were **not installed** (multi-GB downloads, need a GPU to be usable); the browser's voices read the customer's replies aloud. | `apps/ai/app/speech.py`, `trainer/PracticeCall` | open |
| A-137 | A practice call runs on one of the trainee's own Active queue leads and uses the same simulated call record as a normal Execution call; supervisors viewing a trainee's data cannot start one. | `apps/api/app/routers/practice_calls.py` | open |

## Practice data

| # | Assumption | Where | Status |
| --- | --- | --- | --- |
| A-110 | Lead products are free text in the real CRM. Seed uses neutral names (Chit Savings Plan, Chit Investment Plan, General Inquiry), no scheme values. | `seed/data.py` | open |
| A-111 | Department tree, branch list, states (Karnataka, Tamil Nadu), role names (Supervisor, CRM_DIALER) and the org-chart heads are invented but realistic. | `seed/data.py`, `seed/builder.py` | open |
| A-112 | Extra trainees added with `app.manage add-trainee` act as trainee1's employee record inside their own sandbox. | `manage.py` | open |

# KCPL Training Clone + AI Trainer — Project Brief for Claude Code

Read this whole file before doing anything. It is the single source of truth for this project. Re-read the relevant section at the start of every phase.

---

## 1. Mission

Build a **training copy ("clone") of the Kodachadri Chits (KCPL) CRM/ERP**, end to end, with an **AI Trainer layered on top of it**.

- New staff (telecallers, DSR sales staff, collection agents, operations staff) **train on this app first**, then move to the real CRM for live work.
- The clone must **look and behave like the real CRM**: same menus, screens, fields, buttons and flows.
- It runs on **its own backend and its own fake data**. It **never connects to the real CRM** and never holds real customer data.
- The AI Trainer guides trainees through the cloned screens, gives practice tasks that are checked automatically, runs voice roleplay calls with an AI customer, scores them, and tracks readiness until a supervisor signs them off.

Owner: Sanjani (intern, QCerebrum). Reviewer: her supervisor ("sir"). Client: Kodachadri Chits Pvt Ltd (Bengaluru, Karnataka).

---

## 2. How we work (follow strictly)

1. **Phase by phase.** Do only the current phase (Section 11). At the start of a phase, explain in simple English: what you will build, why, and how the user will test it. Then build it.
2. **Small steps inside a phase.** Finish one step, run it, check it, commit, then go to the next.
3. **End of every phase:** stop and give (a) what was built, (b) exact commands to run it on Windows, (c) a numbered checklist the user should click through to test, (d) anything that is a guess and needs sir's confirmation. Then **wait for the user to type "done"** before starting the next phase.
4. **Explain simply.** The user is learning. Use plain words, short sentences, and say *why* for each decision.
5. **Be honest.** Never say something works unless you ran it. Label anything simulated as simulated. Never claim the clone matches the real CRM where you only guessed.
6. **Git:** one repo, commit after each step with a clear message. Don't push unless the user asks.
7. **Unknown business rules:** do not invent silently. Write them in `docs/ASSUMPTIONS.md`, mark the code with `// ASSUMPTION:` (or `# ASSUMPTION:`), pick a sensible default, and list them for the user at the end of the phase.
8. **Ask before** any destructive command, installing paid tools, or anything touching the real CRM.

---

## 3. Hard rules

- **Never connect to, scrape or submit anything on the real CRM** from code. The live dev site (`https://dev.mykcpl.com/admin/`) is for the user to look at by hand for reference only. Never store its login in the repo.
- **No real data.** All names, phones, Aadhaar/PAN, addresses, amounts are generated fake data (Faker `en_IN`). Never copy names or numbers seen on the live site or in Figma sample rows beyond generic placeholders.
- **Free tools only.** Open-source models and free tiers. No paid APIs.
- **Training mode banner** on every page: a thin strip saying "TRAINING MODE — practice data, not the real CRM".
- **Real call recordings** (later phases) stay on the local machine, are masked, and are never sent to any online API.
- Only Apache-2.0 / MIT / BSD licensed models and libraries in the product. Non-commercial models (e.g. IndicF5) are allowed only in test scripts.

---

## 4. Tech stack

### Frontend — `apps/web`
- React 18 + Vite + **TypeScript**
- **MUI (Material UI)** with a custom theme built from the Figma tokens (Section 6)
- React Router with **HashRouter**, using the **same route paths as the live CRM** (Section 7) so the clone feels identical
- Zustand (UI/session state), TanStack Query (server data), React Hook Form + Zod (forms), Recharts (charts), dayjs (dates, `DD-MM-YYYY` and `DD/MM/YYYY` as in the CRM), Axios
- Tests: Vitest + React Testing Library; Playwright for end-to-end flows

### Backend (clone) — `apps/api`
- Python 3.11, **FastAPI**, SQLAlchemy 2, Alembic migrations, Pydantic v2
- **PostgreSQL 16 + pgvector**, Redis (sessions, queues), MinIO (S3-compatible file/audio storage)
- JWT auth, role-based permissions mirroring the CRM's "Roles & permission" screen
- **Sandbox per trainee:** every business table has a `sandbox_id`; each trainee works in their own copy of the seed data and can reset it with one click
- Seed generator (Faker `en_IN`, fixed random seed) that creates a realistic company: branches, employees, schemes, groups, members, leads, campaigns, receipts, auctions
- Tests: pytest

### AI service — `apps/ai`
- Python 3.11, FastAPI, separate process so the clone runs without a GPU
- **LLM:** via an OpenAI-compatible adapter. Default **Ollama** locally (try `gemma` 4 E4B/12B, `qwen3:8b`; test `sarvam-30b` on free Colab/Kaggle GPU). Optional free API tiers (Groq/Gemini) **only for staged/fake data**
- **Speech-to-text:** AI4Bharat **IndicConformer** (Tamil, Hindi), **faster-whisper** (English, mixed speech). Browser Web Speech API as a free fallback for staged data
- **Text-to-speech:** AI4Bharat **Indic Parler-TTS** (Apache-2.0); browser `speechSynthesis` as fallback
- **Turn detection:** Silero VAD
- **RAG:** BGE-M3 embeddings + pgvector; answers only from approved content, always with sources
- **Roleplay flow:** LangGraph state machine
- Evaluation: `jiwer` (word error rate), pytest; optional Langfuse (self-hosted) for tracing

### Dev and packaging
- Monorepo: `apps/web`, `apps/api`, `apps/ai`, `packages/shared` (types), `content/` (training content), `tests/recordings/` (git-ignored audio), `docs/`
- `docker-compose.yml` for Postgres+pgvector, Redis, MinIO (Docker Desktop on Windows). Provide a no-Docker fallback in the README
- `.env.example` for all settings; never commit `.env`
- Windows-friendly commands in every README (PowerShell)

---

## 5. Architecture

```
Trainee / Supervisor / Admin (browser)
        │
        ▼
apps/web  ── cloned CRM screens (same menus & routes)
        │      + AI Trainer drawer on every screen (tours, tasks, ask, roleplay)
        │  REST + WebSocket (live audio)
        ▼
apps/api  ── clone backend: auth, roles, sandbox data, business rules,
        │      task engine (checks trainee results), readiness, content admin
        │
        ├── PostgreSQL + pgvector (clone data, trainer data, content embeddings)
        ├── Redis (sessions, jobs)      ├── MinIO (attachments, audio)
        ▼
apps/ai   ── STT (IndicConformer / faster-whisper), TTS (Indic Parler-TTS),
               VAD (Silero), LLM (Ollama), RAG, roleplay (LangGraph), scoring
```

### The AI Trainer layer (how it sits "on top" of the clone)
- **Trainer drawer:** a right-side panel available on every cloned page ("AI Trainer"). It knows the current route and screen.
- **Guided tours:** every important element in cloned screens gets a stable `data-tour="..."` id. Tours highlight elements step by step and explain them in English, Tamil or Hindi.
- **Practice tasks:** defined as YAML in `content/tasks/` (goal, starting seed, hints, and **checks against the sandbox database**, e.g. "lead L-102 has stage = In progress, tag = Hot, follow-up date set"). The trainee is graded on the **result in the data**, not on clicks.
- **Quiz + Remedial Tutor:** quiz finds weak topics, reteaches only those (lessons under 2 minutes), teach-back (typed or spoken), retest with new questions.
- **Ask the Trainer:** grounded answers (RAG) from `content/`, with sources; says "I don't know" when not covered.
- **Voice roleplay:** inside the cloned dialer, "Start practice call" connects to an AI customer instead of a real phone. The AI customer has personas and speaks English, Tamil, Hindi (and mixed speech). After the call the trainee fills the real disposition form, and both the conversation and the disposition are scored.
- **Readiness:** per role and per task; "Sure/Unsure" confidence on answers; confident-and-wrong on risky topics is prioritised; supervisor gives final sign-off.

---

## 6. Design system (from Figma "Foundation")

Colours (from Figma "Colours & Typography", node 704-48874):

| Token | Hex |
| --- | --- |
| Primary (navy) | `#072E77` |
| Primary dark | `#110054` |
| Secondary / brand orange (header, active menu, primary buttons) | `#FF4A00` |
| Border | `#E3E3E3` |
| Success | `#34C85A` |
| Error | `#FF3B30` |
| Text | `#222B45` |
| Table divider | `#F0F2F3` |
| Link | `#2F80ED` |

Typography: **Open Sans** (Light, Regular, SemiBold, Bold, ExtraBold). Sizes / line heights: 44/55, 36/45, 28/35, 24/30, 20/26, 18/24, 16/24, 14/22, 12/22.

Layout seen in the CRM: orange top bar (logo "KFT" / "Kodachadri chits pvt ltd", clock with date, financial-year picker e.g. 2026-2027, favourite star, notifications bell, user menu, settings gear); a left **module rail** (Operation, Accounts, HR, Audit, Legal) and an expandable **side menu** per module; white cards on a light grey background; tables with column menus; confirmation dialogs ("Are you sure you want to continue?", "This action cannot be undone"); success/warning/error toasts.

Pull exact spacing, components and icons from Figma (see `docs/FIGMA_SCREENS.md`). If the Figma MCP tools are not available in this session, ask the user to connect the Figma connector or to export screenshots of the screen being built.

**Figma call limit:** the user's Figma account (View seat) has a limit on MCP tool calls, and it can run out mid-session. Use Figma calls sparingly: one `get_screenshot` per screen you are building, `get_design_context` only for complex screens, never `get_metadata` on whole pages (they are huge). When the limit is hit, stop and ask the user to export screenshots (PNG) of the needed frames into `docs/figma/`.

---

## 7. What to clone — live CRM menu map (`#/` hash routes)

Observed read-only on the live dev site (admin login). Mirror these menus and paths exactly.

**Header / Settings (gear menu):** Company view `#/company-view` · Branch `#/branch-list` · Department `#/department` · Organization hierarchy `#/organization-hierarchy` · Collection bucket `#/Collection-bucket` · Document KYC `#/document-kyc` · SMS configuration `#/sms-configuration` · Roles & permission `#/roles-permission` · Financial year selector (2014-2015 … 2026-2027). Home dashboard `#/dashboard` with phone-number search, Celebration Wall, Trending Now, Monthly Achievers.

**Operation**
- Dashboard `#/dashboard`
- Creation: Scheme `#/create/scheme` · Group `#/create/group` · Generate payable `#/generatepayable` · Proxy Form `#/proxy-form-list`
- Receipt `#/dashboard/directReciept`
- Auction: Post auction `#/auction/auctioninformation/1` · Live auction `#/auction/auctioninformation/2` · SB list `#/auction/auctioninformation/3`
- Guarantor details: Minute form `#/minute-form` · Add guarantor `#/document-dept-gaurantor?pageFrom=navPage` · Approve guarantor `#/document-admin-list?pageFrom=navPage` · Secondary approval `#/document-super-admin-list?pageFrom=navPage`
- Payment voucher: SB & ASB `#/paymentinformation/1` · Repayment `#/paymentinformation/3` · Other `#/paymentinformation/2`
- Paid voucher list: SB & ASB `#/paymentvoucher/SB` · Repayment `#/paymentvoucher/REPAYMENT` · Other `#/paymentvoucher/OTHER?subPage=CC`
- Collection: Due list `#/collection/duelist` · Unsettle report `#/collection/dailyunsettle` · Settle report `#/collection/dailycollectionreport` · Agent transfer `#/agent-transfer` · Autopay `#/autopay`
- Report: Enrollment `#/enrollment` · Request information `#/requestInfo` · Group business `#/group-bussiness` · Agreement `#/agreement-list` · Member list `#/member-list` · Website enquiry report `#/chit-plan-enquiry` · Processing list `#/Async-Processing-List`

**Accounts**
- Creation: Add vendor `#/vendor-list` · Bank `#/bank-list` · Group & Ledger creation `#/group-creation` · Charges `#/configured-charges` · GST & TDS `#/gst-tds`
- Transaction: Add FD `#/fd-list` · Bank deposit `#/deposite-list` · Bank withdrawal `#/withdrawal-list` · General payment `#/general-payment-list` · Petty cash payment `#/petty-cash-list` · General receipt `#/general-receipt-list` · Journal voucher `#/journal-voucher-list` · Contra voucher `#/contra-voucher-list` · Add expense/Asset (route unknown) · CDR (route unknown) · Bank reconciliation `#/collection/banksummary` · Ledger view `#/accountledger-view` · Posting (route unknown)
- Report: Cash in hand `#/cashledger-view` · Petty cash `#/pettycashledger-view` · Cheque in hand `#/chequeledger-view` · Bank book `#/bank-accountledger-view` · GST report (route unknown) · P & L `#/p-l` · Balance sheet `#/balance-sheet` · Trial balance `#/trail-balance` · Day book `#/day-book` · Sales register `#/total-commission` · Cash book `#/cash-book` · CDR `#/cdr-summary`
- Paid list: Advisor paid list `#/advisor-paid-list` · Vendor paid list `#/vendor-paid-list`

**HR**
- Employee: Employee creation `#/employee-list` · Advisor list `#/advisor-list` · Employee camp list `#/em-list`
- Incentive `#/incentives` · Holiday `#/holiday-info` · Designation `#/designation` · Dynamic assign value `#/dynamic-assigned-value` · Report (sub-items not yet seen)

**Audit:** Scheme `#/create/scheme?PageFrom=audit` · SB list `#/auction/auctioninformation/3?PageFrom=audit`

**Legal:** Dashboard `#/legal-prospect/legal-dashboard` · Legal prospect: Legal prospect report `#/legal-prospect/legal-prospect-report` · SF case-wise report `#/legal-prospect/suite-case-wise-report` · SF subscriber-wise report `#/legal-prospect/subscriber-suit-file-report`

**DSR / telecalling CRM (not visible in the admin login — clone from Figma "DSR application" page).** Use a new module "CRM" in the rail with routes under `#/crm/...`:
- Supervisor dashboard: counts All / Un-allocated / Active / Converted / Void / Inactive (with % change), "All campaign" 7-day line chart, campaign donut by channel, un-allocated campaign list with Assign
- Campaigns: list, Add new campaign (name, category, priority, created date, logo, upload leads), active campaign list with Hot/Warm/Cold per campaign
- Allocation: per-employee lead counts, Allocate / Move (to another user, to un-allocated, to inactive), employee picker filtered by Nation/State/Zone/Subzone/Branch/Route (select up to 200)
- Lists: Un-allocated, Active, Converted, Void, Inactive, Daily sales report
- Lead page ("Report"): member details (contact, name, address, email, product e.g. 3x30, initiator, wings/department, branch, allocated person, assigned date, status, next follow-up date, remarks), activity logs with Add comment / Add attachment / **Add Voice**, communication history with call recording playback
- **Dialer bar** (floating): Break, expand, total time today, more menu, Dispose lead, Action on number (prev/next number), Call button with timer
- **Dispose lead flow** (implement exactly):
  1. "Was call connected?" → **Redial** / **Not connected** / **Yes connect**, with "Time elapsed".
  2. Not connected → reason (one of): Phone switched off; Out of coverage area; Busy on another call; Did not answer; Rejected the call; Ringing, but no response; Wrong number / Number not in service; Customer unavailable / not near phone; Called outside working hours; Do Not Disturb (DND) activated. Show "N call remaining". After 3 failed attempts → lead goes to **Void**.
  3. Connected → **Stage**: In progress / Lost / Converted.
     - In progress → tag Hot / Warm / Cold / Other; next action "Next follow up date".
     - Lost → tag: Call not connected / Already purchased / Lost to competition / Not interested; next action "Move lead to other campaigns?".
     - Converted → select product (scheme code).
  4. Action areas: Comments, Attachment, Call recording, WhatsApp, SMS, Email.
- Lead lifecycle: Un-allocated → Active → Converted, or Void after 3 failed attempts, or Inactive after 3 months without progress (ASSUMPTION to confirm).

**Out of scope for now** (Figma pages exist): collection **Agent mobile app**, **customer (User) mobile app**. Clone later only if the user asks.

---

## 8. Domain glossary (chit-fund basics for the clone)

- **Chit scheme / group:** a savings group. Members pay a monthly installment; each month an **auction** decides who takes the pooled amount ("prized subscriber"). Scheme codes seen: `3x30`, `4x40`, `5x25`, `6x40`, `9x60` (exact meaning of each number: ASSUMPTION — confirm with sir). Figma sample amounts include values like 10 lakhs and 50 lakhs; use realistic chit values (₹1–50 lakh) for seeds.
- **Member types:** individual, joint, company (proprietorship, partnership, others), with nominee, KYC (Aadhaar, PAN), occupation/employment details.
- **Member chit statuses seen:** Vacant, Prized subscriber, NPS, SB, ASB, APS, SF (suit file), Terminated, Transferred, Cancelled.
- **Receipts:** cash, UPI, NEFT/RTGS, cheque, NACH, wallet, multiple payment, auto-pay; BP adjustment, advance receipt adjustment.
- **Auction:** bid form, live bid, minimum bid, post auction, re-auction, bid cancel (before/after allocation), SB payable list, foreman auction.
- **Documents/guarantors:** surety types (personal, asset, government, private, ITR), approval and secondary approval.
- **Org hierarchy:** Nation → State → Zone (e.g. KA-Zone 1) → Subzone → Branch (e.g. YPR, SGR, SMG, RMN, DSH, RNR) → Route. Departments ("wings"): Direct sales, Digital marketing, Document collection, Business development, Sales and collection, Recovery, Accounts & admin, Audit & compliance, Legal.
- **Commission / GST:** foreman's commission 5% and GST 18% were seen in an earlier QCerebrum config (ASSUMPTION — confirm).
- All business rules you cannot confirm from Figma or the live site go into `docs/ASSUMPTIONS.md`.

---

## 9. Training content and languages

- Languages: **English first, then Tamil, then Hindi** (build and test in this order). Note: the client is in Karnataka; Kannada may be requested later — keep i18n ready.
- UI strings via i18n (`react-i18next`); training content files per language under `content/<lang>/`.
- Content is **draft until approved** by Kodachadri's manager and sir. Show a "Draft content" label until a content item is marked approved.
- Content types: lessons (Markdown, < 2 min read), quizzes (YAML), tasks (YAML), roleplay personas (YAML), approved scheme facts (CSV/JSON — numbers are never generated by the LLM).

---

## 10. Testing with voice recordings

- Test set: **105 recordings** — per language: 20 short customer questions, 5 full mock calls (personas: interested, doubtful about safety, price-sensitive, angry about a past problem, busy/callback), 10 agent answers (5 good, 5 poor). Plus up to 30 real dialer calls (10 per language) only after approval.
- Folder: `tests/recordings/<lang>/<type>/` (git-ignored). File name: `lang_type_persona_speaker_nn.wav`. A `manifest.csv` holds the exact transcript of each file.
- Scripts in `apps/ai/eval/`: word error rate per model and language, Ask-the-Trainer accuracy (50 questions), scoring agreement with a supervisor's ranking, reply latency.
- Targets (proposed): WER < 20% Tamil/Hindi and < 12% English on clean clips; ≥ 90% correct grounded answers with no invented numbers; ≥ 80% agreement with supervisor on scoring; AI customer replies in < 3 s; Compliance Guard catches ≥ 9 of 10 planted risky statements.

---

## 11. Roadmap — phases and acceptance criteria

Work strictly in this order. Stop at the end of each phase and wait for "done".

### Phase 0 — Setup and app shell
- Monorepo, tooling, lint/format, docker-compose (Postgres+pgvector, Redis, MinIO), `.env.example`, README with Windows commands
- MUI theme from Section 6, Open Sans, i18n setup
- Login page cloned from Figma; JWT auth; roles
- App shell: orange header (clock, FY picker, favourite, bell, user menu, settings gear), module rail (Operation, Accounts, HR, Audit, Legal, **CRM**), expandable side menus with **every route in Section 7** (placeholder pages that say "Coming in Phase N"), Training-mode banner
- Seed generator skeleton + sandbox model + "Reset my practice data" button
- **Done when:** user can log in, see the exact menu structure, open every route, and reset the sandbox.

### Phase 1 — Clone the DSR / telecalling CRM (highest priority)
- All CRM screens in Section 7 (dashboard, campaigns, allocation, lists, lead page, dialer bar, full dispose-lead flow, activity log with comments/attachments/voice notes, daily sales report)
- Lead lifecycle rules (3 failed attempts → Void, etc.), simulated calls (timer only, no telephony)
- Seed: 6 campaigns (Facebook, DSR, WhatsApp, Instagram, Online, Snapchat), ~200 fake leads, 10–20 fake employees across branches
- **Done when:** a supervisor can create a campaign, upload/allocate leads; an executive can "call" leads, dispose them every possible way, and the dashboard counts update correctly.

### Phase 2 — AI Trainer core on the CRM module
- Trainer drawer, guided tours (`data-tour` ids), task engine with database checks, 10 starter tasks for telecallers
- Lessons + quiz + Remedial Tutor + teach-back + retest; Sure/Unsure confidence
- Ask the Trainer (RAG over `content/en`) with sources
- Supervisor view: trainee progress, weak topics, sign-off; admin view: most-confusing topics; content upload with draft/approved state
- **Done when:** a trainee completes a learning path on the cloned CRM, gets retaught a weak topic, passes tasks graded on data, and a supervisor signs them off.

### Phase 3 — Voice roleplay (first demo to sir)
- Recording toolkit: script generator, `manifest.csv` template, eval scripts
- STT/TTS/VAD pipeline, model comparison on the recordings, pick defaults
- "Start practice call" in the cloned dialer → AI customer (5 personas) in English, then Tamil, then Hindi; push-to-talk and typing fallback; voice consent screen
- Call scoring rubric (greeting, correct scheme facts, objection handling, compliance, next step) + disposition check
- **Done when:** a trainee completes a full voice practice call and disposition, gets a score with feedback, in all three languages.

### Phase 4 — Clone core chit operations + trainer content for them
- Scheme & Group creation, Member entry (individual/joint/company, nominee, KYC, view all chits), Receipt generation (all payment modes), Collection (due list, settle/unsettle, agent transfer, autopay), Operation reports
- Tasks and lessons for operations staff on these screens
- **Done when:** a trainee can create a scheme and group, enrol a member, generate a receipt, and see it in collection reports — with tasks checking each.

### Phase 5 — Clone auction, guarantor/documents and payments + trainer content
- Auction (post, live bid, minimum bid, re-auction, bid cancel, prized subscriber, SB list), Guarantor details (minute form, add/approve, secondary approval), Payment vouchers and paid lists
- **Done when:** a full auction cycle can be run on fake data from bid to payment voucher, with tasks.

### Phase 6 — Clone Accounts, HR, Audit, Legal and Settings + trainer content
- All remaining routes in Section 7 with realistic fake numbers; reports render from seed data
- **Done when:** every menu item opens a working screen; no placeholder pages remain.

### Phase 7 — Unique features, full testing, pilot, handover
- **Compliance Guard** (flags risky promises and wrong numbers against approved scheme facts), **Call-to-Lesson** (approved uploaded recordings → lessons and roleplay scenarios, human approval), **Ready-for-live-calls gate**, risk-weighted readiness
- Run the full test plan (Section 10); pilot with 3–5 telecallers; fix issues; user guide and handover notes
- **Done when:** test report and pilot report are ready for sir.

---

## 12. Definition of done (every phase)

- Runs from a clean checkout with the README commands on Windows
- Tests pass (`pnpm test` / `pytest`), lint passes
- Screens checked against the Figma frames listed in `docs/FIGMA_SCREENS.md`
- New assumptions listed in `docs/ASSUMPTIONS.md`
- `docs/PROGRESS.md` updated: phase, what's done, what's next, known gaps
- End-of-phase summary given to the user, then wait for "done"

---

## 13. Reference links

- Figma file: https://www.figma.com/design/7Qu3iYlVz86XRU7iCOLL6z/Kodachadri-Chit-fund--admin
- Figma prototype (DSR application page): https://www.figma.com/proto/7Qu3iYlVz86XRU7iCOLL6z/Kodachadri-Chit-fund--admin?node-id=73354-63594&page-id=73110%3A148203
- **Full screen index with 800+ direct frame links:** `docs/FIGMA_SCREENS.md`
- Live CRM (reference only, manual viewing by the user): https://dev.mykcpl.com/admin/index.html#/dashboard
- Figma pages: Agent · Member page · Auction · Receipt gen. & Payment · Collection information & Account copy & Receipt generation · Scheme & Group creation files · Document dept · Company creation · User Mobile App · DSR application · Old - Chit Group Entry · Foundation (UI Master Components)
- Models: [IndicConformer](https://huggingface.co/ai4bharat/indic-conformer-600m-multilingual) · [Indic Parler-TTS](https://huggingface.co/ai4bharat/indic-parler-tts) · [Sarvam-30B](https://huggingface.co/sarvamai/sarvam-30b) · [Gemma 4](https://ai.google.dev/gemma/docs/core/model_card_4)

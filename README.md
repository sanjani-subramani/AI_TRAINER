# KCPL Training Clone + AI Trainer

A **training copy of the Kodachadri Chits (KCPL) CRM** with an **AI Trainer** on top. New telecallers, DSR staff,
collection agents, operations and accounts staff practise here first, then move to the real CRM.

> **TRAINING MODE — practice data, not the real CRM.** This app never connects to the real CRM. All names, phone
> numbers, Aadhaar/PAN and amounts are fake (generated with Faker `en_IN`). Every trainee gets a private copy of the
> practice data and can reset it with one click.

| Part | Folder | What it is | Port |
| --- | --- | --- | --- |
| Web app | `apps/web` | React + MUI clone of the CRM screens, with the AI Trainer drawer on every page | 5173 |
| Clone backend | `apps/api` | FastAPI + SQLAlchemy: logins, roles, sandboxes, business rules, task checking, readiness | 8000 |
| AI service | `apps/ai` | Ask the Trainer, AI customer for practice calls, call scoring, Compliance Guard, Call-to-Lesson | 8100 |
| Training content | `content/` | Lessons, quizzes, practice tasks, tours, customer personas, approved scheme facts | – |

Everything runs on one Windows laptop with **free tools only**: no Docker, no GPU and no paid API needed.

---

## 1. Install (one time)

You need **Python 3.11 or newer** (python.org) and **Node.js 20 or newer** (nodejs.org). Then, in PowerShell, from this folder:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
```

This creates `.venv`, installs the Python packages, installs `pnpm` and the web packages, and copies `.env.example` to `.env`.

<details><summary>Manual steps (same thing)</summary>

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r apps\api\requirements.txt -r apps\ai\requirements.txt
npm install -g pnpm@9
pnpm install
Copy-Item .env.example .env
```
</details>

## 2. Start

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start-all.ps1
```

Three PowerShell windows open (API, AI service, web) and the browser opens **http://localhost:5173**.
Close those windows to stop. The first start creates the practice database (`apps/api/kcpl_training.db`); it takes a few seconds.

<details><summary>Start each part by hand</summary>

```powershell
cd apps\api; ..\..\.venv\Scripts\python -m uvicorn app.main:app --port 8000
```
```powershell
cd apps\ai; ..\..\.venv\Scripts\python -m uvicorn app.main:app --port 8100
```
```powershell
pnpm --filter web dev
```
</details>

## 3. Training logins

| Username | Password | Role | Starts in |
| --- | --- | --- | --- |
| `admin` | `admin123` | Admin – everything, content approval | Dashboard |
| `supervisor` | `super123` | Supervisor – campaigns, allocation, trainee progress, sign-off | CRM dashboard |
| `trainee1` | `train123` | Telecaller | CRM lists, dialer |
| `trainee2` | `train123` | Operations staff | Scheme, group, member, receipt, auction |
| `trainee3` | `train123` | Collection agent | Due list, receipts, settle |
| `trainee4` | `train123` | Accounts staff | Vouchers, books, reports |
| `trainee5` | `train123` | DSR sales staff | CRM |

These are training-only passwords for fake data. To add a login for a real trainee or change a password (from `apps\api`):

```powershell
..\..\.venv\Scripts\python -m app.manage add pilot1 Pilot@123 "Trainee Name" telecaller SGR
```
```powershell
..\..\.venv\Scripts\python -m app.manage password supervisor NewPass@123
```

Roles: `telecaller`, `dsr`, `collection_agent`, `operations`, `accounts`, `supervisor`, `admin`. `-m app.manage list` shows all logins.

## 4. What is inside

- **Every menu and route of the live CRM** (Operation, Accounts, HR, Audit, Legal, Settings) plus the **CRM** module for
  DSR/telecalling, with the same hash routes (e.g. `#/dashboard/directReciept`, `#/trail-balance`).
- **DSR CRM:** supervisor dashboard, campaigns (with CSV lead upload), allocation (up to 200), lists, lead page with
  activity log (comments, attachments, voice notes), floating dialer bar, the full **Dispose lead** flow, and the lead
  lifecycle (3 failed attempts → Void, 90 days → Inactive). Calls are **simulated** (timer only).
- **Chit operations:** schemes, groups, member entry (individual / joint / company, nominee, KYC), enrolment, receipts in
  every payment mode, due list, settle / unsettle, agent transfer, autopay, reports.
- **Auction cycle:** live bidding, minimum bid, close with commission / GST / dividend, bid cancel, re-auction, SB list,
  minute form, guarantor add / approve / secondary approval, payable generation, payment vouchers, paid lists.
- **Accounts:** ledgers, all voucher types with posting, cash / bank / petty / cheque books, day book, trial balance,
  P&L, balance sheet, GST report, bank reconciliation (simulated). HR, Legal and Settings screens with fake data.
- **AI Trainer** (orange "AI Trainer" button, top right): guided tours, practice tasks **graded on the data** in your
  sandbox, lessons, quizzes with Sure/Unsure, Remedial Tutor + teach-back + retest, **Ask the Trainer** (answers only
  from approved content, with sources), **voice practice calls** with 5 AI customer personas in English, Tamil and Hindi,
  call scoring, readiness and the **Ready-for-live-calls gate**, supervisor sign-off.
- **Compliance Guard** (`#/trainer/compliance`): flags risky promises and numbers that are not in the approved scheme facts.
- **Call-to-Lesson** (`#/trainer/call-to-lesson`, admin): turns an approved, masked call transcript into a draft lesson
  and a draft practice scenario; trainees see them only after approval in **Content admin**.

See `docs/USER_GUIDE.md` for a click-by-click guide for trainees, supervisors and admins.

## 5. Tests

```powershell
powershell -ExecutionPolicy Bypass -File scripts\test-all.ps1
```

This runs the API tests, AI service tests, `ruff`, TypeScript, ESLint and Vitest. End-to-end tests drive the real app in
Microsoft Edge (already on Windows, so nothing is downloaded); they reset the practice data of `trainee5` and `supervisor`:

```powershell
cd apps\web; npx playwright test
```

Results of the last full run are in `docs/TEST_REPORT.md`.

## 6. Optional upgrades (all free)

| Want | Do |
| --- | --- |
| Smarter AI customer and teach-back grading | Install [Ollama](https://ollama.com), run `ollama pull qwen3:8b`, set `LLM_MODEL=qwen3:8b` in `.env`, restart. Without it the AI runs in **offline rule-based mode** (works, less natural). |
| Local speech-to-text instead of the browser | `.\.venv\Scripts\python -m pip install -r apps\ai\requirements-optional.txt`, set `STT_ENGINE=faster-whisper`. See `apps/ai/README.md` for IndicConformer / Indic Parler-TTS. |
| Postgres + pgvector, Redis, MinIO | Install Docker Desktop, `docker compose up -d`, install `apps\api\requirements-optional.txt`, set `DATABASE_URL` in `.env` (see `.env.example`). |

## 7. Reset and data

- **Reset my practice data:** user menu (top right) → *Reset my practice data*. Only your own copy is reset.
- **Start completely fresh:** stop the app and delete `apps\api\kcpl_training.db`. It is re-created on the next start
  (all trainee progress is lost).
- Voice recordings for testing go in `tests/recordings/` (git-ignored, never uploaded). See `tests/recordings/README.md`.

## 8. Documents

| File | What |
| --- | --- |
| `CLAUDE.md` | Project brief (single source of truth) |
| `docs/PROGRESS.md` | What is done per phase, known gaps |
| `docs/ASSUMPTIONS.md` | Business rules that need sir's / Kodachadri's confirmation |
| `docs/USER_GUIDE.md` | How to use the app (trainee, supervisor, admin) |
| `docs/TEST_REPORT.md` | Automated test results and the test plan status |
| `docs/PILOT_PLAN.md` | How to run the pilot with 3–5 telecallers, and the pilot report template |
| `docs/FIGMA_SCREENS.md` | Figma frame index |

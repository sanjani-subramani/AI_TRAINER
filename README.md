# KCPL CRM Training Clone + AI Trainer

A **training copy of the real Kodachadri Chits CRM** with an **AI Trainer** on top. New telecallers and supervisors
practise here first, then move to the real CRM.

> **TRAINING MODE — practice data, not the real CRM.** This app never connects to the real CRM or to Google Cloud.
> All names, phone numbers, emails, Aadhaar and PAN are fake (Faker `en_IN`, fixed seed). Every trainee works on a
> private copy of the practice data and can reset it at any time.

| Part | Folder | What it is | Port |
| --- | --- | --- | --- |
| Web app | `apps/web` | A copy of the **real CRM frontend** (React 18, Vite, MUI 5), plus the AI Trainer in `src/trainer/` | 5173 |
| Clone backend | `apps/api` | Python FastAPI with the **same API as the real Java backend**, fake data, one sandbox per trainee | 8000 |
| AI service | `apps/ai` | Ask the Trainer, AI customers for practice calls, scoring, Compliance Guard, Call-to-Lesson | 8100 |
| Training content | `content/` | Lessons (en, some ta/hi drafts), quiz, 10 practice missions, tours, 8 customer types (3 made-up practice), approved facts | – |

Everything runs on one Windows laptop with **free tools only**. No Docker, no GPU, no paid API, no Google Cloud.

---

## 1. Install (one time)

You need **Python 3.11 or 3.12** (python.org) and **Node.js 20 or newer** (nodejs.org). In PowerShell, from this folder:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
```

This creates `.venv`, installs the Python and web packages, copies the example settings files, creates the practice
database and **prints the training passwords once**. Write them down: they are not stored anywhere in plain text.

## 2. Start

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start-all.ps1
```

Three PowerShell windows open (API, AI service, web) and the browser opens **http://localhost:5173**.
Close those windows to stop.

### On a Mac

```bash
bash scripts/start-mac.sh
```

On macOS 13, Ollama's GPU mode crashes, so use a CPU-only model: `ollama create kcpl-qwen-cpu -f scripts/Modelfile.mac`,
then set `LLM_MODEL=kcpl-qwen-cpu` in `.env`. On an 8 GB Mac this uses `qwen2.5:1.5b-instruct` instead of `qwen3:8b`.

## 3. Training logins

| Username | Role in the trainer | Can do |
| --- | --- | --- |
| `admin` | Admin | Everything, including roles and permissions and approving training content |
| `supervisor` | Supervisor | Campaigns, lead import, assign leads, Execution, employees (view), trainee progress and sign-off |
| `trainee1` … `trainee5` | Trainee | Execution, dashboard, campaign view; AI Trainer learning path, tasks and practice calls |

Passwords are set by `app.manage` and shown once. To manage logins (from `apps\api`):

```powershell
..\..\.venv\Scripts\python -m app.manage list
```
```powershell
..\..\.venv\Scripts\python -m app.manage password trainee1
```
```powershell
..\..\.venv\Scripts\python -m app.manage unlock trainee1
```
```powershell
..\..\.venv\Scripts\python -m app.manage add-trainee pilot1 "Pilot Trainee"
```

`password` without a new password makes a random one and prints it once. `unlock` clears the lock after 5 wrong
passwords (as in the real CRM). `reset <user>` resets that login's practice data.

## 4. What is inside

- **The real CRM screens, copied from the real frontend:** login, dashboard (status cards, trend chart, campaign list),
  campaigns (create, logo, lead upload), assign leads (round-robin), lead lists with Move / Assign / Allocate, Execution
  (queue, simulated call, the real Dispose dialog), employees, members (KYC), company, branches, departments, roles
  and permissions. Changes to the copied code are listed in `docs/REAL_CODE_CHANGES.md`.
- **The clone backend** answers the same `/api/v1/...` paths, bodies, error codes and messages as the Java backend
  (contract tests). Calls are **simulated**: nothing is dialled. WhatsApp, SMS and Email are **simulated**: saved to the
  activity log, never sent.
- **AI Trainer** (blue tab on the side of every page, or Alt+T): a large workspace with **Home** (one next step,
  progress, mastery), **Voice Tutor** (answers only from approved content, with sources; Compliance Guard wording
  check), **Customer Roleplay** (AI customers, score for communication / accuracy / decisions with "what to say
  instead"), **Do it while I watch** (10 missions on the real screens with a docked coach that reads your practice
  data, plus a payment-entry exercise) and **My training plan** (check-up quiz, weak areas with lesson and retest, all
  lessons, teach-back, progress report). Supervisors and admins also get reports (print, CSV, sign-off), content
  approval and Call-to-Lesson. Scores and checks are fixed rules; the small AI model only words replies.
  Collections, overdue payments, auctions and payments are labelled **made-up practice examples**.
- **Voice practice calls inside Execution:** "Start practice call" → pick one of 5 AI customers and English, Tamil or
  Hindi → talk (hold to talk) or type → then use the real Dispose dialog → score out of 100, which also checks that
  your disposition matches the call.
- **Compliance Guard:** flags risky promises (guaranteed returns, "100% safe", asking for an OTP, …), any amount that
  is not approved, and any explanation of scheme codes, in practice calls and in what you write on the Execution page.
- **Call-to-Lesson** (supervisor/admin, AI Trainer → Trainees & content → "Call → Lesson"): a call transcript or recording plus its call
  record → masked **draft** lesson and **draft** practice customer. Trainees see them only after an admin approves them.

`docs/USER_GUIDE.md` has the click-by-click guide for trainees, supervisors and admins.

## 5. Tests

```powershell
powershell -ExecutionPolicy Bypass -File scripts\test-all.ps1
```

Runs the API tests, AI service tests, `ruff`, the web app's Jest tests and the Compliance Guard check. Add `-E2E` to also
run the Playwright end-to-end test in Microsoft Edge (it starts its own backend on port 8090 and web app on 5190, so your
practice data is not touched):

```powershell
powershell -ExecutionPolicy Bypass -File scripts\test-all.ps1 -E2E
```

Results of the last full run, and what was **not** measured, are in `docs/TEST_REPORT.md`.

## 6. Optional local AI models (all free)

Without these the app still works: the AI customer uses scripted lines, Ask quotes the approved lessons, and the browser
does speech.

| Want | Do |
| --- | --- |
| More natural AI customer (English) and teach-back grading | Install [Ollama](https://ollama.com), run `ollama pull qwen3:8b`, set `LLM_MODEL=qwen3:8b` in `.env`, restart the AI service. Measured on this laptop's CPU: about 7 s per English reply (see `docs/TEST_REPORT.md`). |
| Speech-to-text on this computer instead of the browser | `.\.venv\Scripts\python -m pip install -r apps\ai\requirements-optional.txt`, set `STT_ENGINE=faster-whisper` in `.env`, restart. Needed for Call-to-Lesson recordings. |

Tamil/Hindi speech-to-text (IndicConformer) and Indic Parler-TTS were **not installed** (large downloads that need a GPU).
See `apps/ai/README.md`.

## 7. Reset and data

- **Reset my practice data:** AI Trainer → Do it while I watch → *Reset*. Only your own copy is reset.
- **Start completely fresh:** stop the app, delete `apps\api\kcpl_training.db`, then run
  `..\..\.venv\Scripts\python -m app.manage init` from `apps\api` (new passwords are printed once).
- **Approve all real-CRM training content at once:** from `apps/api` run `python -m app.manage approve-content`
  (practice examples stay labelled as practice; Call-to-Lesson drafts still need an admin).
- Call-to-Lesson drafts are in `content/drafts/` (git-ignored). Test recordings go in `tests/recordings/` (git-ignored,
  never uploaded).

## 8. Documents

| File | What |
| --- | --- |
| `CLAUDE.md` | Project brief |
| `docs/REAL_CRM_GAP_REPORT.md`, `docs/PLAN_REAL_CRM.md` | What the real CRM has, and the build plan |
| `docs/ASSUMPTIONS.md` | Everything not found in the real code, with the safe default chosen (`ASSUMPTION:` in code) |
| `docs/REAL_CODE_CHANGES.md` | Every change made to the copied real frontend |
| `docs/USER_GUIDE.md` | How to use the app (trainee, supervisor, admin) |
| `docs/TEST_REPORT.md` | Test results, measurements, and what was not measured |
| `docs/PILOT_PLAN.md` | How to run a pilot with 3–5 telecallers |
| `docs/archive/` | The v1 (Figma-based) documents, kept for reference only |

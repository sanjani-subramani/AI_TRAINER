# Test report

_Run on 13-12-2026 on the development laptop (Windows 11, Python 3.12, Node 20+, no GPU, no LLM, SQLite)._
Re-run everything with `powershell -ExecutionPolicy Bypass -File scripts\test-all.ps1` and `cd apps\web; npx playwright test`.

## 1. Automated tests

| Suite | Command | Result |
| --- | --- | --- |
| Clone backend (pytest) | `cd apps\api; ..\..\.venv\Scripts\python -m pytest tests -q` | **59 passed** |
| AI service (pytest) | `cd apps\ai; ..\..\.venv\Scripts\python -m pytest tests -q` | **17 passed** |
| Web unit tests (Vitest) | `cd apps\web; npx vitest run` | **12 passed** |
| End-to-end (Playwright, Microsoft Edge) | `cd apps\web; npx playwright test` | **5 passed** |
| Python lint (ruff) | `.\.venv\Scripts\python -m ruff check apps\api apps\ai` | clean |
| TypeScript + ESLint | `npx tsc -b`, `npm run lint` | clean |

### What the tests cover

- **Logins and roles:** wrong password refused; the `app.manage` login tool adds, re-passwords and disables logins; each role blocked from other modules (e.g. telecaller → Accounts = 403).
- **Sandbox:** each trainee has a private copy; "Reset my practice data" restores it exactly and does not touch others.
- **Dispose lead (every path):** not connected needs a reason; 3 failed attempts → Void; redial is not a failure;
  In progress needs tag + future follow-up date; Lost → Void, or moved to another campaign's Un-allocated pool;
  Converted needs a scheme; dashboard counts update.
- **Supervisor:** create campaign with CSV upload, invalid priority refused, allocate, counts update, move to Inactive.
- **AI Trainer:** every one of the 28 practice tasks runs its checks against seed data without errors; a task fails
  before the work and passes after it (graded on data, not clicks); quiz answers are never sent to the browser;
  confident-and-wrong answers create remedial lessons; the retest uses new questions; readiness gate blocks;
  sign-off without meeting the gate needs a note; non-supervisors cannot sign off; Ask says clearly when the AI service is off.
- **Operations cycle:** scheme rules (code format, members = months); group start date; group cannot start with vacant
  tickets; phone / nominee / KYC rules; Aadhaar masked; receipts (reference needed, ₹2 lakh cash limit, no future
  date, cancel only unsettled with a reason); settle.
- **Auction → payment:** min bid limits, bids must beat the top bid, close maths (prize = value − bid; dividend =
  (bid − commission) ÷ members; GST 18 % of commission), guarantor approvals in order, payable only after secondary
  approval, voucher paid only after approval, auction cannot be cancelled after payout.
- **Accounts:** petty cash ₹5,000 limit, cash expense ₹10,000 limit, GST/TDS lines, posting, posted vouchers cannot be
  deleted; **trial balance and balance sheet balance** before and after the whole cycle.
- **Legal:** court needed from "Suit filed"; cases cannot move back a stage.
- **Phase 7:** Compliance Guard labels; report is supervisor-only; Call-to-Lesson needs the "approved for training"
  tick, is admin-only, **masks the phone number before the AI service sees it**, saves as Draft, trainees do not see it
  until approved, approving the scenario makes it a live practice persona and un-approving removes it.
- **Web:** every menu route opens a real screen (no placeholders), exact live-CRM paths kept, banner text,
  DD-MM-YYYY dates, Indian number format, dispose dialog rules.
- **End-to-end (real browser):** login and banner; a telecaller opens a lead, makes a simulated call, disposes it as
  Not connected → the database shows one more failed attempt and the activity log entry; supervisor dashboard,
  trainee progress, Compliance Guard report; Operation and Accounts screens open without errors.

A manual browser sweep (admin and operations logins) also opened every route and found no error screens.

## 2. Section 10 test plan – status

| Target (CLAUDE.md §10) | Result | Status |
| --- | --- | --- |
| Ask the Trainer ≥ 90 % correct grounded answers, no invented numbers | **46/50 = 92 %, 0 invented numbers** (offline keyword engine, no LLM) | Met – on a question set written by us, not by Kodachadri |
| Compliance Guard catches ≥ 9 of 10 planted risky statements | **10/10 caught, 0/10 false flags** on clean lines | Met |
| AI customer replies in < 3 s | **median 64 ms, p95 99 ms** (scripted engine) | Met – will be slower with an LLM; measure again after installing Ollama |
| Call scoring separates good from poor calls | good calls all 100, poor calls 27–70 | Met on 10 scripted transcripts |
| ≥ 80 % agreement with supervisor on scoring | needs sir to rank the 10 transcripts | **Not measured yet** |
| WER < 12 % English, < 20 % Tamil/Hindi | needs the 105 recordings | **Not measured yet** |
| Pilot with 3–5 telecallers | needs real trainees | **Not done** – see `docs/PILOT_PLAN.md` |

The 4 Ask questions it missed (keyword search found the wrong paragraph or nothing):
"What is a dividend?", "What are the lost reasons?", "What must I select when a lead is converted?",
"What should I say if I don't know a number?". In each case it quoted a lesson or said "I don't know" – it did not
invent an answer. An LLM (Ollama) or BGE-M3 embeddings should fix these; re-run `python -m eval.ask_accuracy`.

## 3. Not tested here

- Postgres / Redis / MinIO path (`docker-compose.yml`) – no Docker on this laptop.
- Heavy speech models (IndicConformer, faster-whisper, Indic Parler-TTS) and any LLM.
- Microphone speech recognition in Tamil and Hindi (depends on the browser; needs a person to speak).
- Screens against each Figma frame (only Login and the DSR supervisor dashboard were compared).
- Many users at once; this is set up for a training room, not load-tested.

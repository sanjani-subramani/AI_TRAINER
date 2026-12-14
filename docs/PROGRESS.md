# Progress

_Last updated: 13-12-2026._

**How this was built:** you asked for the whole product end to end, so all phases (0–7) were built in one run,
**without stopping for "done" between phases** as CLAUDE.md normally asks. Each phase was committed separately
(`git log`), so it can still be reviewed phase by phase.

## Phase status

| Phase | What | Status | Commit(s) |
| --- | --- | --- | --- |
| 0 | Monorepo, MUI theme (Figma colours, Open Sans), i18n (en/ta/hi), login, JWT and roles, app shell (orange header, module rail, side menus with every route), training banner, seed generator, per-trainee sandbox + reset | Done | `54a907a`, `ca86a41` |
| 1 | DSR / telecalling CRM: dashboards, campaigns + CSV upload, allocation (≤200, org filters), lists, lead page, activity log (comment / attachment / voice note), dialer bar, full dispose flow, lifecycle rules, daily sales report | Done | `54a907a`, `ca86a41` |
| 2 | AI Trainer drawer, guided tours (`data-tour`), task engine graded on sandbox data, lessons, quiz with Sure/Unsure, Remedial Tutor, teach-back, retest, Ask the Trainer with sources, readiness, supervisor view + sign-off, content admin with draft/approved | Done | `a0210fc` |
| 3 | Voice practice calls: 5 personas in en/ta/hi, LangGraph call engine, consent screen, push-to-talk + typing fallback, browser TTS, scoring rubric + disposition check, recording toolkit and eval scripts | Done (browser speech; heavy models not run – see gaps) | `5a697e7` |
| 4 | Scheme & group creation, member entry (individual/joint/company, nominee, KYC), enrolment, receipts in every payment mode, collection (due list, settle/unsettle, agent transfer, autopay), operation reports + tasks and lessons | Done | `23f009f`, `d962202`, `4cdd5f3` |
| 5 | Auction (post, live bid, min bid, close, bid cancel, re-auction, SB list), minute form, guarantor add/approve/secondary, payable, payment vouchers, paid lists + tasks and lessons | Done | same |
| 6 | Accounts (ledgers, all vouchers, posting, books, TB, P&L, BS, GST, bank reco), HR, Audit, Legal, Settings screens. **No placeholder pages remain** (checked by an automated test). | Done | same |
| 7 | Compliance Guard page + practice-call compliance report, Call-to-Lesson with approval gate, Ready-for-live-calls gate, risk-weighted readiness, full automated test run, docs | Done, **except the pilot** (needs real trainees – see `docs/PILOT_PLAN.md`) | `4cdd5f3`, `7b8eb10`, `c004a64` |

## Numbers

- 101 menu routes, each opens a working screen.
- Content: 16 English lessons (+3 Tamil, +3 Hindi drafts), 4 quizzes / 42 questions, 28 practice tasks
  (telecaller 10, DSR, operations 11, collection 4, accounts 5, supervisor), 4 guided tours, 5 customer personas,
  approved scheme facts for 6 schemes. All content is **Draft** until approved in Content admin.
- Automated tests: API 59, AI service 17, web unit 12, end-to-end 5 – all passing (see `docs/TEST_REPORT.md`).

## Known gaps (honest list)

1. **Figma:** only the Login and DSR supervisor dashboard frames were viewed. Other screens follow the CLAUDE.md menu map
   and frame names, not a pixel comparison. To check a screen, export its frame as PNG into `docs/figma/`.
2. **No LLM installed** on this laptop (no Ollama, no GPU). The AI runs in **offline rule-based mode**: AI customer replies
   are scripted per persona, Ask the Trainer uses keyword search and quotes the lessons. Installing Ollama makes replies
   more natural (README section 6). Nothing paid is needed.
3. **Speech:** practice calls use the browser's free speech recognition and speech synthesis. IndicConformer,
   faster-whisper and Indic Parler-TTS are wired as options but were **not downloaded or run** (large models).
   Tamil/Hindi speech quality depends on the browser (best in Chrome/Edge).
4. **The 105-recording test set has not been recorded yet**, so word error rate and supervisor scoring agreement are
   not measured. Scripts and folders are ready (`tests/recordings/README.md`).
5. **Ask the Trainer accuracy (92 %)** is measured on a 50-question set I wrote myself – a real trainee question set
   from Kodachadri would be a fairer test.
6. **Tamil and Hindi** lessons, persona lines and UI strings are draft translations; a native speaker must check them.
7. **Python 3.12** was used on this laptop (CLAUDE.md says 3.11). The code also runs on 3.11.
8. Default database is **SQLite** (no Docker on this laptop). Postgres + pgvector, Redis and MinIO are optional via
   `docker-compose.yml`; that path was **not** run here.
9. **Pilot with 3–5 telecallers** has not happened – it needs real people. Plan and report template: `docs/PILOT_PLAN.md`.
10. Agent mobile app and customer mobile app are out of scope (CLAUDE.md).

## Next

1. Sir reviews `docs/ASSUMPTIONS.md` (36 items) and the draft content; approve content in **Content admin**.
2. Record the test set and run the eval scripts (`tests/recordings/README.md`).
3. Run the pilot (`docs/PILOT_PLAN.md`), fix what the pilot finds, fill in the pilot report.

# Changes to the copied real frontend (`apps/web`)

`apps/web` is a copy of `reference/real-crm/frontend`, taken on 2026-12-13. Every file changed from the original is listed here, so a newer real frontend can be merged in later. New files that exist only for the trainer live in `src/trainer/` and `src/services/trainer/`. They are listed at the end.

Tip: to see the exact diff of a copied file, compare it with `reference/real-crm/frontend/<same path>`. Commit `eb4e6a1` holds the unchanged copy.

## Project files

| File | Change | Why |
|---|---|---|
| `.github/`, `.claude/` | Not copied | Deploy workflows and editor config of the real team; they point at real infrastructure |
| `.gitignore` | Removed the `package-lock.json` ignore line | Keep installs reproducible in the training repo |
| `.env.development`, `.env.example` | New, local values only | `VITE_API_PROXY_TARGET=http://localhost:8000` (the clone backend) |
| `vite.config.js` | Added a `/trainer` proxy entry | AI Trainer endpoints of the clone backend |

## Source changes

| File | Change | Why |
|---|---|---|
| `src/services/api/axios.interceptor.js` | Added `IAP_SESSION_HANDLING_ENABLED = false`, so a 401 no longer raises the "sign in to the backend" IAP event. The 401 message is now "Your session has expired. Please log in again." | CLAUDE.md §3: Google IAP session handling is turned off |
| `src/services/api/axios.interceptor.test.js` | The 401 test now checks that the IAP event is **not** raised, and checks the new message | Follows the change above |
| `src/services/auth/authService.js` | Removed the built-in offline mock logins (a dialer user, `dialer/dialer`, and the `admin/admin` fallback) | No real credentials, and no backdoors in the training app. Every login goes to the clone backend |
| `src/utils/constants.js` | `isDialerRole` no longer treats one real user name as a dialer | No real user names |
| `src/pages/LogIn/LogIn.test.jsx` | The real user name and password in one test were replaced by `trainee1` / `practice-pass` | No real credentials |
| `src/components/shared/Layout/Layout.jsx` | Renders `<TrainingModeStrip />` above the top bar. In Phase E it also mounts the AI Trainer drawer | CLAUDE.md §3 and §4.1 |
| 37 files under `src/pages/**`, `src/components/**`, `src/routers/**`, `src/services/**`, `src/utils/**` | Sample names, employee codes and phone numbers in the hard-coded mock tables and their tests were replaced with fake values by `scripts/scrub_real_samples.py`. The mapping is in that script | CLAUDE.md §3: no real data. Placeholder values such as `9000000000` were kept |
| `src/pages/CampaignList/*/*.test.jsx` (5), `src/pages/Execution/sections/CampaignQueueSection/CampaignQueueSection.test.jsx` | Test text updated to the fake names (`Arjun M`, `Meera`) | Follows the scrub |

## Phase D: Execution wired to the clone backend

The real Execution page runs on `mockQueueData.js`. CLAUDE.md §6.5 asks for it to use real data, with simulated calls.
Every change is marked `TRAINING CLONE` in the code.

| File | Change | Why |
|---|---|---|
| `src/pages/Execution/Execution.jsx` | Queue, calls, dispositions and the activity log come from `executionService` (`/trainer/crm/*`) instead of `MOCK_QUEUE_LEADS`. Picking a lead starts a **simulated** call (a call record, nothing is dialled); End Call closes it; Save / Save & Next saves the disposition and reloads the queue. The header shows the logged-in employee instead of "Mohan". Member details gets every field (so the section's sample values never show). Errors appear in a snackbar | §6.5 |
| `src/pages/Execution/Execution.test.jsx` | Mocks `executionService` and checks: the 4 sections render, picking a lead starts a call, Save sends the disposition | The page no longer renders mock data, so the old assertions on mock names could not hold |
| `src/pages/Execution/sections/CallAreaSection/CallAreaSection.jsx` | (1) new props `agentName` (default "Mohan", as before) and `callStartedAt` (resets the call timer when a call starts); (2) an **Interest level** select (Hot / Warm) appears only for "Connected - Interested"; (3) the follow-up default is tomorrow 10:00 instead of a fixed 2025 date; (4) Save waits for the backend and keeps the dialog open if it fails; (5) WhatsApp no longer opens `wa.me`; WhatsApp / SMS / Email show "Training mode: saved to the activity log only" and their toasts say "simulated, not sent"; (6) the attachment log entry carries the file; (7) fallbacks for "no lead" no longer show a sample name and number. Labels of the dialog, outcomes, products and buttons are unchanged | §6.5 (keep the real dialog; simulated messages; HOT/WARM picked by the trainee, ASSUMPTION A-100) |
| `src/pages/Execution/sections/CampaignQueueSection/CampaignQueueSection.jsx` | New optional props `ownerName`, `campaigns`, `selectedCampaignId`, `onCampaignChange`: a Campaign select appears when `campaigns` is given. Zone / Subzone / Branch / Route options come from the leads in the queue instead of fixed sample values. Without the new props it renders as before | §6.5 "the trainee's ACTIVE leads in the selected campaign" |

New clone-only files used by the page: `src/services/execution/executionService.js` (calls `/trainer/crm/*`),
`src/services/execution/activityMapper.js` (+ test) which turns activity and assignment history into the
`activityGroups` shape the real `ActivityLogsSection` already renders. `ActivityLogsSection` and
`MemberDetailsSection` themselves are unchanged.

## New trainer-only files (not part of the real code)

| File | Purpose |
|---|---|
| `src/trainer/TrainingModeStrip/*` | The "TRAINING MODE — practice data, not the real CRM" strip and its test |

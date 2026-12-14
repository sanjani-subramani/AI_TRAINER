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

## Phase E: AI Trainer on the real screens

Only attributes and one mount point were added to the real screens; behaviour is unchanged.

| File | Change | Why |
|---|---|---|
| `src/components/shared/Layout/Layout.jsx` | Mounts `<TrainerDrawer />` (the "AI Trainer" button and drawer) after the page content | §7: drawer on every page |
| `src/services/api/axios.interceptor.js` | Adds the `X-Training-Sandbox` header when a supervisor has chosen to view a trainee's practice data (kept in `sessionStorage`, this tab only) | §4.2: supervisors can view trainee sandboxes (ASSUMPTION A-131) |
| `src/pages/Dashboard/sections/DashboardContentAreaSection/DashboardContentAreaSection.jsx` | `data-tour` on: status cards grid (`dashboard-cards`), date-range button (`dashboard-date-range`), trend chart (`dashboard-trend-chart`), campaign list title (`dashboard-campaign-list`), Add new campaign button (`dashboard-add-campaign`) | §7 guided tours |
| `src/components/CampaignComponent/CampaignComponent.jsx` | `data-tour` on the Campaign name input (`campaign-name`) and the Upload Leads button (`campaign-upload-leads`) | §7 guided tours |
| `src/pages/AssignLeads/EmployeeInformation.jsx` | `data-tour` on the employee table (`assign-employee-picker`) and Continue (`assign-employees-continue`) | §7 guided tours |
| `src/pages/AssignLeads/CampaignLeadsListSection.jsx` | `data-tour` on the leads table (`assign-lead-picker`) and Continue (`assign-leads-continue`) | §7 guided tours |
| `src/pages/Execution/sections/CampaignQueueSection/CampaignQueueSection.jsx` | `data-tour` on the queue table (`execution-queue`) and the Campaign select (`execution-campaign-select`) | §7 guided tours |
| `src/pages/Execution/sections/CallAreaSection/CallAreaSection.jsx` | `data-tour` on the active-call card (`execution-active-call`), Dispose lead (`execution-dispose-button`) and Action areas (`execution-action-areas`) | §7 guided tours |
| `src/pages/MemberView/sections/MemberDetailsSection/MemberDetailsSection.jsx` | `data-tour="member-details"` on the section title | §7 guided tours |
| `src/pages/MemberView/sections/ActivityLogsSection/ActivityLogsSection.jsx` | `data-tour="activity-logs"` on the section title | §7 guided tours |

## Phase F: voice practice calls

| File | Change | Why |
|---|---|---|
| `src/pages/Execution/Execution.jsx` | Mounts `<PracticeCallPanel />` under the call area. `startCall` now returns the call record, and a small `startPracticeCall` reuses the open simulated call for the same lead | §7: practice calls inside Execution, followed by the real Dispose dialog |
| `src/pages/Execution/Execution.test.jsx` | Mocks the practice-call panel (it has its own tests) | The panel imports the API config, which Jest cannot load |
| `src/pages/Execution/sections/CampaignQueueSection/CampaignQueueSection.jsx` | The clone-added Campaign select gets a shrunk label (`shrink`, `notched`) so "All campaigns" no longer overlaps it | Display fix for the Phase D selector |

## Phase G: Compliance Guard and Call-to-Lesson

| File | Change | Why |
|---|---|---|
| `src/pages/Execution/Execution.jsx` | After a disposition or an activity message (comment, simulated WhatsApp/SMS/Email) is saved, a yellow Snackbar (`compliance-warning`) shows the Compliance Guard flags the backend returned. Saving is never blocked | §7 Compliance Guard on what the trainee writes |
| `src/pages/Execution/Execution.test.jsx` | New test: the warning appears when the saved remark is risky | Covers the change above |
| `src/pages/Execution/Execution.test.jsx` | `jest.setTimeout(20000)` for this file | Its tests passed 5 s three times on a busy laptop (flaky timeouts, not failures) |

## New trainer-only files (not part of the real code)

| File | Purpose |
|---|---|
| `src/trainer/TrainingModeStrip/*` | The "TRAINING MODE — practice data, not the real CRM" strip and its test |
| `src/trainer/TrainerDrawer/*`, `src/trainer/Workspace/*` | AI Trainer (new files only, no copied CRM file changed): side-tab launcher, resizable workspace (Home, Voice Tutor, Customer Roleplay, missions with a docked coach, payment exercise, training plan with lessons / teach-back / report, staff reports, content, Call-to-Lesson). Jest tests for the workspace and the drawer |
| `src/trainer/TourOverlay/*` | Highlights the `data-tour` elements step by step |
| `src/trainer/Markdown/*` | Small Markdown renderer for lessons (no raw HTML) and its test |
| `src/services/trainer/trainerService.js` (+ test) | Calls the clone backend's `/trainer/*` endpoints through the real `apiClient` |
| `src/trainer/PracticeCall/*` | Practice call with an AI customer: customer type and language picker, voice consent, transcript, typing, hold-to-talk, replies read aloud by the browser, Compliance Guard flags, measured reply time, then the score after the real disposition. Test included |
| `src/services/trainer/practiceCallService.js` (+ test) | Calls `/trainer/practice-calls/*` |
| `src/services/trainer/viewSandbox.js` | Remembers which trainee's practice data a supervisor is viewing (this browser tab only) |
| `src/trainer/TrainerDrawer/sections/WordingCheck.jsx` | "Check my wording" box under Ask: runs the Compliance Guard on a sentence |
| `src/trainer/TrainerDrawer/sections/CallToLessonSection.jsx` (+ test) | Staff tab "Call → Lesson": transcript or recording plus the call-record fields → masked draft lesson and practice customer; list of drafts |
| `src/trainer/TrainerDrawer/sections/TraineesSection.jsx` | (trainer file, Phase E) now also lists the trainee's Compliance Guard flags |

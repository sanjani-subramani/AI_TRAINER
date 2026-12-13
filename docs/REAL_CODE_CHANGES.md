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

*(Filled in by Phase D, see below.)*

## New trainer-only files (not part of the real code)

| File | Purpose |
|---|---|
| `src/trainer/TrainingModeStrip/*` | The "TRAINING MODE — practice data, not the real CRM" strip and its test |

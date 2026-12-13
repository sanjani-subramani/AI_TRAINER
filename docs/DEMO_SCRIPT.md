# 10-minute demo script

**Before the demo (5 minutes early):** run `scripts\start-all.ps1` and keep its three windows open. Don't run the
tests during the demo: they share the CPU and slow the AI. Ask the AI one practice question so the model is warm.
Passwords: see your own notes (set with `app.manage password`).

| Min | Login | Do this | Say this |
| --- | --- | --- | --- |
| 0–1 | – | Show the login page and the orange **TRAINING MODE** strip | "These are the real CRM screens, copied from the real code. Practice data only: nothing touches the real CRM." |
| 1–3 | supervisor | Dashboard → **Add new campaign** (name, category, priority, date) → upload the practice lead file (AI Trainer → Progress) → read the summary (imported / duplicates / skipped) | "Same import rules as the real CRM: duplicates by phone number." |
| 3–4 | supervisor | **Assign** the new leads to 3 employees and show they were shared in turn | "Round-robin, as in the real backend." |
| 4–6 | trainee1 | Open **AI Trainer → This page**, press **Start** on task 4. In **Execution**, pick a lead in *Diwali Savings Drive* → **Dispose lead** → RNR → Save Only. Type the lead's phone in the task → **Check my work** → Passed | "The trainer checks the trainee's real data, not clicks." |
| 6–8 | trainee1 | **Start practice call** → "Interested" → English → type: greeting, "I will confirm the details and call you back", "please keep Aadhaar and PAN ready", "I will call you tomorrow at 11". Then **Dispose lead** → Call Back / Follow Up + a future date → **See my score** | "The score also checks that the disposition matches the call. Saying '100% safe' would be flagged." |
| 8–9 | supervisor | **AI Trainer → Trainees** → trainee1: tasks, call score, flags → **Sign off** → Approve with a note | "The supervisor decides who is ready." |
| 9–10 | admin | **AI Trainer → Content**: lessons start as *draft*. Approve one, then ask about it in **Ask** | "The AI only answers from content a manager approved. Otherwise it says 'I don't know'." |

## Do NOT click, or click knowing what will happen

- **Expecting the supervisor's new campaign in trainee1's queue.** Each login has its own practice copy, so trainee1
  works on the seeded *Diwali Savings Drive* leads.
- **Ask the Trainer before approving content.** Most lessons are still drafts, so it will say "I don't know".
- **Hold to talk (microphone).** Typing is more reliable. Browser speech may use an online service.
- **WhatsApp / SMS / Email / Call recording.** Simulated: they are only saved in the activity log.
- **Tamil / Hindi practice calls.** These use scripted lines, not the AI, and the Tamil/Hindi lessons are unreviewed drafts.
- **Call → Lesson with a recording.** Refused, because local speech-to-text is off. Pasting a transcript works.
- **AI document extraction on members** (simulated) and **Forgot password** (the code goes to a local mailbox page).
- **Practice call replies take about 7–10 seconds** on this laptop. Mention it; don't wait in silence.

## Do NOT promise

- Real dialling, WhatsApp, SMS or email.
- Scheme amounts or what 3x30 / 4x40 / 5x50 mean: not confirmed by sir.
- Tamil/Hindi voice quality, accuracy on real calls, or fast replies (not measured; needs a GPU).
- That it is ready for real trainees: it still needs sir's answers, approved content and a pilot.

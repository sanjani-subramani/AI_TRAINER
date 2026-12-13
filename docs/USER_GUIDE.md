# User guide

Open **http://localhost:5173** after starting the app (README section 2). Every page shows the strip
**TRAINING MODE — practice data, not the real CRM**. The **AI Trainer** button (bottom right) opens the trainer
on every page. It knows which page you are on.

The screens are a copy of the real CRM, so what you learn here is what you will see at work.

---

## For trainees

### First day
1. Log in with your training username and password (from your supervisor).
2. Open **AI Trainer → This page**. Under *Tours*, press a tour: it highlights each part of the real screen and explains it.
   Press *Next*, or *Close* / Escape to stop.
3. **AI Trainer → Learn:** read the lessons (each about 2 minutes). A *Draft* chip means a manager has not approved it
   yet; *Needs confirmation* means the fact must still be confirmed by Kodachadri. The compliance and dispose-flow lessons
   also have Tamil and Hindi drafts (language box at the top of the lesson). Press **I have read this** at the end.
4. **Quiz:** for every answer choose **Sure** or **Unsure**. Be honest: being sure but wrong is what gets retaught first.
   - The **Remedial Tutor** then shows the short lesson for each weak topic.
   - **Teach-back:** explain it in your own words; the trainer says what you covered and what is missing.
   - **Retest** uses different questions.

### Practice tasks (checked against your data)
1. **AI Trainer → This page** shows the tasks for the page you are on (all 10 are listed below them).
2. Press **Start**. Some tasks need another role: the task tells you, and *Practise as* (top of the tab) switches your
   practice login to Telecaller, Supervisor or Admin inside your own practice data.
3. Do the work on the real screens, type the answer if the task asks a question, then press **Check my work**.
   The trainer looks at the **result in your practice data**, not at your clicks. *Hint* and *Show me* (a tour) help.

The 10 tasks: create a campaign and import the practice lead file (read the imported / duplicates / skipped summary) ·
assign 6 leads to 3 employees (round-robin) · dispose a lead as *Call Back / Follow Up Required* with a date ·
dispose a lead as RNR and find it in the list · move a Converted lead back to its user · move a lead to Un-allocated ·
read a lead's assignment history · add a comment and an attachment · (supervisor) bulk-move one employee's Void leads ·
(admin) create a role with only Execution and Dashboard. The practice lead file is under **AI Trainer → Progress**.

### Working the queue (Execution)
1. Open **Execution**. Your queue shows your **Active** leads; the Campaign box filters it.
2. Click a lead: a **simulated** call starts (the timer runs; nothing is dialled).
3. **Dispose lead** opens the real dialog: *Call Outcome*, the interest level (Hot / Warm) for *Connected - Interested*,
   the follow-up date for *Call Back / Follow Up Required*, *Product / Scheme Interest*, *Disposition Remarks*.
   **Save Only** or **Save & Next Lead**. The status never changes here; only *Move* changes it.
4. WhatsApp, SMS and Email in *Action areas* are **simulated**: saved to the activity log, never sent.
5. If what you wrote is risky (a promised return, "100% safe", an amount that is not approved), a yellow
   **Compliance Guard** message appears. It is saved anyway, and your supervisor can see it.

### Practice calls with an AI customer
1. In Execution, pick a lead, then press **Start practice call** (under the call area).
2. Choose the customer type (interested, doubtful about safety, price-sensitive, angry about a past problem, busy) and
   the language (English; Tamil and Hindi use draft lines). Tick voice consent only if you want to use the microphone.
3. Talk with **Hold to talk**, or type and press Enter. *Read customer replies aloud* uses the browser's voice.
   - Never quote amounts or explain scheme codes: no figure is approved yet. Say you will confirm and call back.
4. The call ends when the customer agrees or hangs up, or press **End call**.
5. Now use the real **Dispose lead** dialog, exactly as on a real call, then press **See my score**.
   The score (out of 100) covers greeting, correct facts, objections, compliance, next step, and whether your
   disposition matches what happened. Fix the disposition and press *Re-check* if needed.

### Ask the Trainer and checking wording
- **AI Trainer → Ask:** answers come only from lessons an admin has approved, with the source shown. If it is not
  covered, it says *I don't know*; ask your supervisor.
- **Check my wording** (same tab): paste a sentence before saying or sending it.

### Progress
**AI Trainer → Progress** shows your readiness (lessons, quiz, tasks, practice calls; sure-but-wrong answers lower it)
and your supervisor's sign-off. **Reset my practice data** puts your practice copy back to the start (only yours).

---

## For supervisors

- **Campaigns and leads (real screens):** on the dashboard, *Add new campaign* (name, category, priority, date, logo,
  *Upload leads*: CSV or Excel with the header `Lead Name, Phone Number, Email Address`). The upload summary shows
  imported / duplicates / skipped. **Assign leads:** pick leads and employees; they are shared round-robin.
- **Lead lists:** *Move* (e.g. to Un-allocated, which clears the assignee and sub-status), *Assign*, *Allocate*, and the
  assignment history of each lead.
- **AI Trainer → Trainees:** every trainee with readiness, sure-but-wrong answers (risky topics first), tasks, practice
  calls and Compliance Guard flags.
  - **View this trainee's practice data** shows their data on the real screens, read-only (the strip turns blue;
    *Stop viewing* ends it).
  - **Sign off** (*Approve* needs the readiness gate, or a note) or **Needs more work**.
- **AI Trainer → Call → Lesson:** paste a call transcript (`Agent: …` / `Customer: …` lines) or *Transcribe a recording*
  (only with local speech-to-text on; recordings never go online), fill the call fields (direction, status, start/end,
  the disposition saved), then **Create drafts**. Names, phones, Aadhaar, PAN, emails and account numbers are masked.
  The draft lesson and practice customer wait for an admin.

## For admins

- Everything a supervisor can do, plus **roles and permissions** on the real screens (permission names `<page>-<action>`).
- **AI Trainer → Content:** every lesson, quiz, task file, tour, customer type and the approved facts, with **View**,
  **Approve** and **Back to draft**. Ask the Trainer only uses approved items. Approving a Call-to-Lesson draft publishes
  it (lesson under Learn, customer in practice calls); *Back to draft* takes it down.
- Logins, passwords and unlocking: README section 3 (`app.manage`).

## Not in this app (on purpose)

No real phone calls, no real WhatsApp/SMS/Email, no Google sign-in, no Google Cloud document reading (the AI
document extraction is a labelled simulation), and no real customer data.

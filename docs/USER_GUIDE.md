# User guide

Open **http://localhost:5173** after starting the app (README section 2). Every page shows the strip
**TRAINING MODE — practice data, not the real CRM**. The blue **AI Trainer** tab on the side of the screen (or
**Alt+T**) opens the trainer on every page. Drag the tab up, down or to the other side if it is in the way.

The screens are a copy of the real CRM, so what you learn here is what you will see at work.

---

## For trainees

### The trainer workspace
The trainer opens as a large window (drag its corner to resize it, or make it full screen). The left menu has:

| Area | What it is for |
| --- | --- |
| **Home** | A greeting, **one recommended next step**, your progress and mastery by topic |
| **Voice Tutor** | Ask questions by typing or with the mic. Short answers with the lesson they came from; *I don't know* when not covered. **Check my wording** runs the Compliance Guard on a sentence |
| **Customer Roleplay** | Practise a call with an AI customer, then get a score with "what to say instead" |
| **Do it while I watch** | The 10 missions on the real screens, the practice lead file, *Reset my practice data*, and the payment exercise |
| **My training plan** | The check-up quiz, your weak areas with a lesson and a retest, **all lessons** (English, Tamil, Hindi drafts), teach-back and your progress report |

Labels you will see: **AI-worded** (phrased by the local AI model) or **Scripted** (fixed text). Scores and checks are
always fixed rules. **Practice example - needs confirmation** marks made-up practice about collections, overdue
payments, auctions and payments: these are not in the real CRM.

### First day
1. Log in with your training username and password (from your supervisor).
2. Open **AI Trainer → My training plan → Start check-up**: one question at a time. For each answer choose **Sure** or
   **Unsure**. Being sure but wrong is what gets retaught first.
3. Your plan then shows **Work on these first**: each weak topic has a **Lesson** and a **Retest**.
4. In a lesson, press **Mark as read**, then **Teach it back**: explain the topic in your own words and the trainer says
   what you covered and what is missing. The compliance and dispose-flow lessons also have Tamil and Hindi drafts.

### Missions (checked against your data)
1. **AI Trainer → Do it while I watch** lists the 10 missions. Open one and press **Start mission** (or
   **Start as Supervisor / Admin** when it needs another role: one click switches it, inside your own practice data).
2. The trainer shrinks to a small **coach** at the side of the page. Do the work on the real screens. Every few seconds the
   coach reads your practice data and tells you what you did, right or wrong, and ticks the steps.
3. Type the answer if the mission asks a question, then press **Check my work**. *Hint* and *Show me where* (a tour) help.
   The coach's **expand** button brings back the big window.

The 10 missions: create a campaign and import the practice lead file (read the imported / duplicates / skipped summary) ·
assign 6 leads to 3 employees (round-robin) · dispose a lead as *Call Back / Follow Up Required* with a date ·
dispose a lead as RNR and find it in the list · move a Converted lead back to its user · move a lead to Un-allocated ·
read a lead's assignment history · add a comment and an attachment · (supervisor) bulk-move one employee's Void leads ·
(admin) create a role with only Execution and Dashboard.

**Record a payment** (same page) is a made-up exercise inside the trainer: pick the right customer (watch for look-alike
names), the exact amount and the date the money was received.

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
- **In Execution:** pick a lead, then press **Start practice call**. Choose the customer and the language. After the
  call, use the real **Dispose lead** dialog, then **See my score**.
- **In the trainer:** **AI Trainer → Customer Roleplay** has the same customers plus three made-up practice ones
  (overdue payment, complaint about a delay, auction question). After the call you pick the outcome yourself.
- Talk with the mic or type. Never quote amounts or explain scheme codes: say you will confirm and call back.
- The score covers **communication, accuracy and decisions**. For each mistake it shows what you said and
  **what to say instead**.

### Progress
**AI Trainer → My training plan → Progress report** shows your missions, mastery, practice calls and your supervisor's
sign-off. **Print** makes a paper copy.

---

## For supervisors

- **Campaigns and leads (real screens):** on the dashboard, *Add new campaign* (name, category, priority, date, logo,
  *Upload leads*: CSV or Excel with the header `Lead Name, Phone Number, Email Address`). The upload summary shows
  imported / duplicates / skipped. **Assign leads:** pick leads and employees; they are shared round-robin.
- **Lead lists:** *Move* (e.g. to Un-allocated, which clears the assignee and sub-status), *Assign*, *Allocate*, and the
  assignment history of each lead.
- **AI Trainer → Trainees & content → Trainees:** every trainee with overall score, missions, quiz, calls and
  sure-but-wrong flags. **Report** opens one trainee's progress report (missions, mastery, practice calls and
  Compliance Guard flags) with **Print** and **Export CSV**.
  - **View this trainee's practice data** shows their data on the real screens, read-only (the strip turns blue;
    *Stop viewing* ends it).
  - **Sign off** (*Approve* needs the readiness gate, or a note) or **Needs more work**.
- **AI Trainer → Trainees & content → Call → Lesson:** paste a call transcript (`Agent: …` / `Customer: …` lines) or *Transcribe a recording*
  (only with local speech-to-text on; recordings never go online), fill the call fields (direction, status, start/end,
  the disposition saved), then **Create drafts**. Names, phones, Aadhaar, PAN, emails and account numbers are masked.
  The draft lesson and practice customer wait for an admin.

## For admins

- Everything a supervisor can do, plus **roles and permissions** on the real screens (permission names `<page>-<action>`).
- **AI Trainer → Trainees & content → Content:** every lesson, quiz, task file, tour, customer type and the approved
  facts, with **View**, **Approve** and **Back to draft**. The Voice Tutor only uses approved items (plus the labelled
  practice examples). To approve all real-CRM content at once: `python -m app.manage approve-content` from `apps/api`. Approving a Call-to-Lesson draft publishes
  it (lesson in the training plan, customer in practice calls); *Back to draft* takes it down.
- Logins, passwords and unlocking: README section 3 (`app.manage`).

## Not in this app (on purpose)

No real phone calls, no real WhatsApp/SMS/Email, no Google sign-in, no Google Cloud document reading (the AI
document extraction is a labelled simulation), and no real customer data.

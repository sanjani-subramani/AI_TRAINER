# User guide

Open **http://localhost:5173** after starting the app (README section 2). Logins are in the README.
Everything here is practice data. The orange **AI Trainer** button (top right) opens the trainer on every page.

---

## For trainees

### First day
1. Log in with your training username. Telecallers and DSR staff land on **CRM → My dashboard**; others on the **Dashboard**.
2. Click **AI Trainer** → **Guide** and press *Start tour*. The tour highlights each part of the screen and explains it.
3. Go to **AI Trainer → Learn**. Read the lessons for your role (each under 2 minutes). Lessons marked *Draft* are not yet approved by the manager.
4. Take the quiz. For every answer choose **Sure** or **Unsure** – be honest; it decides what you are retaught.
   - If you get a topic wrong, the **Remedial Tutor** shows a short lesson for that topic only.
   - Then explain it back in your own words (**teach-back**, typed or spoken), and take a **retest** with new questions.

### Practice tasks
1. **AI Trainer → Tasks** lists tasks for your role, e.g. "Mark an interested customer as Hot".
2. Press **Start task**, then do the work on the real screens (the CRM, receipt screen, auction screen…).
3. Press **Check**. The trainer looks at the **result in your practice data**, not at your clicks, and tells you what is right or missing.
   Hints are available if you are stuck.

### Telecalling (CRM module)
1. **CRM → Lists → Active**, switch on *My leads only*, click a lead.
2. The **dialer bar** at the bottom: press **Call** to start (simulated – only a timer, no real phone call), press it again to end.
3. **Dispose lead** opens: *Was call connected?*
   - **Not connected** → choose the reason. After **3 failed attempts** the lead goes to **Void**.
   - **Yes connect** → stage **In progress** (tag Hot/Warm/Cold/Other + next follow-up date), **Lost** (reason, optionally move to another campaign) or **Converted** (choose the scheme).
   - **Redial** → call again.
4. Add comments, attachments or a voice note on the lead page.

### Practice call with an AI customer
1. Open a lead, press **Start practice call** in the dialer bar (or **AI Trainer → Practice call**).
2. Choose the customer type (interested, doubtful about safety, price-sensitive, angry about a past problem, busy) and the language (English, Tamil, Hindi).
3. Agree to the voice consent screen, or choose **Use typing instead**.
4. Hold the microphone button to talk (push-to-talk), or type. The customer answers out loud.
5. End the call and fill the **Dispose lead** form as you would for a real call.
6. You get a score with feedback: greeting, correct scheme facts, objection handling, compliance, next step, and whether your disposition matches the call.

**Never** promise guaranteed returns, "no risk", a sure win in the auction, or ask for an OTP. The **Compliance Guard** flags these.
You can test a sentence before saying it: **Trainer → Compliance Guard → Check a script**.

### Ask the Trainer
**AI Trainer → Ask**: type or speak a question. Answers come only from approved training content and show the source lesson.
If the content does not cover it, the trainer says "I don't know" – ask your supervisor. Use 👍 / 👎 to rate answers.

### Readiness
**Trainer → My training** shows your readiness: tasks passed, quiz mastery per topic, practice-call scores, and the
**Ready for live calls** checklist. Being *sure but wrong* on a risky topic (scheme numbers, compliance) blocks the gate until you are retaught and retested.
Your supervisor gives the final sign-off.

### Reset
User menu (top right) → **Reset my practice data** gives you a fresh copy of the training company. Your training progress is kept.

---

## For supervisors (`supervisor` login)

- **CRM → Dashboard:** lead counts (All, Un-allocated, Active, Converted, Void, Inactive), 7-day chart, channel donut, un-allocated campaigns with **Assign**.
- **CRM → Campaigns → Add new campaign:** name, category, priority, date, logo colour, and an optional **CSV of leads** (columns `name, phone, city, email, address, product`).
- **CRM → Allocation:** pick leads and employees (filter by state / zone / subzone / branch / route, up to 200), **Allocate** or **Move** (to another user, back to Un-allocated, or to Inactive).
- **Trainer → Supervisor view:** every trainee's readiness, weak topics, risky "sure but wrong" answers, task and practice-call results.
  Open a trainee and press **Sign-off decision** (approved / not yet / revoked). If the gate is not met you must write a note.
- **Trainer → Compliance Guard → Practice-call report:** risky statements made in practice calls, per trainee and per rule.

## For admins (`admin` login)

- **Trainer → Content admin:** every lesson, quiz, task file, tour, persona, scenario and the scheme facts, with **Draft / Approved** state.
  Read an item and press **Approve**. Only approved content counts as final; Ask the Trainer uses approved content.
  Upload a new lesson (Markdown) – it arrives as Draft.
- **Trainer → Call-to-Lesson:**
  1. Paste a call transcript, one line per turn starting with `Agent:` or `Customer:`. Use only calls approved for training.
  2. Tick *This call is approved for training use*, press **Preview**. Phone, Aadhaar, PAN, e-mail, account numbers and
     names after "my name is / this is" are masked. **Read the masked transcript** – other names or addresses are not caught automatically.
  3. Check the draft lesson (what the customer worried about, good and weak replies, compliance problems) and the draft practice scenario.
  4. **Save as draft**, then approve both in **Content admin**. Only then do trainees see the lesson and can practise the scenario.
- **Settings (gear icon):** company, branches, departments, organisation hierarchy, collection buckets, KYC documents, SMS configuration, roles & permission.
- **Approved scheme facts** (`content/facts/schemes.json`) are the only source of numbers for the AI. Change numbers there, never in lessons.

## Operations, collection and accounts trainees

Practise on the same screens as the real CRM. Typical tasks:
- **Operation → Creation → Scheme / Group:** create a scheme (code like `3x30`), create a group, fill tickets, commence it with the PSO number.
- **Report → Member list → Add member:** individual / joint / company, nominee, KYC (Aadhaar + PAN), then enrol in a group.
- **Receipt:** choose the ticket, amount and payment mode (cash, UPI, NEFT/RTGS, cheque, NACH, wallet, multiple). Print the training receipt.
- **Collection:** due list by bucket, settle the day's receipts, transfer an agent.
- **Auction → Live auction:** set the minimum bid, start, take bids, close; the winner becomes SB. Then minute form, guarantor (add → approve → secondary approval), **Generate payable**, payment voucher approve and pay.
- **Accounts:** vouchers (payment, receipt, journal, contra, petty cash, expense with GST/TDS), **Posting**, books, trial balance, P&L, balance sheet, GST report, bank reconciliation.

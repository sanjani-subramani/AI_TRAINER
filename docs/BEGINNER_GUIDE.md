# Beginner's guide: what this app is, how it works, how to test it

## 1. What it is

Kodachadri Chits (KCPL) runs chit funds. Its staff use a **CRM** (a customer management system) to keep track of
**leads**, meaning people who might join, and to call them.

This app is a **practice copy** of that CRM with an **AI Trainer** built in. A new employee learns on it without
touching real customers. Every name and phone number is made up, nothing is dialled or sent, and every page says
**TRAINING MODE**.

## 2. The parts

| Part | What it does | Address |
| --- | --- | --- |
| Web app | The screens you click | http://localhost:5173 |
| API (backend) | Logins, rules and data | port 8000 |
| AI service | Trainer answers, AI customer, speech-to-text, scoring | port 8100 |
| Ollama | Runs the small language model on your Mac | port 11434 |

A click goes from the web app to the API, which saves to a database file (`apps/api/kcpl_training.db`). Anything
needing AI goes on to the AI service.

## 3. Start and stop

Start (keep the window open):

```bash
bash ~/Desktop/AI_TRAINER-real-crm-clone/scripts/start-mac.sh
```

Stop with **Ctrl + C** in that window. If it says a port is already in use, the app is already running.

## 4. Logins

| Username | Who it pretends to be | What it can do |
| --- | --- | --- |
| `admin` | Manager of everything | All screens, roles and permissions, approving training content |
| `supervisor` | Team leader | Campaigns, import leads, assign leads, check trainees, sign them off |
| `trainee1` to `trainee5` | New telecaller | Dashboard, view campaigns, call leads (Execution), AI Trainer |

**Passwords** are not written anywhere. To set a new one (change the name at the end):

```bash
cd ~/Desktop/AI_TRAINER-real-crm-clone/apps/api && ../../.venv/bin/python -m app.manage password supervisor
```

After **5 wrong passwords** a login locks. To unlock it:

```bash
cd ~/Desktop/AI_TRAINER-real-crm-clone/apps/api && ../../.venv/bin/python -m app.manage unlock supervisor
```

**Important:** each login has its **own copy** of the practice data. A campaign the supervisor creates does not
appear for trainee1.

## 5. Words you need

- **Lead:** a possible customer (name, phone, email). A phone number identifies a lead.
- **Campaign:** a group of leads for one drive, such as a festival offer.
- **Assign:** give leads to employees. They are dealt in turn (1, 2, 3, 1, 2, 3), called *round-robin*.
- **Status:** where the lead stands.

| Status | Meaning |
| --- | --- |
| Un-allocated | Nobody is working on it yet |
| Active | Assigned to someone |
| Converted | Became a customer |
| Inactive | Set aside |
| Void | Not usable. After 3 months as Void it becomes Inactive automatically |

- **Sub-status:** how interested they are: Hot, Warm, Cold, RNR (rang, no response), Not Interested, Not Now.
- **Disposition:** what you record after a call. It changes the sub-status, never the status. Only **Move** changes
  the status.

| Call outcome you choose | Sub-status becomes |
| --- | --- |
| Connected - Interested | Hot or Warm (you pick) |
| Connected - Not Interested | Not Interested |
| RNR or Line Busy | RNR |
| Call Back / Follow Up Required | Not Now, plus a follow-up date |
| Wrong Number | Unchanged (your remark is saved) |

## 6. The normal flow

1. **Supervisor** creates a campaign and uploads a lead file.
2. **Supervisor** assigns the leads to telecallers.
3. **Telecaller** opens **Execution**, clicks a lead, talks, then presses **Dispose lead**.
4. **Supervisor** looks at the results and moves leads (for example, back to Un-allocated).

## 7. The AI Trainer

Press the blue **AI Trainer** tab on the side of the screen, or Alt+T. Drag the tab up, down or to the other side if it is in the way; it remembers where you put it. A large workspace opens; drag its bottom-right corner to resize it,
or use the full-screen button. The tab hides while the trainer is open.

| Area | What it is for |
| --- | --- |
| Home | Your greeting, **one recommended next step**, progress and mastery by topic |
| Voice Tutor | Chat with the tutor by typing or with the mic. Short answers with sources; "I don't know" if not covered. **Check my wording** runs the Compliance Guard on a sentence |
| Customer Roleplay | Practise with an AI customer (overdue payment, complaint, auction query, plus the 5 CRM customers). Score for communication, accuracy and decisions, with "what to say instead" |
| Do it while I watch | Missions on the real CRM screens, plus a payment-entry exercise inside the trainer |
| My training plan | A check-up quiz, mastery per topic, weak areas with a lesson and a retest, your progress report |
| Trainees & content | Supervisor and admin: reports (print, export CSV, sign-off), content approval, Call → Lesson |

**Coach mode:** when you start a mission the workspace shrinks to a small coach docked at the side. It reads your
practice data (not the screen) every few seconds and says what it saw: right, wrong, or "check this". Steps tick off
as you go. If a mission needs another role, **Start as …** switches role in one click.

**Labels:** "AI-worded" means the local model phrased the reply; "Scripted" means fixed text. Scores, checks and
mastery are always fixed rules, never the model. Collections, overdue, auctions and payments are **made-up practice**
and carry the label *Practice example - needs confirmation*; they are not in the real CRM.

**Practice calls in Execution** still work as before: pick a lead, press **Start practice call**.

## 8. Test it yourself

Tick each line when the result matches. Before you start, set a password for `admin`, `supervisor` and `trainee1`.

### A. Login (any user)
- [ ] Sign in as `trainee1`. The **Execution** page (http://localhost:5173/execution) opens with the TRAINING MODE strip.
- [ ] Log out, then type a wrong password once. An error appears and you stay on the login page.

### B. Supervisor: campaign and import
- [ ] Sign in as `supervisor`. Open **AI Trainer → Do it while I watch** and download `practice-leads.csv`.
- [ ] Close the trainer. On the Dashboard press **Add new campaign**, fill name, category and date, choose the file
      under **Upload Leads**, and save.
- [ ] The first import reads **imported 5, duplicates 1, skipped 3**.

### C. Supervisor: assign
- [ ] Click the **Un-allocated** card, then **Assign** on your campaign. Tick 3 employees, continue, then tick the 5
      leads and proceed.
- [ ] The leads are shared 2, 2, 1 and are now **Active**.

### D. Trainee: call and dispose
- [ ] Sign in as `trainee1`, open **Execution** and click a lead. A timer starts (nothing is dialled).
- [ ] Press **Dispose lead**, choose **RNR**, then **Save Only**.
- [ ] The lead shows sub-status **RNR**.
- [ ] On another lead choose **Call Back / Follow Up Required** with a future date. It saves.

### E. Trainee: practice call
- [ ] Press **Start practice call**, pick *doubtful about safety*, language English.
- [ ] Type a greeting. The customer replies.
- [ ] Type "Your money is 100% safe". A warning flags it.
- [ ] End the call, dispose the lead, press **See my score**. A score out of 100 appears.

### F. Trainee: learning
- [ ] **AI Trainer → Home** shows one next step. **My training plan → Start check-up**: one question at a time,
      instant right/wrong.
- [ ] **Do it while I watch → mission 4 → Start mission.** The coach docks. Dispose a lead as RNR: the coach says
      what you did. Type the phone number, **Check my work** → *Mission complete!*
- [ ] **Do it while I watch → Record a payment:** pick the wrong look-alike customer once; it explains why.
- [ ] **Voice Tutor:** ask about the weather. It says it doesn't know.
- [ ] **Customer Roleplay → Overdue payment:** say "we will take legal action". It is flagged; the score lists what
      to say instead.

### G. Supervisor and admin
- [ ] As `supervisor`, **Trainees & content → Trainees → Report** shows trainee1's missions, mastery, calls and
      Compliance Guard flags. Try **Export CSV** and **Sign off**.
- [ ] As `admin`, **Trainees & content → Content**: approve a lesson, then ask about it in **Voice Tutor**. It
      answers with a source.
- [ ] As `admin`, open **Roles & Permission** from the top menu. As `trainee1`, that entry is not shown.

### Start again
**AI Trainer → Do it while I watch → Reset** restores your own practice copy.

## 9. Automated tests

```bash
cd ~/Desktop/AI_TRAINER-real-crm-clone/apps/api && ../../.venv/bin/python -m pytest tests -q
```

```bash
cd ~/Desktop/AI_TRAINER-real-crm-clone/apps/ai && ../../.venv/bin/python -m pytest tests -q
```

```bash
cd ~/Desktop/AI_TRAINER-real-crm-clone/apps/web && npx jest
```

```bash
cd ~/Desktop/AI_TRAINER-real-crm-clone/e2e && npx playwright test -c playwright.config.js
```

The last one drives Edge through the whole flow by itself, using separate test data.

## 10. Limits on this Mac

- The AI model is small, so the customer sometimes drifts out of character.
- Tamil and Hindi use prepared draft lines that no native speaker has checked.
- Calls, WhatsApp, SMS, Email and ID document reading are simulated.
- Speaking into the microphone has not been tried yet.

## 11. When something goes wrong

| Problem | Fix |
| --- | --- |
| Page does not open | Run the start command in section 3 |
| "Account locked" | Run the unlock command in section 4 |
| "Session expired" | Sign in again |
| Queue is empty | You may have moved or disposed your leads: reset your practice data |
| AI replies look fixed | Ollama is not running: stop and start the app |

Noting a bug: write the **login used, the page, what you clicked, what you expected and what happened**, and take a
screenshot.

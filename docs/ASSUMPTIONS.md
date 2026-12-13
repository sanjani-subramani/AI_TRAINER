# Assumptions to confirm with sir / Kodachadri

Business rules that could **not** be confirmed from Figma or the live CRM. Each one has a sensible default in the clone,
is marked in code with `ASSUMPTION`, and must be confirmed (or corrected) by sir or Kodachadri's manager.

**Status column:** `open` = waiting for confirmation · `confirmed` · `changed` (write what changed).

## Chit schemes, groups and auctions

| # | Assumption (what the clone does today) | Where | Status |
| --- | --- | --- | --- |
| A-01 | Scheme code means **lakhs × months**: `3x30` = chit value ₹3,00,000 for 30 months. | `content/facts/schemes.json`, `apps/api/app/seed.py`, lesson `scheme-group` | open |
| A-02 | Foreman's commission **5 %** of chit value; **GST 18 %** on the commission (seen in an older QCerebrum config). | `content/facts/schemes.json`, `services/ops.py` | open |
| A-03 | Bid limits: minimum bid 5 %, maximum bid 40 % of chit value. | `content/facts/schemes.json` | open |
| A-04 | **Members = months** (every member wins once). A scheme with a different member count is rejected. | `routers/operations.py` | open |
| A-05 | **Month 1 goes to the foreman** (company) without an auction. | `seed.py`, `operations.py` (commence) | open |
| A-06 | A group can **start only when every ticket is filled** and the registrar (PSO) order number is entered. | `operations.py` | open |
| A-07 | Dividend = (winning bid − commission) ÷ members, and it is **taken off the next month's installment** of every member. | `services/ops.py`, `auction.py` | open |
| A-08 | Ticket statuses: **SB** = prized subscriber after the auction; **ASB** = payable voucher raised (guarantor approved); **APS** = prize amount paid. | `auction.py`, `operations.py` | open |
| A-09 | In training, any scheduled auction can be started at once (no need to wait for the auction date). | `auction.py` | open |
| A-10 | Cancelling an auction after allocation is allowed only until the prize payable is released; the winner goes back to NPS and a re-auction is scheduled. | `auction.py` | open |
| A-11 | Prize payable can be generated only after the guarantor has **primary and secondary approval**; outstanding dues are deducted from the payable. | `operations.py` (payable) | open |

## Receipts, collection and accounts

| # | Assumption | Where | Status |
| --- | --- | --- | --- |
| A-12 | Cash receipts of **₹2,00,000 or more are refused** (Income-tax section 269ST). | `operations.py` | open |
| A-13 | UPI / NEFT / NACH / wallet / autopay receipts need a reference number; cheque needs number + bank; "multiple" mode needs 2+ parts that add up. | `operations.py` | open |
| A-14 | A receipt can be cancelled only while it is **unsettled**; a settled receipt needs a repayment voucher instead. | `operations.py` | open |
| A-15 | Payments are applied to the **oldest unpaid month first**; anything extra is kept as advance. | `services/ops.py` | open |
| A-16 | Due-list buckets: 0–30, 31–60, 61–90, 90+ days overdue. | `services/ops.py` | open |
| A-17 | Petty cash limit **₹5,000 per voucher**. | `routers/accounts.py` | open |
| A-18 | Cash expenses above **₹10,000 are blocked** (Income-tax 40A(3)). | `routers/accounts.py` | open |
| A-19 | Bank reconciliation is **simulated**: entries older than 30 days count as cleared by the bank. | `routers/accounts.py` | open (simulation) |
| A-20 | Financial year runs 1 April – 31 March. Ledger names and groups (e.g. "SBI current account") are generic examples. | `routers/accounts.py`, `seed.py` | open |

## DSR / telecalling CRM

| # | Assumption | Where | Status |
| --- | --- | --- | --- |
| A-21 | A lead becomes **Inactive after 90 days** without progress ("3 months"). | `services/lead_rules.py` | open |
| A-22 | A connected call **resets** the failed-attempt counter. | `lead_rules.py` | open |
| A-23 | "Next follow up date" is **mandatory** for In progress. | `lead_rules.py` | open |
| A-24 | A **Lost** lead that is not moved to another campaign goes to the **Void** list. | `lead_rules.py` | open |
| A-25 | Moving a Lost lead to another campaign puts it back in that campaign's **Un-allocated** pool. | `lead_rules.py` | open |
| A-26 | Calls are simulated (timer only). No telephony, no real phone numbers are dialled. | `DialerBar.tsx` | by design |

## Organisation, roles and members

| # | Assumption | Where | Status |
| --- | --- | --- | --- |
| A-27 | Role names and rights (admin, supervisor, telecaller, DSR, operations, collection agent, accounts) are defaults; the real "Roles & permission" matrix was not visible. | `apps/api/app/roles.py` | open |
| A-28 | Full branch names are guessed from the codes on the live site (YPR, SGR, SMG, RMN, DSH, RNR). | `seed.py` | open |
| A-29 | Aadhaar is stored masked (`XXXX-XXXX-1234`); KYC counts as verified when both PAN and Aadhaar are given. A nominee is required except for company members. | `operations.py` | open |
| A-30 | Legal case stages: Notice sent → Reply awaited → Suit filed → Hearing → Decree → Execution, plus Settled / Closed at any time; a court name is needed from "Suit filed". | `routers/legal_hr.py` | open |

## AI Trainer

| # | Assumption | Where | Status |
| --- | --- | --- | --- |
| A-31 | Readiness weights and pass marks: topic mastered at 75 % (last 4 answers); risky topics need 90 %; 80 % of role tasks; practice-call average 70 with 3 personas. These are proposals. | `services/readiness.py` | open |
| A-32 | Being **confident and wrong on a risky topic** blocks the "Ready for live calls" gate until retaught and retested. | `readiness.py` | open |
| A-33 | Expected dispositions for each AI customer persona (e.g. price-sensitive → In progress Warm/Hot). | `content/personas/*.yaml` | open |
| A-34 | Compliance Guard phrase list (guaranteed returns, no risk, sure win, doubling, OTP/PIN, personal account, false urgency, tax-free) is a draft for Kodachadri's compliance owner. | `apps/ai/app/compliance.py` | open |
| A-35 | Call-to-Lesson masks phone, Aadhaar, PAN, e-mail, account numbers and names after "my name is / this is". Other names or addresses said in a call are **not** caught automatically – a person must read the transcript before approving. | `apps/ai/app/call_to_lesson.py`, `routers/phase7.py` | open |
| A-36 | All training content (lessons, quizzes, tasks, personas, scheme facts) is **Draft** until approved in Content admin. Tamil and Hindi texts are draft translations that need a native speaker. | `content/` | open |

## Scope notes (not business rules)

- Screens were built from the menu map in `CLAUDE.md` and the frame names in `docs/FIGMA_SCREENS.md`. Only two Figma frames were viewed directly (Login and the DSR supervisor dashboard); **the other screens were not compared with their Figma frames** (call limit). Export PNGs of the frames you want checked into `docs/figma/`.
- Agent mobile app and customer mobile app are out of scope (CLAUDE.md section 7).

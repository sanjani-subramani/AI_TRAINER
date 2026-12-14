---
id: dispose-flow
title: Calling and disposing a lead in Execution
topic: dispose-flow
order: 50
minutes: 4
source: real CRM frontend (Execution, CallAreaSection); sub-status mapping is ASSUMPTION A-100
---
# Calling and disposing a lead in Execution

1. Pick a lead in **your campaign queue**. The queue shows your **Active** leads.
2. The call starts. In training the call is **simulated**: the timer runs and nothing is dialled.
3. Press **Dispose lead** and fill the dialog:
   - **Call Outcome**: Connected - Interested, Connected - Not Interested, RNR (Ring No Response),
     Call Back / Follow Up Required, Wrong Number, Line Busy.
   - **Next Follow-up Date & Time** (for Call Back / Follow Up).
   - **Product / Scheme Interest**.
   - **Disposition Remarks** – what the customer said, in one or two lines.
4. **Save Only** keeps you on the lead; **Save & Next Lead** opens the next lead in the queue.

## What the outcome does to the sub-status
*Needs confirmation by the company (ASSUMPTION A-100).* In the training app:

| Call outcome | Sub-status |
| --- | --- |
| Connected - Interested | **HOT** or **WARM** (you pick) |
| Connected - Not Interested | **NOT_INTERESTED** |
| RNR, Line Busy | **RNR** |
| Call Back / Follow Up Required | **NOT_NOW** + the follow-up date |
| Wrong Number | no change (remark only) |

The dispose dialog **never changes the status** (Active stays Active). Only **Move** changes a status.

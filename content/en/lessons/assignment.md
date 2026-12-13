---
id: assignment
title: Assigning leads (round-robin)
topic: assignment
order: 40
minutes: 3
source: real CRM backend (LeadAssignmentService, ApplicationConstants)
---
# Assigning leads (round-robin)

Supervisors assign leads from the **Dashboard**: **Un-allocated** card → **Assign** on a campaign →
pick employees → pick leads → **Proceed**.

## Round-robin
Leads are shared **in turn**: employee 1, 2, 3, then 1, 2, 3 again. Six leads for three employees = two each.

## Rules
- The **first assignment** makes a lead **Active**.
- A **reassignment** keeps the lead's current status (a Void lead stays Void with its new employee).
- If a lead already belongs to a **different** employee and this is not a reassignment, the CRM refuses with
  **"Lead is already assigned to a different employee"**.
- A lead that already belongs to the chosen employee is skipped.

## History
Every assignment writes a history row: from, to, by whom, when, the reason and the old and new status.
Reasons: **"Initial Assignment"**, or **"Reassigned from Employee A to Employee B"**.

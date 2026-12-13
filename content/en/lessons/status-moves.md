---
id: status-moves
title: Moving leads between statuses
topic: status-moves
order: 60
minutes: 3
source: real CRM frontend (ConfirmationModal, DashboardContentAreaSection); backend updateLeadStatus
---
# Moving leads between statuses

On the **Dashboard**, pick a card and use **Move** on a campaign or employee row.

| Card | Move options |
| --- | --- |
| Active | Move to Another User, Move to Un-allocated |
| Converted, Void, Inactive | Reassign to Current User, Move to Another User, Move to Un-allocated |

- **Reassign to Current User** – the leads go back to **Active** with the same employee.
- **Move to Another User** – opens the employee list to pick the new employee (a reassignment).
- **Move to Un-allocated** – the leads become Un-allocated; **assignee and sub-status are cleared**.

A move on a row is a **bulk move**: every lead with that status (for that employee, if it is an employee row)
moves together, from one status to the other. The only automatic move: a lead that has been in Void for 3 months
becomes Inactive (checked once a day).

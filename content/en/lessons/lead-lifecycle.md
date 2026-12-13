---
id: lead-lifecycle
title: Lead status and sub-status
topic: lead-lifecycle
order: 20
minutes: 3
source: real CRM backend (LeadStatus, CampaignLeadService.updateLeadStatus)
---
# Lead status and sub-status

A **lead** is a person (name, phone, email, address, product). The same person can be in several campaigns.
Inside each campaign the lead has its own **status**, **sub-status**, **assigned employee** and **assigned date**.

## Statuses
| Status | Meaning |
| --- | --- |
| **UNALLOCATED** (Un-allocated) | In the campaign, not given to anyone yet |
| **ACTIVE** | Given to an employee to work |
| **CONVERTED** | The customer joined |
| **VOID** | Closed as not useful |
| **INACTIVE** | Parked |

A new lead in a campaign always starts as **Un-allocated**. The **first assignment** makes it **Active**.

## Sub-statuses
**HOT**, **WARM**, **COLD**, **RNR** (ring no response), **NOT_INTERESTED**, **NOT_NOW**.
The sub-status says how the last conversation went.

## Rules to remember
- A person moves a lead to **Void** by hand (Move). A lead that **stays in Void for 3 months** moves to **Inactive**
  automatically (a daily check), and the move is written in the lead's history. No other status changes by itself.
- Moving a lead to **Un-allocated** clears its **assigned employee** and its **sub-status**.
- Moving a lead to **Converted** clears its **sub-status**.
- Every status change is written to the lead's **assignment history** with the text
  "Status changed from X to Y".

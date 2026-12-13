---
id: members-kyc
title: Members and KYC
topic: member-kyc
order: 90
minutes: 2
source: real CRM backend (MemberService)
---
# Members and KYC

A **member** can be **individual**, **joint** or a **company**, with address, bank, occupation, nominee and
documents.

## KYC status
KYC is **COMPLETE** when **any one** of these numbers is present: **Aadhaar**, **PAN**, **Passport** or
**Driving Licence**. Otherwise it is **INCOMPLETE**.

## Duplicate checks
The CRM refuses a second member with the same **Aadhaar** or **PAN**, and a second employee with the same
**phone** or **email**.

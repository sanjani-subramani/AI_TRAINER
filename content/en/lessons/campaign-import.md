---
id: campaign-import
title: Creating a campaign and importing leads
topic: campaign-import
order: 30
minutes: 3
source: real CRM backend (CampaignService, LeadImportService, LeadFileParserAdapter)
---
# Creating a campaign and importing leads

## The campaign form
- **Campaign name** – required, at most 150 characters, and **unique** (a second campaign with the same name
  fails with "A campaign with this name already exists").
- **Campaign category** – required.
- **Priority** – High, Medium or Low.
- **Created date** – the campaign date (dd-mm-yyyy).
- **Logo** (optional) and **Upload Leads** (optional lead file).

## The lead file
- File types: **csv, xlsx, xls, docx, pdf**.
- The first row is the header: **Lead Name, Phone Number, Email Address**.
- Phone numbers are cleaned: only digits are kept, and the **last 10 digits** are used.

## The import summary
After an import the CRM counts every row:
- **Imported** – added to the campaign (a new lead, or an existing lead reused).
- **Duplicates** – the phone number is **already in this campaign**.
- **Skipped** – the row is not valid: no name, a bad phone number, or a bad email.

Each row also gets its own outcome, so you can see which rows were skipped and why.
New leads always start as **Un-allocated**.

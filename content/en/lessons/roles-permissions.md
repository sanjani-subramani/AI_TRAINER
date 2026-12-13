---
id: roles-permissions
title: Roles and permissions
topic: roles-permissions
order: 80
minutes: 2
source: real CRM (app_permission.csv, screenPermissionDefinitions.js, AuthorizationInterceptor)
---
# Roles and permissions

- Every employee has one **role** (for example Supervisor or CRM_DIALER). A role is a list of
  **permissions** named **page-action**, such as `execution-view`, `campaign-add`, `assignleads-edit`.
- Each API call checks the permission for its path; menus you have no permission for are hidden.
- **Dashboard view** is always granted.
- **Campaign add or edit** includes **Upload leads**.
- Admins create roles in **Roles and Permissions** and tick the permissions for each page.

In the training app, the telecaller role (CRM_DIALER) has Execution, Dashboard and Campaign view.

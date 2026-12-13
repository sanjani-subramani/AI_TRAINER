/**
 * Categories and screens for CRM Roles & Permissions.
 *
 * Only screens that exist in the UI are listed, and every enabled flag maps to a
 * perm_name (`<page>-<action>`) seeded in the backend api_permission.csv.
 */
export const CATEGORIES = [
  "Operation",
  "HR",
  "Admin",
];

export const SCREEN_DEFINITIONS = {
  Operation: [
    {
      name: "Campaign & Leads",
      pages: [
        {
          name: "Campaign",
          view: true,
          add: true,
          edit: true,
          delete: false,
        },
        {
          name: "Assign leads",
          view: true,
          add: false,
          edit: true,
          delete: false,
        },
      ],
    },
    {
      name: "Dialer & Execution",
      pages: [
        {
          name: "Execution",
          view: true,
          add: false,
          edit: false,
          delete: false,
        },
      ],
    },
  ],
  HR: [
    {
      name: "Employee Management",
      pages: [
        {
          name: "Employee",
          view: true,
          add: true,
          edit: true,
          delete: true,
        },
      ],
    },
  ],
  Admin: [
    {
      name: "Admin Setup",
      pages: [
        {
          name: "Company Profile",
          view: true,
          add: false,
          edit: true,
          delete: false,
        },
        {
          name: "Department",
          view: true,
          add: false,
          edit: false,
          delete: false,
        },
        {
          name: "Hierarchy",
          view: true,
          add: false,
          edit: false,
          delete: false,
        },
        {
          name: "Branch",
          view: true,
          add: true,
          edit: true,
          delete: false,
        },
        {
          name: "Roles & Permission",
          view: true,
          add: true,
          edit: true,
          delete: true,
        },
      ],
    },
  ],
};

/**
 * Backend perms that are not shown in the matrix but are required by the APIs a
 * visible checkbox unlocks. They are saved alongside the visible perm.
 *   campaign-add/edit -> campaign-uploadleads (/leads/import, /leads/add)
 */
export const IMPLIED_PERMISSIONS = {
  "campaign-add": [{ category: "Operation", page: "Campaign", action: "Upload Leads" }],
  "campaign-edit": [{ category: "Operation", page: "Campaign", action: "Upload Leads" }],
};

// The Dashboard is open to every role (it is not in the matrix), but its APIs (/dashboard/list,
// /campaigns/list, lead stats) need dashboard-view on the backend, so every role saves it.
// This also keeps a role listed in /allRoles when nothing is ticked.
const ALWAYS_GRANTED = [{ category: "Operation", page: "Dashboard", action: "view" }];

const normalizeKey = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

const ALLOWED_ACTIONS = Object.entries(SCREEN_DEFINITIONS).reduce((map, [category, groups]) => {
  groups.forEach((group) =>
    group.pages.forEach((page) =>
      ["view", "add", "edit", "delete"]
        .filter((action) => page[action])
        .forEach((action) => map.set(`${category}|${normalizeKey(page.name)}|${action}`, true))
    )
  );
  return map;
}, new Map());

/**
 * Builds the list saved for a role: drops anything no longer offered by the matrix
 * (removed screens, old special actions, previously implied perms) and re-adds the
 * implied perms for what is ticked, plus the perms every role gets.
 */
export const buildRolePermissionPayload = (payload = []) => {
  const selected = payload.filter((p) =>
    ALLOWED_ACTIONS.has(`${p.category}|${normalizeKey(p.page)}|${String(p.action || "").toLowerCase()}`)
  );

  const implied = selected.flatMap(
    (p) => IMPLIED_PERMISSIONS[`${normalizeKey(p.page)}-${String(p.action).toLowerCase()}`] || []
  );

  return [...selected, ...implied, ...ALWAYS_GRANTED];
};

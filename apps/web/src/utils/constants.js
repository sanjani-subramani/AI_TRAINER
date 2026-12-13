export const APP_NAME = "Kodachadri Chit Fund Admin Dashboard";

export const USER_ROLES = {
  DIALER: "CRM_DIALER",
  SUPERVISOR: "CRM_SUPERVISOR",
  ADMIN: "ADMIN",
  USER: "USER",
};

export const isDialerRole = (role, userName) => {
  if (!role && !userName) return false;
  const normalizedRole = String(role || "").toUpperCase().trim();
  return (
    normalizedRole === USER_ROLES.DIALER ||
    normalizedRole === "DIALER" ||
    normalizedRole === "ROLE_CRM_DIALER" ||
    normalizedRole === "USER" ||
    userName === "mahi"
  );
};

export const ROUTES = {
  login: "/login",
  dashboard: "/dashboard",
  companyView: "/company-view",
  companyEdit: "/company-edit",
  branchList: "/branch-list",
  branchCreation: "/branch-creation",
  branchView: "/branch-view/:id",
  branchEdit: "/branch-edit/:id",
  department: "/department",
  organizationHierarchy: "/organization-hierarchy",
  employeeList: "/employee-list",
  employeeCreation: "/employee-creation",
  employmentEntry: "/employment-entry",
  employeeWorkAssignment: "/employee-work-assignment",
  employeeView: "/employee-view/:id",
  assignLeads: "/assign-leads",
  assignCampaignLeads: "/assign-campaign-leads",
  memberDetailView: "/member-detail-view",
  userDashboard: "/user-dashboard",
  execution: "/execution",
  campaignsListAll: "/campaigns-list-all",
  campaignsListUnallocated: "/campaigns-list-unallocated",
  campaignsListActive: "/campaigns-list-active",
  campaignsListConverted: "/campaigns-list-converted",
  campaignsListVoid: "/campaigns-list-void",
  campaignsListInactive: "/campaigns-list-inactive",
  rolesPermission: "/roles-permission",
  rolePermissionDetail: "/roles-permission/:role",
};

/** Breadcrumb page titles keyed by route path. */
export const PAGE_BREADCRUMB_TITLES = {
  [ROUTES.rolesPermission]: "Roles",
  "/roles-permission/:role": "Permissions",
  [ROUTES.dashboard]: "Dashboard",
  [ROUTES.companyView]: "Company Profile",
  [ROUTES.companyEdit]: "Edit Company Information",
  [ROUTES.branchList]: "Branch Information",
  [ROUTES.branchCreation]: "Add Branch",
  [ROUTES.branchView]: "Branch View",
  [ROUTES.branchEdit]: "Edit Branch",
  [ROUTES.department]: "Department",
  [ROUTES.organizationHierarchy]: "Hierarchy",
  [ROUTES.campaignsListAll]: "All Campaigns",
  [ROUTES.campaignsListUnallocated]: "Unallocated Campaigns",
  [ROUTES.campaignsListActive]: "Active Campaigns",
  [ROUTES.campaignsListConverted]: "Converted Campaigns",
  [ROUTES.campaignsListVoid]: "Void Campaigns",
  [ROUTES.campaignsListInactive]: "Inactive Campaigns",
  [ROUTES.assignLeads]: "Employee List",
  [ROUTES.assignCampaignLeads]: "Assign Campaign Leads",
  [ROUTES.userDashboard]: "User Dashboard",
  [ROUTES.execution]: "Execution",
  "/member-detail-view": "Member Detail",
  "/member-dashboard": "Member Dashboard",
  "/member-dashboard-detail": "Member Dashboard Detail",
  "/employee-list": "Employee information",
  [ROUTES.employeeCreation]: "Employee Dashboard",
  "/employment-entry": "Member Entry",
  [ROUTES.employeeWorkAssignment]: "Add Employee Information",
  [ROUTES.employeeView]: "Employee Details",
  "/employment-detail": "Employment Detail",
  "/employee-profile": "Employee Profile",
};

/**
 * Full breadcrumb trails for nested pages.
 * Each entry is { path, label }. Last item is the current page (not linked).
 */
export const PAGE_BREADCRUMB_TRAILS = {
  [ROUTES.rolesPermission]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.rolesPermission, label: "Roles" },
  ],
  [ROUTES.dashboard]: [{ path: ROUTES.dashboard, label: "Dashboard" }],
  [ROUTES.assignLeads]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.assignLeads, label: "Employee List" },
  ],
  [ROUTES.assignCampaignLeads]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.assignLeads, label: "Employee List" },
    { path: ROUTES.assignCampaignLeads, label: "Assign Campaign Leads" },
  ],
  [ROUTES.companyView]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.companyView, label: "Company Profile" },
  ],
  [ROUTES.companyEdit]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.companyView, label: "Company Profile" },
    { path: ROUTES.companyEdit, label: "Edit Company Information" },
  ],
  [ROUTES.branchList]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.branchList, label: "Branch Information" },
  ],
  [ROUTES.branchCreation]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.branchList, label: "Branch Information" },
    { path: ROUTES.branchCreation, label: "Add Branch" },
  ],
  [ROUTES.department]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.department, label: "Department" },
  ],
  [ROUTES.organizationHierarchy]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.organizationHierarchy, label: "Hierarchy" },
  ],
  [ROUTES.campaignsListAll]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.campaignsListAll, label: "All Campaigns" },
  ],
  [ROUTES.campaignsListUnallocated]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.campaignsListUnallocated, label: "Unallocated Campaigns" },
  ],
  [ROUTES.campaignsListActive]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.campaignsListActive, label: "Active Campaigns" },
  ],
  [ROUTES.campaignsListConverted]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.campaignsListConverted, label: "Converted Campaigns" },
  ],
  [ROUTES.campaignsListVoid]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.campaignsListVoid, label: "Void Campaigns" },
  ],
  [ROUTES.campaignsListInactive]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.campaignsListInactive, label: "Inactive Campaigns" },
  ],
  "/member-dashboard": [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: "/member-dashboard", label: "Member Dashboard" },
  ],
  "/member-dashboard-detail": [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: "/member-dashboard", label: "Member Dashboard" },
    { path: "/member-dashboard-detail", label: "Member Dashboard Detail" },
  ],
  "/member-detail-view": [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: "/member-detail-view", label: "Member Detail" },
  ],
  "/employee-list": [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: "/employee-list", label: "Employee information" },
  ],
  [ROUTES.employeeCreation]: [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.employeeCreation, label: "Employee Dashboard" },
  ],
  "/employment-entry": [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: ROUTES.employeeList, label: "Employee information" },
    { path: ROUTES.employmentEntry, label: "Member Entry" },
  ],
  "/employment-detail": [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: "/employee-list", label: "Employee information" },
    { path: "/employment-detail", label: "Employment Detail" },
  ],
  "/employee-profile": [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: "/employee-list", label: "Employee information" },
    { path: "/employee-profile", label: "Employee Profile" },
  ],
};

export const getPageBreadcrumbTitle = (pathname) =>
  PAGE_BREADCRUMB_TITLES[pathname] || "Dashboard";

const CAMPAIGN_LEAD_LIST_LABELS = {
  [ROUTES.campaignsListAll]: "All Leads",
  [ROUTES.campaignsListUnallocated]: "Un-allocated Leads",
  [ROUTES.campaignsListActive]: "Active Leads",
  [ROUTES.campaignsListConverted]: "Converted Leads",
  [ROUTES.campaignsListVoid]: "Void Leads",
  [ROUTES.campaignsListInactive]: "Inactive Leads",
};

export const getPageBreadcrumbTrail = (pathname, locationState) => {
  // Opened for one campaign (e.g. a count link on the dashboard): Dashboard / <campaign> / <status> Leads.
  if (CAMPAIGN_LEAD_LIST_LABELS[pathname] && locationState?.campaignName) {
    return [
      { path: ROUTES.dashboard, label: "Dashboard" },
      {
        path: ROUTES.dashboard,
        label: locationState.campaignName,
        selectCampaign: { name: locationState.campaignName, id: locationState.campaignId ?? null },
      },
      { path: pathname, label: CAMPAIGN_LEAD_LIST_LABELS[pathname] },
    ];
  }

  if (
    pathname === ROUTES.employmentEntry
    && locationState?.from === ROUTES.employeeCreation
  ) {
    return [
      { path: ROUTES.dashboard, label: "Dashboard" },
      { path: ROUTES.employeeCreation, label: "Employee Dashboard" },
      { path: ROUTES.employmentEntry, label: "Member Entry" },
    ];
  }

  if (pathname === ROUTES.employeeWorkAssignment) {
    if (locationState?.employeeDbId) {
      const trail = [
        { path: ROUTES.dashboard, label: "Dashboard" },
        { path: ROUTES.employeeList, label: "Employee information" },
      ];
      if (locationState?.from) {
        trail.push({ path: locationState.from, label: "Employee Details" });
      }
      trail.push({ path: ROUTES.employeeWorkAssignment, label: "Edit Employee information" });
      return trail;
    }

    if (locationState?.personalInfoSnapshot) {
      return [
        { path: ROUTES.dashboard, label: "Dashboard" },
        { path: ROUTES.employeeList, label: "Employee information" },
        { path: ROUTES.employmentEntry, label: "Member Entry" },
        { path: ROUTES.employeeWorkAssignment, label: "Add Employee Information" },
      ];
    }

    return [
      { path: ROUTES.dashboard, label: "Dashboard" },
      { path: ROUTES.employeeList, label: "Employee information" },
      { path: ROUTES.employeeWorkAssignment, label: "Add Employee Information" },
    ];
  }

  if (pathname.startsWith("/employee-view/")) {
    const fromPath = locationState?.from;
    if (fromPath === ROUTES.employeeCreation) {
      return [
        { path: ROUTES.dashboard, label: "Dashboard" },
        { path: ROUTES.employeeCreation, label: "Employee Dashboard" },
        { path: pathname, label: "Employee Details" },
      ];
    }

    return [
      { path: ROUTES.dashboard, label: "Dashboard" },
      { path: ROUTES.employeeList, label: "Employee information" },
      { path: pathname, label: "Employee Details" },
    ];
  }

  if (PAGE_BREADCRUMB_TRAILS[pathname]) {
    return PAGE_BREADCRUMB_TRAILS[pathname];
  }

  if (pathname.startsWith("/roles-permission/")) {
    return [
      { path: ROUTES.dashboard, label: "Dashboard" },
      { path: ROUTES.rolesPermission, label: "Roles" },
      { path: pathname, label: "Permissions" },
    ];
  }

  if (pathname.startsWith("/branch-view/")) {
    return [
      { path: ROUTES.dashboard, label: "Dashboard" },
      { path: ROUTES.branchList, label: "Branch Information" },
      { path: pathname, label: "Branch View" },
    ];
  }

  if (pathname.startsWith("/branch-edit/")) {
    const branchId = pathname.split("/").pop();
    return [
      { path: ROUTES.dashboard, label: "Dashboard" },
      { path: ROUTES.branchList, label: "Branch Information" },
      { path: `/branch-view/${branchId}`, label: "Branch View" },
      { path: pathname, label: "Edit Branch" },
    ];
  }

  const title = getPageBreadcrumbTitle(pathname);
  if (pathname === ROUTES.dashboard) {
    return [{ path: ROUTES.dashboard, label: "Dashboard" }];
  }

  return [
    { path: ROUTES.dashboard, label: "Dashboard" },
    { path: pathname, label: title },
  ];
};

export const getEmployeeViewPath = (id) =>
  ROUTES.employeeView.replace(":id", encodeURIComponent(String(id)));

export const CAMPAIGN_PRIORITIES = ["HIGH", "MEDIUM", "LOW"];

export const CAMPAIGN_LEAD_FILE_EXTENSIONS = [".pdf", ".xlsx", ".csv", ".doc"];

export const CAMPAIGN_LOGO_FILE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp"];

export const CAMPAIGN_DATE_FORMAT = "DD-MM-YYYY";

export const CAMPAIGN_DATE_PATTERN = /^\d{2}-\d{2}-\d{4}$/;

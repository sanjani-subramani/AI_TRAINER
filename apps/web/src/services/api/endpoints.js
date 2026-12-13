const API_V1 = "/api/v1";

export const endpoints = {
  health: "/actuator/health",

  login: `${API_V1}/auth/login`,
  forgotPassword: `${API_V1}/auth/forgot-password`,
  emailConfirmation: `${API_V1}/auth/email-confirmation`,
  resetPassword: `${API_V1}/auth/reset/password`,

  campaigns: `${API_V1}/campaigns/list`,
  campaignCreate: `${API_V1}/campaigns/create`,
  campaignById: (campaignId) => `${API_V1}/campaigns/get/${campaignId}`,
  campaignUpdate: (campaignId) => `${API_V1}/campaigns/update/${campaignId}`,
  campaignLeads: (campaignId) => `${API_V1}/campaigns/${campaignId}/leads/add`,
  campaignLeadsList: (campaignId) => `${API_V1}/campaigns/${campaignId}/leads/list`,
  campaignLeadImport: (campaignId) => `${API_V1}/campaigns/${campaignId}/leads/import`,
  campaignLeadById: (campaignId, leadId) => `${API_V1}/campaigns/${campaignId}/leads/update/${leadId}`,
  campaignLeadStatus: (campaignId) => `${API_V1}/campaigns/${campaignId}/leads/status`,
  campaignAssignment: (campaignId) => `${API_V1}/campaigns/${campaignId}/assignment`,
  campaignLeadStats: (campaignId) => `${API_V1}/campaigns/${campaignId}/lead-stats`,

  leadStatuses: `${API_V1}/lead-statuses`,
  campaignLeadStatsAll: `${API_V1}/campaign-lead-stats`,
  dashboardList: `${API_V1}/dashboard/list`,

  employeesList: `${API_V1}/employees/list`,
  employeesCreate: `${API_V1}/employees/create`,
  employeesUpdate: `${API_V1}/employees/update`,
  employeeById: (id) => `${API_V1}/employees/get/${encodeURIComponent(id)}`,
  employeeDropdownConfig: `${API_V1}/employees/dropdown-config`,
  employeeCheckEmailExists: `${API_V1}/employees/exists/email`,
  employeeStatusUpdate: `${API_V1}/employees/status`,
  employeesTopEmployeeId: (prefix) => `${API_V1}/employees/getTopEmployeeId/${encodeURIComponent(prefix)}`,
  membersList: `${API_V1}/members/list`,
  memberById: (id) => `${API_V1}/members/get/${encodeURIComponent(id)}`,
  membersCreate: `${API_V1}/members/create`,
  membersUpdate: () => `${API_V1}/members/update`,
  membersPreCreate: `${API_V1}/members/pre-create`,
  membersValidateAadhaar: (phoneNumber, aadhaarNumber, memberId) =>
    `${API_V1}/members/validate-aadhaar/${encodeURIComponent(phoneNumber)}/${encodeURIComponent(aadhaarNumber)}/${encodeURIComponent(memberId)}`,
  employeesOrgList: (level, key) =>
    `${API_V1}/employees/org_list/${encodeURIComponent(level)}/${encodeURIComponent(key)}`,
  pincodeLookup: (pincode) => `${API_V1}/pincode/lookUp/${encodeURIComponent(pincode)}`,

  departmentsList: `${API_V1}/departments/list`,
  branchesList: `${API_V1}/company-branch-configs/list`,
  zoneBranchList: `${API_V1}/company-branch-configs/zone/branch/list`,
  companyBranchConfigs: `${API_V1}/company-branch-configs/create`,
  companyBranchConfigUpdate: (id) => `${API_V1}/company-branch-configs/update/${id}`,
  companyBranchConfigById: (id) => `${API_V1}/company-branch-configs/get/${id}`,
  companyBranchConfigDelete: (id) => `${API_V1}/company-branch-configs/delete/${id}`,

  companyConfigs: `${API_V1}/company-configs/get`,
  companyConfigSave: `${API_V1}/company-configs/save`,
  companyOrgHierarchy: `${API_V1}/company-configs/org-hierarchy`,
  departmentOrgHierarchyLevel: (level) => `${API_V1}/departments/org-hierarchy/${encodeURIComponent(level)}`,

  pageFilterOptions: "/page/filter-options",

  fileUpload: `${API_V1}/files/upload`,
  fileSignedUrl: `${API_V1}/files/signed-url`,
  fileDownload: `${API_V1}/files/download`,

  extractAadhaarMetadata: `${API_V1}/ai/extract-metadata/aadhaar`,

  appPermissionsAllRoles: `${API_V1}/app-permissions/allRoles`,
  appPermissionsByRole: (role) => `${API_V1}/app-permissions/${encodeURIComponent(role)}`,
};

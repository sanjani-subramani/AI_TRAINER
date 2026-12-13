import { apiClient } from "../api/client";
import { endpoints } from "../api/endpoints";
import { buildSearchDTO, createSearchCriterion } from "../api/search";

const FILTER_KEYS = ["zone", "subzone", "branch", "route", "executionAtBranch", "designationLevel", "department", "status"];

const EMPLOYMENT_TYPE_PREFIX = {
  "Full Time": "EM",
  "Part Time": "EP",
  Agent: "AD",
};

// Real employeeId values are prefixed "KC" + EMPLOYMENT_TYPE_PREFIX (e.g. "KCEM0026"),
// confirmed against live data. Kept separate from EMPLOYMENT_TYPE_PREFIX above, which is
// only used for CONTAINS-based search filtering elsewhere and works either way.
export const EMPLOYEE_ID_PREFIX = {
  "Full Time": "KCEM",
  "Part Time": "KCEP",
  Agent: "KCAD",
};

const formatJoiningDate = (value) => {
  if (!value) {
    return "";
  }

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const [year, month, day] = value.slice(0, 10).split("-");
    return `${day}/${month}/${year}`;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
};

const displayTarget = (value) => {
  if (value === undefined || value === null || value === "") {
    return "";
  }

  return String(value);
};

const mapEmployeeRow = (employee) => ({
  id: employee.id,
  name: employee.employeeName ?? "",
  department: employee.department ?? "",
  nation: employee.nation ?? "",
  state: employee.state ?? "",
  zone: employee.zone ?? "",
  subzone: employee.subzone ?? "",
  branch: employee.branch ?? "",
  route: employee.route ?? "",
  serialNumber: employee.serialNumber ?? "",
  employeeName: employee.employeeName ?? "",
  employeeId: employee.employeeId ?? "",
  phoneNumber: employee.phoneNumber ?? "",
  joiningDate: formatJoiningDate(employee.joiningDate),
  designation: employee.designation ?? "",
  rolesPermissions: employee.rolesAndPermission ?? "",
  level: employee.designationLevel ?? "",
  personalMinTarget: displayTarget(employee.exeMinimumTarget),
  supervisionMinTarget: displayTarget(employee.supervisonMinTarget),
  executionAtBranch: employee.executionAtBranch ?? "",
  executionAtRoute: employee.executionAtRoute ?? "",
  status: employee.status ?? "",
  memberId: employee.memberId ?? "",
  rawEmailId: employee.emailId ?? "",
  emailId: employee.emailId ? (employee.emailId.includes("@") ? employee.emailId : `${employee.emailId}@mykcpl.com`) : "",
});

const mapEmployeeExecution = (execution) => ({
  department: execution?.department ?? "",
  subDepartment: execution?.subDepartment ?? "",
  branchName: execution?.branchName ?? "",
  hierarchyRouteCode: execution?.hierarchyRouteCode ?? "",
  exeMinimumTarget: displayTarget(execution?.exeMinimumTarget),
});

const mapEmployeeSupervision = (supervision) => ({
  department: supervision?.department ?? "",
  subDepartment: supervision?.subDepartment ?? "",
  hierarchyLevel: supervision?.hierarchyLevel ?? "",
  hierarchyValue: supervision?.hierarchyValue ?? "",
  minimumTarget: displayTarget(supervision?.minimumTarget),
});

// Maps the real EmployeeDTO returned by GET /api/v1/employees/{id} (nested
// executions/supervisions arrays, workingBranchName + hierarchyRoute) — distinct
// from mapEmployeeRow, which maps the flatter /employees/list search projection.
export const mapEmployeeDetail = (employee) => ({
  id: employee.id,
  employeeId: employee.employeeId ?? "",
  rawEmailId: employee.emailId ?? "",
  emailId: employee.emailId ? (employee.emailId.includes("@") ? employee.emailId : `${employee.emailId}@mykcpl.com`) : "",
  memberId: employee.memberId ?? "",
  department: employee.department ?? "",
  subDepartment: employee.subDepartment ?? "",
  designation: employee.designation ?? "",
  level: employee.designationLevel ?? employee.level ?? "",
  joiningDate: formatJoiningDate(employee.joiningDate),
  rawJoiningDate: employee.joiningDate ?? "",
  status: employee.employeeStatus ?? employee.status ?? "",
  rolesPermissions: employee.rolesAndPermission ?? employee.rolesPermissions ?? "",
  bankName: employee.bankName ?? "",
  bankAccNo: employee.bankAccNo ?? "",
  ifsc: employee.ifsc ?? "",
  providentFundNo: employee.providentFundNo ?? "",
  grade: employee.grade ?? "",
  esicIp: employee.esicIp ?? "",
  branch: employee.workingBranchName ?? employee.branch ?? "",
  route: employee.hierarchyRoute ?? employee.route ?? "",
  executions: (employee.executions ?? []).map(mapEmployeeExecution),
  supervisions: (employee.supervisions ?? []).map(mapEmployeeSupervision),
});

const buildEmployeeCriteria = ({
  search,
  searchField,
  filters = {},
  employmentType,
  startDate,
  endDate,
} = {}) => {
  const criteria = [];
  const trimmedSearch = search?.trim();

  if (trimmedSearch) {
    criteria.push(
      createSearchCriterion(searchField || "commonSearch", "CONTAINS", trimmedSearch),
    );
  }

  const employeeIdPrefix = EMPLOYMENT_TYPE_PREFIX[employmentType];
  if (employeeIdPrefix) {
    criteria.push(createSearchCriterion("employeeId", "CONTAINS", employeeIdPrefix));
  }

  if (startDate) {
    criteria.push(createSearchCriterion("joiningDate", "DATE_GREATER_THAN_EQUAL", startDate));
  }

  if (endDate) {
    criteria.push(createSearchCriterion("joiningDate", "DATE_LESS_THAN_EQUAL", endDate));
  }

  FILTER_KEYS.forEach((key) => {
    if (key === "status") return; // Handled separately below
    const value = filters[key]?.trim?.() ?? filters[key];
    if (value) {
      criteria.push(createSearchCriterion(key, "EQUAL", value));
    }
  });

  const statusValue = filters["status"]?.trim?.() ?? filters["status"];
  if (statusValue) {
    criteria.push(createSearchCriterion("status", "EQUAL", statusValue));
  }

  return criteria;
};

export const employeeService = {
  async getFilterOptions(filterType) {
    const params = new URLSearchParams({ filterType });
    const response = await apiClient(`${endpoints.pageFilterOptions}?${params.toString()}`);
    return response.data ?? [];
  },

  async getEmployees({
    page = 0,
    size = 10,
    search = "",
    searchField,
    filters = {},
    employmentType,
    startDate,
    endDate,
  } = {}) {
    const response = await apiClient(endpoints.employeesList, {
      method: "POST",
      body: JSON.stringify(
        buildSearchDTO({
          page,
          size,
          criteria: buildEmployeeCriteria({
            search,
            searchField,
            filters,
            employmentType,
            startDate,
            endDate,
          }),
        }),
      ),
    });

    const pageData = response.data ?? {};
    return {
      rows: (pageData.data ?? []).map(mapEmployeeRow),
      total: pageData.totalNoOfData ?? 0,
    };
  },

  async getEmployeesByMemberId(memberId) {
    const trimmedMemberId = String(memberId ?? "").trim();
    if (!trimmedMemberId || trimmedMemberId === "new") {
      return [];
    }

    const response = await apiClient(endpoints.employeesList, {
      method: "POST",
      body: JSON.stringify(
        buildSearchDTO({
          page: 0,
          size: 100,
          criteria: [
            createSearchCriterion("memberId", "EQUAL", trimmedMemberId),
            createSearchCriterion("status", "EQUAL", "ACTIVE"),
          ],
        }),
      ),
    });

    const pageData = response.data ?? {};
    return (pageData.data ?? []).map(mapEmployeeRow);
  },

  async getEmployeeById(id) {
    if (id == null || id === "") {
      return null;
    }

    const response = await apiClient(endpoints.employeeById(id));
    const dto = response?.data ?? null;
    return dto ? mapEmployeeDetail(dto) : null;
  },

  async createEmployee(payload) {
    const response = await apiClient(endpoints.employeesCreate, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return response?.data ?? null;
  },
  
  async updateEmployee(payload) {
    const response = await apiClient(endpoints.employeesUpdate, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return response?.data ?? null;
  },
  
  async checkEmailExists(emailId, employeeId = null) {
    if (!emailId) return false;
    const params = new URLSearchParams();
    params.append("emailId", emailId);
    if (employeeId) {
      params.append("employeeId", employeeId);
    }
    const response = await apiClient(`${endpoints.employeeCheckEmailExists}?${params.toString()}`);
    return response?.data ?? response ?? false;
  },

  async updateEmployeeStatus(payload) {
    const response = await apiClient(endpoints.employeeStatusUpdate, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return response?.data ?? null;
  },

  async getTopEmployeeId(prefix) {
    if (!prefix) {
      return "";
    }

    const response = await apiClient(endpoints.employeesTopEmployeeId(prefix), {
      showLoader: false,
    });
    const payload = response?.data ?? response ?? {};

    // No matching employeeId/topEmployeeId key means no employee exists yet for this
    // prefix (backend returns a { message } body in that case) — treat as "none".
    return payload.employeeId ?? payload.topEmployeeId ?? "";
  },

  async getOrgList(level = "ALL", key = "ALL") {
    const response = await apiClient(endpoints.employeesOrgList(level, key));
    return (response.data ?? []).map((row, index) => {
      const details =
        row?.details && typeof row.details === "object"
          ? row.details
          : row && typeof row === "object"
            ? row
            : {};
      return {
        ...details,
        id: details.id ?? String(index),
        id1: index + 1,
      };
    });
  },
};

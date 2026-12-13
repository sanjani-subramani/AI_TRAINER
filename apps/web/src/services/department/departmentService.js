import { apiClient } from "../api/client";
import { endpoints } from "../api/endpoints";

const mapDepartment = (department) => ({
  id: department.id,
  department: department.department ?? "",
  subDepartment: department.subDepartment ?? "",
  designation: department.designation ?? "",
  designationLevel: department.designationLevel ?? "",
});

export const departmentService = {
  async getDepartments() {
    const response = await apiClient(endpoints.departmentsList);
    return (response.data ?? []).map(mapDepartment);
  },

  async getOrgHierarchyLevelValues(level) {
    if (!level) return [];
    const response = await apiClient(endpoints.departmentOrgHierarchyLevel(level));
    return response.data ?? [];
  },
};

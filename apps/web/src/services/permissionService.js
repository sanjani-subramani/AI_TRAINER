import { apiClient } from "./api/client";
import { endpoints } from "./api/endpoints";

// Clean up any legacy localStorage entries from previous sessions
try {
  localStorage.removeItem("crm_roles");
  localStorage.removeItem("crm_permissions_map");
} catch (_) {}

/**
 * Format permission name as lower-cased page-action without spaces, matching backend.
 */
export const generatePermName = (page, action) => {
  const cleanPage = String(page || "").toLowerCase().replace(/\s+/g, "");
  const cleanAction = String(action || "").toLowerCase().replace(/\s+/g, "");
  return `${cleanPage}-${cleanAction}`;
};

export const permissionService = {
  /**
   * Returns list of all available role names.
   * Calls GET /api/v1/app-permissions/allRoles
   * If API fails, returns empty list [] (never shows stale/fake roles).
   */
  async getAllRoles() {
    try {
      const res = await apiClient(endpoints.appPermissionsAllRoles, { showLoader: false });
      const rolesList = Array.isArray(res) ? res : (res?.data ?? []);
      return Array.isArray(rolesList) ? rolesList : [];
    } catch (error) {
      console.error("Failed to fetch roles from API:", error);
      return [];
    }
  },

  /**
   * Returns permissions assigned to a specific role.
   * Calls GET /api/v1/app-permissions/{roleName}
   * If API fails, returns empty list [].
   */
  async getRolePermissions(roleName) {
    try {
      const res = await apiClient(endpoints.appPermissionsByRole(roleName), { showLoader: false });
      const permList = Array.isArray(res) ? res : (res?.data ?? []);
      if (Array.isArray(permList)) {
        return permList.map((p) => ({
          category: p.category,
          page: p.page,
          action: p.action,
          permName: p.permName || generatePermName(p.page, p.action),
        }));
      }
      return [];
    } catch (error) {
      console.error(`Failed to fetch permissions for ${roleName} from API:`, error);
      return [];
    }
  },

  /**
   * Saves / bulk upserts permissions for a specific role.
   * Calls POST /api/v1/app-permissions/{roleName}
   */
  async saveRolePermissions(roleName, permissions) {
    // Deduplicate by category + page + action
    const seen = new Set();
    const uniquePermissions = (permissions || []).filter((p) => {
      const key = `${String(p.category || "").toLowerCase()}|${String(p.page || "").toLowerCase()}|${String(p.action || "").toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const payload = uniquePermissions.map((p) => ({
      roleName,
      permName: p.permName || generatePermName(p.page, p.action),
      category: p.category,
      page: p.page,
      action: p.action,
    }));

    await apiClient(endpoints.appPermissionsByRole(roleName), {
      method: "POST",
      body: payload,
    });

    return { success: true, count: payload.length };
  },

  /**
   * Validates and prepares a new role name.
   * Matching rest_services, the role is persisted to the backend when its
   * initial permissions are saved via POST /api/v1/app-permissions/{roleName}.
   */
  async createRole(roleName) {
    const trimmed = String(roleName || "").trim();
    if (!trimmed) {
      throw new Error("Role name cannot be empty");
    }

    const roles = await this.getAllRoles();
    if (roles.some((r) => r.toLowerCase() === trimmed.toLowerCase())) {
      throw new Error(`Role "${trimmed}" already exists`);
    }

    return { success: true, roleName: trimmed };
  },

  /**
   * Deletes a role and clears its assigned permissions.
   * Matches rest_services by calling POST /api/v1/app-permissions/{roleName} with an empty body [].
   */
  async deleteRole(roleName) {
    await apiClient(endpoints.appPermissionsByRole(roleName), {
      method: "POST",
      body: [],
    });

    return { success: true };
  },
};

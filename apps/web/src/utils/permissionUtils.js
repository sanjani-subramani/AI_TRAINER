import { userStore } from "../stores/userStore";

const SUPER_USER_ROLE = "ADMIN";

/**
 * Checks if the current logged-in user has a specific permission.
 *
 * Evaluation rules:
 * 1. Super user bypass: the backend returns the role exactly "ADMIN" only for the configured
 *    super user (no employee record). Employees keep their configured role name, so an employee
 *    with the "Admin" role follows the permissions configured for it like any other role.
 * 2. Wildcard "*" permission: Always returns true.
 * 3. Exact or normalized matching: Case-insensitive, whitespace-trimmed comparison
 *    against user permissions (e.g. "employee-add", "branch-edit").
 *
 * @param {string} permName - The permission name to check (e.g. "employee-add").
 * @returns {boolean} True if the user has access.
 */
export const hasPermission = (permName) => {
  if (!permName) return true;

  const state = userStore.getState();

  // Case-sensitive on purpose: "ADMIN" is the super user, "Admin" is a configurable role.
  if (state?.profile?.role === SUPER_USER_ROLE) {
    return true;
  }

  const permissions = state?.permissions || [];
  if (permissions.includes("*")) {
    return true;
  }

  const cleanPerm = String(permName).toLowerCase().replace(/[\s\-_&/]+/g, "");

  return permissions.some((p) => {
    const normalized = String(p).toLowerCase().replace(/[\s\-_&/]+/g, "");
    return normalized === cleanPerm;
  });
};

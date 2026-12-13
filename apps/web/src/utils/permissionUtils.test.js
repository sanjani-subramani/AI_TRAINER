import { hasPermission } from "./permissionUtils";
import { userStore } from "../stores/userStore";

describe("hasPermission", () => {
  beforeEach(() => {
    userStore.clear();
  });

  afterEach(() => {
    userStore.clear();
  });

  it("returns true when permName is empty or null", () => {
    expect(hasPermission("")).toBe(true);
    expect(hasPermission(null)).toBe(true);
    expect(hasPermission(undefined)).toBe(true);
  });

  it("returns true for the super user (role exactly ADMIN) regardless of permissions list", () => {
    userStore.setProfile({ role: "ADMIN", userName: "superuser" });
    userStore.setPermissions([]);
    expect(hasPermission("employee-delete")).toBe(true);
  });

  it("applies configured permissions to the Admin role like any other role", () => {
    userStore.setProfile({ role: "Admin", userName: "charan" });
    userStore.setPermissions(["employee-view"]);

    expect(hasPermission("employee-view")).toBe(true);
    expect(hasPermission("employee-delete")).toBe(false);
  });

  it("does not bypass checks based on username", () => {
    userStore.setProfile({ role: "STAFF", userName: "admin" });
    userStore.setPermissions([]);
    expect(hasPermission("employee-add")).toBe(false);
  });

  it("returns true when wildcard '*' is in permissions list", () => {
    userStore.setProfile({ role: "USER", userName: "regular" });
    userStore.setPermissions(["*"]);
    expect(hasPermission("employee-edit")).toBe(true);
  });

  it("returns true when permission matches normalized string", () => {
    userStore.setProfile({ role: "HR_USER", userName: "hr_clerk" });
    userStore.setPermissions(["employee-add", "employee-view"]);

    expect(hasPermission("employee-add")).toBe(true);
    expect(hasPermission("Employee_Add")).toBe(true);
    expect(hasPermission("EMPLOYEE-ADD")).toBe(true);
    expect(hasPermission("employee add")).toBe(true);
    expect(hasPermission("employee-view")).toBe(true);
  });

  it("returns false when user does not have the specified permission", () => {
    userStore.setProfile({ role: "AGENT", userName: "agent01" });
    userStore.setPermissions(["dashboard-view", "execution-call"]);

    expect(hasPermission("employee-add")).toBe(false);
    expect(hasPermission("branch-add")).toBe(false);
    expect(hasPermission("employee-delete")).toBe(false);
  });

  it("handles ampersands and slashes in permission names (e.g. roles&permission)", () => {
    userStore.setProfile({ role: "AGENT", userName: "agent01" });
    userStore.setPermissions(["roles&permission-view", "rolespermission-edit"]);

    expect(hasPermission("rolespermission-view")).toBe(true);
    expect(hasPermission("roles&permission-view")).toBe(true);
    expect(hasPermission("Roles & Permission - View")).toBe(true);
    expect(hasPermission("roles&permission-edit")).toBe(true);
    expect(hasPermission("rolespermission-delete")).toBe(false);
  });
});

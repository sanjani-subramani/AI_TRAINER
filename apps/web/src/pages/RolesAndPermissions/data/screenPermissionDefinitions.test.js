import { buildRolePermissionPayload } from "./screenPermissionDefinitions";

const perm = (category, page, action) => ({ category, page, action });
const keys = (list) => list.map((p) => `${p.category}|${p.page}|${p.action}`);

describe("buildRolePermissionPayload", () => {
  it("keeps perms offered by the matrix", () => {
    const result = buildRolePermissionPayload([
      perm("HR", "Employee", "view"),
      perm("Admin", "Roles & Permission", "edit"),
    ]);

    expect(keys(result)).toEqual(["HR|Employee|view", "Admin|Roles & Permission|edit", "Operation|Dashboard|view"]);
  });

  it("drops removed screens, special actions and disabled columns", () => {
    const result = buildRolePermissionPayload([
      perm("Operation", "Dashboard", "Export"),
      perm("Operation", "Member view", "view"),
      perm("HR", "Employee", "Download"),
      perm("Operation", "Campaign", "delete"),
      perm("Admin", "Branch", "view"),
    ]);

    expect(keys(result)).toEqual(["Admin|Branch|view", "Operation|Dashboard|view"]);
  });

  it("adds the backend perms implied by campaign add/edit", () => {
    const result = buildRolePermissionPayload([
      perm("Operation", "Campaign", "view"),
      perm("Operation", "Campaign", "add"),
    ]);

    expect(keys(result)).toEqual([
      "Operation|Campaign|view",
      "Operation|Campaign|add",
      "Operation|Campaign|Upload Leads",
      "Operation|Dashboard|view",
    ]);
  });

  it("removes previously implied perms once the source perm is unticked", () => {
    const result = buildRolePermissionPayload([
      perm("Operation", "Dashboard", "view"),
      perm("Operation", "Campaign", "Upload Leads"),
      perm("HR", "Employee", "view"),
    ]);

    expect(keys(result)).toEqual(["HR|Employee|view", "Operation|Dashboard|view"]);
  });

  it("always grants the Dashboard, so a role with nothing ticked can still open it and is not deleted", () => {
    expect(keys(buildRolePermissionPayload([]))).toEqual(["Operation|Dashboard|view"]);
  });
});

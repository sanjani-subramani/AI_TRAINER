import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { PermissionGuard } from "./PermissionGuard";
import { userStore } from "../../../stores/userStore";

describe("PermissionGuard", () => {
  beforeEach(() => {
    userStore.clear();
  });

  afterEach(() => {
    userStore.clear();
  });

  it("renders children normally when user has permission", () => {
    userStore.setProfile({ role: "STAFF", userName: "user1" });
    userStore.setPermissions(["employee-add"]);

    const handleClick = jest.fn();
    render(
      <PermissionGuard perm="employee-add">
        <button onClick={handleClick}>Add Employee</button>
      </PermissionGuard>
    );

    const button = screen.getByRole("button", { name: /Add Employee/i });
    expect(button).toBeInTheDocument();
    expect(button).not.toBeDisabled();

    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("disables child element and shows tooltip wrapper when user lacks permission", () => {
    userStore.setProfile({ role: "STAFF", userName: "user1" });
    userStore.setPermissions([]);

    const handleClick = jest.fn();
    render(
      <PermissionGuard perm="employee-add" tooltip="No add permission">
        <button onClick={handleClick}>Add Employee</button>
      </PermissionGuard>
    );

    const button = screen.getByRole("button", { name: /Add Employee/i });
    expect(button).toBeInTheDocument();
    expect(button).toBeDisabled();

    fireEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it("renders null when unauthorized and mode is 'hide'", () => {
    userStore.setProfile({ role: "STAFF", userName: "user1" });
    userStore.setPermissions([]);

    render(
      <PermissionGuard perm="employee-delete" mode="hide">
        <button>Delete Employee</button>
      </PermissionGuard>
    );

    expect(screen.queryByRole("button", { name: /Delete Employee/i })).not.toBeInTheDocument();
  });

  it("renders enabled when user has the wildcard permission", () => {
    userStore.setProfile({ role: "ADMIN", userName: "superuser" });
    userStore.setPermissions(["*"]);

    render(
      <PermissionGuard perm="any-restricted-action">
        <button>Super Action</button>
      </PermissionGuard>
    );

    const button = screen.getByRole("button", { name: /Super Action/i });
    expect(button).toBeInTheDocument();
    expect(button).not.toBeDisabled();
  });

  it("renders disabled for the Admin role when the permission is not configured", () => {
    userStore.setProfile({ role: "Admin", userName: "charan" });
    userStore.setPermissions(["employee-view"]);

    render(
      <PermissionGuard perm="employee-delete">
        <button>Delete Employee</button>
      </PermissionGuard>
    );

    expect(screen.getByRole("button", { name: /Delete Employee/i })).toBeDisabled();
  });
});

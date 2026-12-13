import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PermissionRoute } from "./PermissionRoute";
import { userStore } from "../stores/userStore";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

describe("PermissionRoute & AccessDenied", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    userStore.clear();
  });

  afterEach(() => {
    userStore.clear();
  });

  it("renders children when user has the required permission", () => {
    userStore.setProfile({ role: "SUPERVISOR", userName: "sup01" });
    userStore.setPermissions(["rolespermission-view"]);

    render(
      <PermissionRoute permission="rolespermission-view">
        <div>Protected Content</div>
      </PermissionRoute>
    );

    expect(screen.getByText("Protected Content")).toBeInTheDocument();
  });

  it("renders children when user has the wildcard permission", () => {
    userStore.setProfile({ role: "ADMIN", userName: "superuser" });
    userStore.setPermissions(["*"]);

    render(
      <PermissionRoute permission="rolespermission-view">
        <div>Protected Content</div>
      </PermissionRoute>
    );

    expect(screen.getByText("Protected Content")).toBeInTheDocument();
  });

  it("renders AccessDenied when user lacks the required permission", async () => {
    const user = userEvent.setup();
    userStore.setProfile({ role: "AGENT", userName: "agent01" });
    userStore.setPermissions(["dashboard-view"]);

    render(
      <PermissionRoute permission="rolespermission-view">
        <div>Protected Content</div>
      </PermissionRoute>
    );

    expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
    expect(screen.getByText("Access Denied")).toBeInTheDocument();
    expect(
      screen.getByText(/you do not have permission to access this screen/i)
    ).toBeInTheDocument();

    const backBtn = screen.getByRole("button", { name: /back to dashboard/i });
    expect(backBtn).toBeInTheDocument();
    await user.click(backBtn);
    expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
  });
});

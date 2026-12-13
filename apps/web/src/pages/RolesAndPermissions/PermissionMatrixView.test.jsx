import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PermissionMatrixView } from "./PermissionMatrixView";
import { permissionService } from "../../services/permissionService";
import { userStore } from "../../stores/userStore";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useParams: () => ({ role: "CRM_DIALER" }),
  useNavigate: () => mockNavigate,
}));

jest.mock("../../services/permissionService", () => ({
  permissionService: {
    getRolePermissions: jest.fn(),
    saveRolePermissions: jest.fn(),
  },
  generatePermName: (page, action) =>
    `${String(page).toLowerCase().replace(/\s+/g, "")}-${String(action).toLowerCase().replace(/\s+/g, "")}`,
}));

describe("PermissionMatrixView", () => {
  const mockPermissions = [
    { category: "Operation", page: "Execution", action: "view", permName: "execution-view" },
    { category: "Operation", page: "Execution", action: "Call", permName: "execution-call" },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    userStore.clear();
    userStore.setProfile({ role: "ADMIN", userName: "admin" });
    userStore.setPermissions(["*"]);
    permissionService.getRolePermissions.mockResolvedValue(mockPermissions);
    permissionService.saveRolePermissions.mockResolvedValue({ success: true });
  });

  afterEach(() => {
    userStore.clear();
  });

  it("renders role title and category tabs", async () => {
    render(<PermissionMatrixView />);

    await waitFor(() => {
      expect(screen.getByText(/Role: CRM_DIALER/i)).toBeInTheDocument();
    });

    expect(screen.getByTestId("tab-Operation")).toBeInTheDocument();
    expect(screen.getByTestId("tab-Admin")).toBeInTheDocument();
    expect(screen.getByTestId("tab-HR")).toBeInTheDocument();
    expect(screen.getByTestId("btn-edit-permissions")).toBeInTheDocument();
    expect(screen.getByTestId("btn-save-permissions")).toBeDisabled();
  });

  it("switches active tab when clicking category tab", async () => {
    const user = userEvent.setup();
    render(<PermissionMatrixView />);

    await waitFor(() => {
      expect(screen.getByText(/Role: CRM_DIALER/i)).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("tab-Admin"));
    expect(screen.getByText(/Admin Permissions/i)).toBeInTheDocument();
  });

  it("enables checkboxes and allows saving when clicking Edit", async () => {
    const user = userEvent.setup();
    render(<PermissionMatrixView />);

    await waitFor(() => {
      expect(screen.getByTestId("btn-edit-permissions")).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("btn-edit-permissions"));
    expect(screen.getByTestId("btn-save-permissions")).not.toBeDisabled();

    await user.click(screen.getByTestId("btn-save-permissions"));
    await waitFor(() => {
      expect(permissionService.saveRolePermissions).toHaveBeenCalledWith(
        "CRM_DIALER",
        expect.any(Array)
      );
    });
    expect(await screen.findByText("Saved Successfully")).toBeInTheDocument();
    expect(screen.getByText("Your changes have been saved successfully")).toBeInTheDocument();
  });

  it("displays Company Profile, Department, Hierarchy, Branch, and Roles & Permission when Admin tab is selected", async () => {
    const user = userEvent.setup();
    render(<PermissionMatrixView />);

    await waitFor(() => {
      expect(screen.getByText(/Role: CRM_DIALER/i)).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("tab-Admin"));
    expect(screen.getByText(/Admin Permissions/i)).toBeInTheDocument();

    // Groups are collapsed by default
    expect(screen.queryByText("Company Profile")).not.toBeInTheDocument();
    await user.click(screen.getByText("Admin Setup"));

    expect(screen.getByText("Company Profile")).toBeInTheDocument();
    expect(screen.getByText("Department")).toBeInTheDocument();
    expect(screen.getByText("Hierarchy")).toBeInTheDocument();
    expect(screen.getByText("Branch")).toBeInTheDocument();
    expect(screen.getByText("Roles & Permission")).toBeInTheDocument();

    expect(screen.queryByText("User management")).not.toBeInTheDocument();
  });

  it("displays Employee and does not display Attendance when HR tab is selected", async () => {
    const user = userEvent.setup();
    render(<PermissionMatrixView />);

    await waitFor(() => {
      expect(screen.getByText(/Role: CRM_DIALER/i)).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("tab-HR"));
    expect(screen.getByText(/HR Permissions/i)).toBeInTheDocument();

    expect(screen.getByText("Employee Management")).toBeInTheDocument();
    expect(screen.queryByText("Employee")).not.toBeInTheDocument();
    expect(screen.queryByText(/1 screen/i)).not.toBeInTheDocument();

    await user.click(screen.getByText("Employee Management"));
    expect(screen.getByText("Employee")).toBeInTheDocument();
    expect(screen.queryByText("Attendance")).not.toBeInTheDocument();
  });

  it("disables Edit button when user lacks rolespermission-edit permission", async () => {
    userStore.setProfile({ role: "SUPERVISOR", userName: "supervisor1" });
    userStore.setPermissions(["rolespermission-view"]);

    render(<PermissionMatrixView />);

    await waitFor(() => {
      expect(screen.getByText(/Role: CRM_DIALER/i)).toBeInTheDocument();
    });

    const editBtn = screen.getByTestId("btn-edit-permissions");
    expect(editBtn).toBeDisabled();
  });

  it("enables Edit button when user has rolespermission-edit permission", async () => {
    userStore.setProfile({ role: "SUPERVISOR", userName: "supervisor1" });
    userStore.setPermissions(["rolespermission-view", "rolespermission-edit"]);

    render(<PermissionMatrixView />);

    await waitFor(() => {
      expect(screen.getByText(/Role: CRM_DIALER/i)).toBeInTheDocument();
    });

    const editBtn = screen.getByTestId("btn-edit-permissions");
    expect(editBtn).not.toBeDisabled();
  });
});


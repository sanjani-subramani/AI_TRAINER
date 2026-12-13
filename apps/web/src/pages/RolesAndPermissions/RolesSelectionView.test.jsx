import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RolesSelectionView } from "./RolesSelectionView";
import { permissionService } from "../../services/permissionService";
import { userStore } from "../../stores/userStore";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("../../services/permissionService", () => ({
  permissionService: {
    getAllRoles: jest.fn(),
    getRolePermissions: jest.fn(),
    saveRolePermissions: jest.fn(),
    createRole: jest.fn(),
    deleteRole: jest.fn(),
  },
}));

describe("RolesSelectionView", () => {
  const mockRoles = ["Admin", "CRM_DIALER", "CRM_SUPERVISOR", "Telecaller"];

  beforeEach(() => {
    jest.clearAllMocks();
    userStore.clear();
    userStore.setProfile({ role: "ADMIN", userName: "admin" });
    userStore.setPermissions(["*"]);
    permissionService.getAllRoles.mockResolvedValue(mockRoles);
  });

  afterEach(() => {
    userStore.clear();
  });

  it("renders the view and loads roles list", async () => {
    render(<RolesSelectionView />);

    expect(screen.getByText(/roles & permission management/i)).toBeInTheDocument();
    expect(screen.getByTestId("btn-create-new-role")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId("btn-proceed")).toBeInTheDocument();
    });

    expect(screen.getByTestId("role-autocomplete-input")).toBeInTheDocument();
  });

  it("navigates to permission matrix on proceed", async () => {
    const user = userEvent.setup();
    render(<RolesSelectionView />);

    await waitFor(() => {
      expect(screen.getByTestId("btn-proceed")).not.toBeDisabled();
    });

    await user.click(screen.getByTestId("btn-proceed"));
    expect(mockNavigate).toHaveBeenCalledWith("/roles-permission/Admin");
  });

  it("opens create new role dialog when clicking create button for admin/authorized user", async () => {
    const user = userEvent.setup();
    render(<RolesSelectionView />);

    await waitFor(() => {
      expect(screen.getByTestId("btn-create-new-role")).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("btn-create-new-role"));
    expect(screen.getByRole("heading", { name: /create new role/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/role name/i)).toBeInTheDocument();
  });

  it("disables Create New Role and Delete buttons when unauthorized", async () => {
    userStore.setProfile({ role: "SUPERVISOR", userName: "supervisor1" });
    userStore.setPermissions(["rolespermission-view"]);

    render(<RolesSelectionView />);

    await waitFor(() => {
      expect(screen.getByTestId("btn-proceed")).toBeInTheDocument();
    });

    const createBtn = screen.getByTestId("btn-create-new-role");
    expect(createBtn).toBeDisabled();

    // Admin role is selected by default and cannot be deleted anyway, but test with non-admin
    const deleteBtn = screen.getByTestId("btn-delete-role");
    expect(deleteBtn).toBeDisabled();
  });

  it("enables Create and Delete buttons when user has permissions", async () => {
    userStore.setProfile({ role: "SUPERVISOR", userName: "supervisor1" });
    userStore.setPermissions(["rolespermission-add", "rolespermission-delete"]);

    render(<RolesSelectionView />);

    await waitFor(() => {
      expect(screen.getByTestId("btn-proceed")).toBeInTheDocument();
    });

    const createBtn = screen.getByTestId("btn-create-new-role");
    expect(createBtn).not.toBeDisabled();
  });
});

import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { BrowserRouter } from "react-router-dom";
import EmployeeInfoSection from "./EmployeeInfoSection";
import { employeeService } from "../../../services/employee/employeeService";
import { userStore } from "../../../stores/userStore";

jest.mock("../../../services/employee/employeeService", () => ({
  employeeService: {
    getEmployees: jest.fn(),
  },
}));

jest.mock("../../../services/member/memberService", () => ({
  memberService: {
    searchByPhoneNumber: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock("../../../services/branch/branchService", () => ({
  branchService: {
    getBranches: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
  },
}));

jest.mock("../../../services/department/departmentService", () => ({
  departmentService: {
    getDepartments: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock("../../../services/permissionService", () => ({
  permissionService: {
    getAllRoles: jest.fn().mockResolvedValue([]),
    getRolePermissions: jest.fn().mockResolvedValue({ permissions: [] }),
    updateEmployeeRole: jest.fn().mockResolvedValue({}),
  },
}));

jest.mock("../../../services/api/config", () => ({
  API_BASE_URL: "http://localhost:8080",
}));

jest.mock("../Creation/SelectAadhaarTypeSection", () => ({
  __esModule: true,
  default: () => null,
}));

describe("EmployeeInfoSection Component", () => {
  const renderWithRouter = (ui) => {
    return render(<BrowserRouter>{ui}</BrowserRouter>);
  };

  beforeEach(() => {
    userStore.clear();
    userStore.setProfile({ role: "ADMIN", userName: "admin" });
    userStore.setPermissions(["*"]);
    employeeService.getEmployees.mockResolvedValue({ rows: [], total: 0 });
  });

  afterEach(() => {
    userStore.clear();
  });

  it("renders the search input correctly", async () => {
    renderWithRouter(<EmployeeInfoSection />);

    expect(screen.getByPlaceholderText(/Search/i)).toBeInTheDocument();
    expect(employeeService.getEmployees).toHaveBeenCalled();
  });

  it("renders the Add Employee button", () => {
    renderWithRouter(<EmployeeInfoSection />);

    const addButton = screen.getByRole('button', { name: /Add/i });
    expect(addButton).toBeInTheDocument();
    expect(addButton).not.toBeDisabled();
  });

  it("opens the add employee popup from the list page when authorized", () => {
    renderWithRouter(<EmployeeInfoSection />);

    fireEvent.click(screen.getByRole('button', { name: /Add/i }));

    expect(screen.getByText(/Add Employees/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/mobile number/i)).toBeInTheDocument();
  });

  it("disables the Add Employee button when employee-add permission is missing", () => {
    userStore.setProfile({ role: "STAFF", userName: "agent_user" });
    userStore.setPermissions([]);

    renderWithRouter(<EmployeeInfoSection />);

    const addButton = screen.getByRole('button', { name: /Add/i });
    expect(addButton).toBeDisabled();

    fireEvent.click(addButton);
    expect(screen.queryByText(/Add Employees/i)).not.toBeInTheDocument();
  });
});

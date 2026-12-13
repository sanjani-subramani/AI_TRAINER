import React from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { EmployeeInformation } from "./EmployeeInformation";
import { campaignService } from "../../services/campaign/campaignService";
import { employeeService } from "../../services/employee/employeeService";
import { useLocation, useNavigate } from "react-router-dom";
import { pageBreadcrumbBackHandler } from "../../components/shared/PageBreadcrumb/pageBreadcrumbBackHandler";
import { userStore } from "../../stores/userStore";
// Mock react-router-dom to control navigation and page state
jest.mock("react-router-dom", () => ({
  useNavigate: jest.fn(),
  useLocation: jest.fn(),
}));

// Mock the API service so we don't hit the real backend
jest.mock("../../services/employee/employeeService", () => ({
  employeeService: {
    getEmployees: jest.fn(),
    getFilterOptions: jest.fn(),
  },
}));

jest.mock("../../services/campaign/campaignService", () => ({
  campaignService: {
    assignLeads: jest.fn(),
  },
}));

// Mock the continue view modal child component
jest.mock("./AssignLeadsContinueView", () => ({
  AssignLeadsContinueView: ({ onClose, onProceed }) => (
    <div data-testid="mock-assign-continue-view">
      <button onClick={onClose}>Mock Cancel</button>
      <button onClick={onProceed}>Mock Proceed</button>
    </div>
  ),
}));

// Mock the generic confirmation modal
jest.mock("../../components/shared/ConfirmationModal", () => ({
  ConfirmationModal: ({ open, onClose, onConfirm }) => (
    open ? (
      <div data-testid="mock-exit-modal">
        <button onClick={onClose}>Exit Cancel</button>
        <button onClick={onConfirm}>Exit Confirm</button>
      </div>
    ) : null
  ),
}));

// Mock the generic UI Modal so it just renders its children if open=true
jest.mock("../../components/ui/Modal", () => ({
  Modal: ({ open, children }) => (open ? <div data-testid="mock-modal">{children}</div> : null),
}));

describe("EmployeeInformation", () => {
  let mockNavigate;

  beforeEach(() => {
    jest.clearAllMocks();
    userStore.setPermissions(["assignleads-edit"]);
    mockNavigate = jest.fn();
    useNavigate.mockReturnValue(mockNavigate);
    
    // Simulate valid data passed from the dashboard
    useLocation.mockReturnValue({
      state: {
        campaignId: "camp-123",
        campaignName: "Test Campaign",
      },
    });

    // Simulate successful API response for the table
    employeeService.getEmployees.mockResolvedValue({
      rows: [
        { id: 1, name: "Alice", department: "Sales", nation: "IN", state: "MH", zone: "West", subzone: "Mumbai", branch: "B1", route: "R1" },
        { id: 2, name: "Bob", department: "Sales", nation: "IN", state: "KA", zone: "South", subzone: "BLR", branch: "B2", route: "R2" }
      ],
      total: 2,
    });

    // Simulate filter options loading
    employeeService.getFilterOptions.mockImplementation(async (type) => {
      if (type === "ZONE") return ["West", "South"];
      if (type === "SUBZONE") return ["Mumbai", "BLR"];
      return [];
    });
  });

  it("renders employee table and filter options on mount", async () => {
    render(<EmployeeInformation />);
    
    // Wait for the API to resolve and table to populate
    expect(await screen.findByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(screen.getByText("Total count - 2")).toBeInTheDocument();
    
    // Verify getEmployees was called with default pagination and empty filters
    expect(employeeService.getEmployees).toHaveBeenCalledWith(
      expect.objectContaining({ page: 0, size: 10, search: "" })
    );
  });

  it("shows an error message if the API fails", async () => {
    employeeService.getEmployees.mockRejectedValue(new Error("API Down"));
    
    render(<EmployeeInformation />);
    
    // The alert box should show the error
    expect(await screen.findByText("API Down")).toBeInTheDocument();
    expect(screen.getByText("No employees found.")).toBeInTheDocument();
  });

  it("lets a view-only user continue to the lead list", async () => {
    userStore.setPermissions(["assignleads-view"]);
    render(<EmployeeInformation />);

    await screen.findByText("Alice");
    fireEvent.click(screen.getAllByRole("checkbox")[2]);

    expect(screen.getByRole("button", { name: /continue/i })).toBeEnabled();
  });

  it("keeps Continue disabled for a view-only user when leads are preselected (direct assign)", async () => {
    userStore.setPermissions(["assignleads-view"]);
    useLocation.mockReturnValue({
      state: { campaignId: "camp-123", campaignName: "MK", isReassign: true, status: "Active", leadIds: [99] },
    });
    render(<EmployeeInformation />);

    await screen.findByText("Alice");
    fireEvent.click(screen.getAllByRole("checkbox")[2]);

    expect(screen.getByRole("button", { name: /continue/i })).toBeDisabled();
  });

  it("allows selecting rows and enables the Continue button", async () => {
    render(<EmployeeInformation />);
    
    await screen.findByText("Alice"); // Wait for table to load
    
    // The "Continue" button should initially be disabled
    expect(screen.getByRole("button", { name: /continue/i })).toBeDisabled();

    // Find all checkboxes. There are 4 types in this UI structure:
    // 0: Total selected display (read only)
    // 1: Header Select All
    // 2: Row 1 (Alice)
    // 3: Row 2 (Bob)
    const checkboxes = screen.getAllByRole("checkbox");
    
    // Select Alice (Row 1)
    fireEvent.click(checkboxes[2]);
    
    // The "Continue" button should now be enabled
    expect(screen.getByRole("button", { name: /continue/i })).toBeEnabled();
    expect(screen.getByText("Total selected employee - 1/2")).toBeInTheDocument();
  });

  it("triggers search API when Enter is pressed in the search box", async () => {
    render(<EmployeeInformation />);
    await screen.findByText("Alice");
    jest.clearAllMocks(); 

    const searchInput = screen.getByPlaceholderText("Search");
    
    // Type into search
    fireEvent.change(searchInput, { target: { value: "Charlie" } });
    
    // Press Enter
    await act(async () => {
      fireEvent.keyDown(searchInput, { key: "Enter", code: "Enter" });
    });
    
    // Verify API was called again with the search term
    await waitFor(() => {
      expect(employeeService.getEmployees).toHaveBeenCalledWith(
        expect.objectContaining({ search: "Charlie" })
      );
    });
  });

  it("opens the exit confirmation modal when Back is clicked", async () => {
    render(<EmployeeInformation />);
    // Trigger the back handler
    act(() => {
      pageBreadcrumbBackHandler.run();
    });
    // Verify exit modal opens
    expect(screen.getByTestId("mock-exit-modal")).toBeInTheDocument();
    
    // Confirm exit
    fireEvent.click(screen.getByText("Exit Confirm"));
    
    // Verify it navigates back to dashboard
    expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
  });

  it("navigates to next page when Continue and Proceed are clicked", async () => {
    render(<EmployeeInformation />);
    await screen.findByText("Alice");
    
    // Select all employees via header checkbox
    const selectAllCheckbox = screen.getAllByRole("checkbox")[1];
    fireEvent.click(selectAllCheckbox);
    
    // Click Continue
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));
    
    // Verify the continue popup modal opens
    expect(screen.getByTestId("mock-assign-continue-view")).toBeInTheDocument();
    
    // Click Proceed inside the modal
    await act(async () => {
      fireEvent.click(screen.getByText("Mock Proceed"));
    });
    
    // Verify it navigated to the next step with correct state payload
    expect(mockNavigate).toHaveBeenCalledWith("/assign-campaign-leads", {
      state: {
        campaignId: "camp-123",
        campaignName: "Test Campaign",
        selectedEmployeeIds: [1, 2],
        selectedEmployeeCount: 2,
        totalEmployees: 2,
        isReassign: false,
        status: "UNALLOCATED",
      }
    });
  });

  it("assigns preselected leads directly and returns to Active list", async () => {
    useLocation.mockReturnValue({
      state: {
        campaignId: "camp-123",
        campaignName: "MK",
        isReassign: true,
        status: "Active",
        leadIds: [99],
        returnTo: {
          path: "/campaigns-list-active",
          state: {
            campaignId: "camp-123",
            campaignName: "MK",
            leadStatus: "Active",
          },
        },
      },
    });
    campaignService.assignLeads.mockResolvedValue([]);

    render(<EmployeeInformation />);
    await screen.findByText("Alice");

    fireEvent.click(screen.getAllByRole("checkbox")[2]);
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));

    await act(async () => {
      fireEvent.click(screen.getByText("Mock Proceed"));
    });

    await waitFor(() => {
      expect(campaignService.assignLeads).toHaveBeenCalledWith("camp-123", {
        employeeIds: [1],
        leadIds: [99],
        isReassign: true,
      });
    });

    expect(mockNavigate).toHaveBeenCalledWith("/campaigns-list-active", {
      state: {
        campaignId: "camp-123",
        campaignName: "MK",
        leadStatus: "Active",
        showSuccessToast: true,
      },
    });
    expect(mockNavigate).not.toHaveBeenCalledWith(
      "/assign-campaign-leads",
      expect.anything(),
    );
  });
});

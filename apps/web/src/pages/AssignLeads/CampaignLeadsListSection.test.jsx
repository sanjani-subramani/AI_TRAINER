import React from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { CampaignLeadsListSection } from "./CampaignLeadsListSection";
import { campaignService } from "../../services/campaign/campaignService";
import { useLocation, useNavigate } from "react-router-dom";
import { userStore } from "../../stores/userStore";

// Mock react-router-dom to control navigation and page state
jest.mock("react-router-dom", () => ({
  useNavigate: jest.fn(),
  useLocation: jest.fn(),
}));

// Mock the API service so we don't hit the real backend
jest.mock("../../services/campaign/campaignService", () => ({
  campaignService: {
    getCampaignLeads: jest.fn(),
    assignLeads: jest.fn(),
  },
}));

// Mock the continue view modal child component
jest.mock("./CampaignLeadsContinueView", () => ({
  CampaignLeadsContinueView: ({ onClose, onProceed }) => (
    <div data-testid="mock-continue-view">
      <button onClick={onClose}>Mock Cancel</button>
      <button onClick={onProceed}>Mock Proceed</button>
    </div>
  ),
}));

// Mock the generic UI Modal so it just renders its children if open=true
jest.mock("../../components/ui/Modal", () => ({
  Modal: ({ open, children }) => (open ? <div data-testid="mock-modal">{children}</div> : null),
}));

describe("CampaignLeadsListSection", () => {
  let mockNavigate;

  beforeEach(() => {
    jest.clearAllMocks();
    userStore.setPermissions(["assignleads-edit"]);
    jest.useFakeTimers();
    mockNavigate = jest.fn();
    useNavigate.mockReturnValue(mockNavigate);
    
    // Simulate valid data passed from the previous screen
    useLocation.mockReturnValue({
      state: {
        campaignId: "camp-123",
        campaignName: "Test Campaign",
        selectedEmployeeIds: [101, 102],
      },
    });

    // Simulate a successful API response for the table
    campaignService.getCampaignLeads.mockResolvedValue({
      rows: [
        { id: 1, contactNumber: "1111", customerName: "John Doe", address: "NY", emailId: "j@j.com", product: "A", leadsGeneratedBy: "Sys" },
        { id: 2, contactNumber: "2222", customerName: "Jane Doe", address: "LA", emailId: "jane@j.com", product: "B", leadsGeneratedBy: "Sys" }
      ],
      total: 2,
    });
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it("redirects back to Assign Leads if campaignId or selectedEmployeeIds are missing", () => {
    // Override the location mock to simulate missing employee IDs
    useLocation.mockReturnValue({ state: { campaignId: "camp-123", selectedEmployeeIds: [] } });
    
    render(<CampaignLeadsListSection />);
    
    // Component should immediately kick the user back
    expect(mockNavigate).toHaveBeenCalledWith("/assign-leads", expect.anything());
  });

  it("renders leads table successfully on mount", async () => {
    render(<CampaignLeadsListSection />);
    
    // Wait for the API to resolve and table to populate with our fake data
    expect(await screen.findByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
    expect(screen.getByText("Total selected employee - 2/2")).toBeInTheDocument();
  });

  it("shows an error message if the API fails to load leads", async () => {
    campaignService.getCampaignLeads.mockRejectedValue(new Error("API Down"));
    
    render(<CampaignLeadsListSection />);
    
    // The alert box should show the error
    expect(await screen.findByText("API Down")).toBeInTheDocument();
    expect(screen.getByText("No unallocated leads found.")).toBeInTheDocument();
  });

  it("keeps Continue disabled without the assignleads-edit permission", async () => {
    userStore.setPermissions([]);
    render(<CampaignLeadsListSection />);

    await screen.findByText("John Doe");
    fireEvent.click(screen.getAllByRole("checkbox")[2]);

    expect(screen.getByRole("button", { name: /continue/i })).toBeDisabled();
  });

  it("allows selecting rows and enables the Continue button", async () => {
    render(<CampaignLeadsListSection />);
    
    await screen.findByText("John Doe"); // Wait for table to load
    
    // The "Continue" button should initially be disabled
    expect(screen.getByRole("button", { name: /continue/i })).toBeDisabled();

    // Find all checkboxes on the screen. There are 4 total:
    // 0: Summary display checkbox (no onChange)
    // 1: Table Header 'Select All' checkbox
    // 2: Row 1 checkbox (John)
    // 3: Row 2 checkbox (Jane)
    const checkboxes = screen.getAllByRole("checkbox");
    
    // Select John (Row 1)
    fireEvent.click(checkboxes[2]);
    
    // The "Continue" button should now be enabled
    expect(screen.getByRole("button", { name: /continue/i })).toBeEnabled();
    expect(screen.getByText("Total selected leads - 1/2")).toBeInTheDocument();
  });

  it("triggers search API after typing in the search box using debouncing", async () => {
    render(<CampaignLeadsListSection />);
    
    await screen.findByText("John Doe");
    jest.clearAllMocks(); // Clear the initial API call from mount

    const searchInput = screen.getByPlaceholderText("Search");
    
    // Type into search
    fireEvent.change(searchInput, { target: { value: "Jane" } });
    
    // Fast-forward the 300ms debounce timer
    act(() => {
      jest.advanceTimersByTime(300);
    });
    
    // Verify API was called again with the new search term
    await waitFor(() => {
      expect(campaignService.getCampaignLeads).toHaveBeenCalledWith(
        "camp-123", 
        expect.objectContaining({ search: "Jane" })
      );
    });
  });

  it("opens the modal and successfully assigns leads to employees", async () => {
    campaignService.assignLeads.mockResolvedValue({}); // Simulate success
    
    render(<CampaignLeadsListSection />);
    await screen.findByText("John Doe");
    
    // Select all leads using the Table Header 'Select All' checkbox (index 1)
    const selectAllCheckbox = screen.getAllByRole("checkbox")[1];
    fireEvent.click(selectAllCheckbox);
    
    // Click the main Continue button
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));
    
    // Verify the modal popped up
    expect(screen.getByTestId("mock-continue-view")).toBeInTheDocument();
    
    // Click Proceed inside the modal (need to wrap in act since it triggers async state)
    await act(async () => {
      fireEvent.click(screen.getByText("Mock Proceed"));
    });
    
    // Verify the API was hit with exact IDs
    expect(campaignService.assignLeads).toHaveBeenCalledWith("camp-123", {
      employeeIds: [101, 102],
      leadIds: [1, 2], // Both rows were selected
      isReassign: false,
    });
    
    // Verify navigation to dashboard on success with toast flag
    expect(mockNavigate).toHaveBeenCalledWith("/dashboard", {
      state: { showSuccessToast: true },
    });
  });
});

//npm test -- src/pages/AssignLeads/CampaignLeadsListSection.test.jsx
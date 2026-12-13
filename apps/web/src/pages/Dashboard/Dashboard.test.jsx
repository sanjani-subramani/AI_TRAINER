import React from "react";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DashboardView } from "./Dashboard";

// Mock the heavy child components to isolate DashboardView logic
jest.mock("./sections/DashboardContentAreaSection", () => ({
  DashboardContentAreaSection: ({ onOpenCreateCampaign, onOpenCampaignDetails, onOpenUploadLeads }) => (
    <div data-testid="dashboard-content-area">
      <button onClick={onOpenCreateCampaign}>Create Campaign</button>
      <button onClick={() => onOpenCampaignDetails(123)}>View Campaign</button>
      <button onClick={() => onOpenUploadLeads(456)}>Upload Leads</button>
    </div>
  )
}));

jest.mock("../../components/shared/CampaignModal", () => ({
  CampaignModal: ({ open, mode, campaignId, onClose, onExited, onSuccess, onModeChange }) => (
    open ? (
      <div data-testid="campaign-modal">
        <span data-testid="modal-mode">{mode}</span>
        <span data-testid="modal-campaign-id">{campaignId}</span>
        <button onClick={onClose}>Close Modal</button>
        <button onClick={onExited}>Exited Modal</button>
        <button onClick={onSuccess}>Save Campaign</button>
        <button onClick={() => onModeChange("edit", 123)}>Change Mode</button>
      </div>
    ) : null
  )
}));

jest.mock("../../components/shared/ToastMessage", () => ({
  ToastMessage: ({ messageTitle, messageBody }) => (
    <div data-testid="toast-message">
      <h4>{messageTitle}</h4>
      <p>{messageBody}</p>
    </div>
  )
}));

const renderDashboard = (initialEntries = ["/dashboard"]) =>
  render(
    <MemoryRouter initialEntries={initialEntries}>
      <DashboardView />
    </MemoryRouter>,
  );

describe("DashboardView", () => {
  beforeEach(() => {
    // DashboardView uses setTimeout for the toast, so we need fake timers
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it("renders the dashboard layout correctly", () => {
    renderDashboard();
    expect(screen.getByTestId("dashboard-content-area")).toBeInTheDocument();
    // Modal should not be open initially
    expect(screen.queryByTestId("campaign-modal")).not.toBeInTheDocument();
  });

  it("opens CampaignModal in 'create' mode", () => {
    renderDashboard();
    
    fireEvent.click(screen.getByText("Create Campaign"));
    
    expect(screen.getByTestId("campaign-modal")).toBeInTheDocument();
    expect(screen.getByTestId("modal-mode")).toHaveTextContent("create");
  });

  it("opens CampaignModal in 'view' mode with correct campaignId", () => {
    renderDashboard();
    
    fireEvent.click(screen.getByText("View Campaign"));
    
    expect(screen.getByTestId("campaign-modal")).toBeInTheDocument();
    expect(screen.getByTestId("modal-mode")).toHaveTextContent("view");
    expect(screen.getByTestId("modal-campaign-id")).toHaveTextContent("123");
  });

  it("opens CampaignModal in 'uploadLeads' mode with correct campaignId", () => {
    renderDashboard();
    
    fireEvent.click(screen.getByText("Upload Leads"));
    
    expect(screen.getByTestId("campaign-modal")).toBeInTheDocument();
    expect(screen.getByTestId("modal-mode")).toHaveTextContent("uploadLeads");
    expect(screen.getByTestId("modal-campaign-id")).toHaveTextContent("456");
  });

  it("shows success toast when a campaign is saved and hides it after 5 seconds", () => {
    renderDashboard();
    
    // 1. Open the modal
    fireEvent.click(screen.getByText("Create Campaign"));
    
    // 2. Simulate saving the campaign successfully
    fireEvent.click(screen.getByText("Save Campaign"));
    
    // 3. Simulate the modal exiting (which triggers the toast)
    fireEvent.click(screen.getByText("Exited Modal"));

    // The toast should now be visible
    expect(screen.getByTestId("toast-message")).toBeInTheDocument();
    expect(screen.getByText("Saved Successfully")).toBeInTheDocument();
    expect(screen.getByText("Your changes have been saved successfully")).toBeInTheDocument();
    
    // 4. Fast-forward time by 5 seconds
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    
    // The toast should be hidden
    expect(screen.queryByTestId("toast-message")).not.toBeInTheDocument();
  });

  it("shows success toast when navigated with showSuccessToast state", () => {
    renderDashboard([
      {
        pathname: "/dashboard",
        state: { showSuccessToast: true },
      },
    ]);

    expect(screen.getByTestId("toast-message")).toBeInTheDocument();
    expect(screen.getByText("Saved Successfully")).toBeInTheDocument();
    expect(screen.getByText("Your changes have been saved successfully")).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(screen.queryByTestId("toast-message")).not.toBeInTheDocument();
  });

  it("closes the CampaignModal when handleCloseModal is triggered", () => {
    renderDashboard();
    
    // 1. Open the modal
    fireEvent.click(screen.getByText("Create Campaign"));
    expect(screen.getByTestId("campaign-modal")).toBeInTheDocument();
    
    // 2. Simulate closing the modal
    fireEvent.click(screen.getByText("Close Modal"));
    
    // 3. Verify it is no longer in the document
    expect(screen.queryByTestId("campaign-modal")).not.toBeInTheDocument();
  });

  it("changes the modal mode and campaignId when handleModeChange is triggered", () => {
    renderDashboard();
    
    // 1. Open the modal in 'view' mode first
    fireEvent.click(screen.getByText("View Campaign"));
    expect(screen.getByTestId("modal-mode")).toHaveTextContent("view");
    
    // 2. Simulate clicking a button inside the modal that triggers onModeChange("edit", 123)
    fireEvent.click(screen.getByText("Change Mode"));
    
    // 3. Verify the mode updated to 'edit' without the modal closing
    expect(screen.getByTestId("campaign-modal")).toBeInTheDocument();
    expect(screen.getByTestId("modal-mode")).toHaveTextContent("edit");
    expect(screen.getByTestId("modal-campaign-id")).toHaveTextContent("123");
  });
});

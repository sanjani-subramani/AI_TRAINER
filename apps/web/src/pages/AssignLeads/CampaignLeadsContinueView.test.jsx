import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { CampaignLeadsContinueView } from "./CampaignLeadsContinueView";

describe("CampaignLeadsContinueView", () => {
  it("renders with default props and disables the Proceed button", () => {
    render(<CampaignLeadsContinueView />);
    
    // Verify title
    expect(screen.getByText("Are you sure you want to continue?")).toBeInTheDocument();
    
    // Check default math text (0 leads, 0 employees)
    expect(screen.getByText("You have selected 0 leads and 0 employees.")).toBeInTheDocument();
    
    // Proceed button must be disabled by default because selectedLeadCount is 0
    expect(screen.getByRole("button", { name: /proceed/i })).toBeDisabled();
  });

  it("calculates assigned and unassigned correctly when selectedLeadCount > selectedEmployeeCount", () => {
    render(<CampaignLeadsContinueView selectedLeadCount={10} selectedEmployeeCount={4} />);
    
    expect(screen.getByText("You have selected 10 leads and 4 employees. All 10 leads will be distributed among the selected employees.")).toBeInTheDocument();
  });

  it("calculates assigned and unassigned correctly when selectedLeadCount < selectedEmployeeCount", () => {
    render(<CampaignLeadsContinueView selectedLeadCount={5} selectedEmployeeCount={12} />);
    
    expect(screen.getByText("You have selected 5 leads and 12 employees. The leads will be assigned to the first 5 selected employees. The remaining 7 employees will not receive any lead.")).toBeInTheDocument();
  });

  it("enables the Proceed button when at least one lead is selected", () => {
    // We pass 1 for selectedLeadCount to unlock the button
    render(<CampaignLeadsContinueView selectedLeadCount={1} selectedEmployeeCount={1} />);
    
    expect(screen.getByRole("button", { name: /proceed/i })).toBeEnabled();
  });

  it("calls onClose when the Cancel button is clicked", () => {
    const mockOnClose = jest.fn();
    render(<CampaignLeadsContinueView onClose={mockOnClose} />);
    
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("calls onProceed when the Proceed button is clicked", () => {
    const mockOnProceed = jest.fn();
    // We must pass selectedLeadCount > 0 so the button is enabled and clickable
    render(<CampaignLeadsContinueView onProceed={mockOnProceed} selectedLeadCount={1} />);
    
    fireEvent.click(screen.getByRole("button", { name: /proceed/i }));
    
    expect(mockOnProceed).toHaveBeenCalledTimes(1);
  });
});

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { AssignLeadsContinueView } from "./AssignLeadsContinueView";

describe("AssignLeadsContinueView", () => {
  it("renders the component with default text and disables the proceed button", () => {
    render(<AssignLeadsContinueView />);
    
    // Check if the main title exists
    expect(screen.getByText("Are you sure you want to continue?")).toBeInTheDocument();
    
    // Check dynamic text defaults to 0
    expect(screen.getByText("selected 0 employees out of 0")).toBeInTheDocument();
    
    // Check buttons
    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
    
    const proceedButton = screen.getByRole("button", { name: /proceed/i });
    expect(proceedButton).toBeInTheDocument();
    
    // Proceed button must be disabled by default because selectedCount is 0
    expect(proceedButton).toBeDisabled(); 
  });

  it("renders the correct dynamic selected and total employee counts", () => {
    render(<AssignLeadsContinueView selectedCount={5} totalCount={12} />);
    
    expect(screen.getByText("selected 5 employees out of 12")).toBeInTheDocument();
  });

  it("enables the Proceed button when at least one employee is selected", () => {
    // We pass 1 for selectedCount
    render(<AssignLeadsContinueView selectedCount={1} totalCount={10} />);
    
    const proceedButton = screen.getByRole("button", { name: /proceed/i });
    
    // Since selectedCount > 0, the button should now be enabled and clickable
    expect(proceedButton).toBeEnabled();
  });

  it("calls onClose when the Cancel button is clicked", () => {
    const mockOnClose = jest.fn();
    render(<AssignLeadsContinueView onClose={mockOnClose} />);
    
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("calls onProceed when the Proceed button is clicked", () => {
    const mockOnProceed = jest.fn();
    // We must pass selectedCount > 0 so the button is enabled, otherwise click() won't work!
    render(<AssignLeadsContinueView onProceed={mockOnProceed} selectedCount={3} />);
    
    fireEvent.click(screen.getByRole("button", { name: /proceed/i }));
    
    expect(mockOnProceed).toHaveBeenCalledTimes(1);
  });
});


// npm test -- src/pages/AssignLeads/AssignLeadsContinueView.test.jsx
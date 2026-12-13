import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ConfirmationModal } from "./ConfirmationModal";

describe("ConfirmationModal", () => {
  it("renders with a message and confirm buttons when no status options are provided", () => {
    const mockOnConfirm = jest.fn();
    const mockOnClose = jest.fn();

    render(
      <ConfirmationModal
        open={true}
        title="Test Modal"
        message="Are you sure?"
        onConfirm={mockOnConfirm}
        onClose={mockOnClose}
      />
    );

    expect(screen.getByText("Test Modal")).toBeInTheDocument();
    expect(screen.getByText("Are you sure?")).toBeInTheDocument();

    const confirmBtn = screen.getByRole("button", { name: /continue/i });
    fireEvent.click(confirmBtn);
    expect(mockOnConfirm).toHaveBeenCalled();
  });

  it("does not render message paragraph when message is empty", () => {
    render(
      <ConfirmationModal
        open={true}
        title="No Message Modal"
        onConfirm={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(screen.getByText("No Message Modal")).toBeInTheDocument();
    // Assuming message paragraph isn't present
    expect(screen.queryByText("Are you sure?")).not.toBeInTheDocument();
  });

  it("renders converted options when status is 'converted'", () => {
    render(
      <ConfirmationModal
        open={true}
        title="Move Status"
        status="converted"
        onConfirm={jest.fn()}
        onClose={jest.fn()}
      />
    );

    // It should render radio options instead of just confirm/cancel if there are options
    // For 'converted', we expect "Reassign to Current User", "Move to Another User", "Move to Un-allocated"
    expect(screen.getByText("Reassign to Current User")).toBeInTheDocument();
    expect(screen.getByText("Move to Another User")).toBeInTheDocument();
    expect(screen.getByText("Move to Un-allocated")).toBeInTheDocument();
  });

  it("disables confirm button when an option must be selected but isn't", () => {
    render(
      <ConfirmationModal
        open={true}
        title="Move Status"
        status="active"
        onConfirm={jest.fn()}
        onClose={jest.fn()}
      />
    );

    const confirmBtn = screen.getByRole("button", { name: /continue/i });
    expect(confirmBtn).toBeDisabled();
    
    // Select an option
    const radios = screen.getAllByRole("radio");
    fireEvent.click(radios[0]);
    
    expect(confirmBtn).not.toBeDisabled();
  });
});

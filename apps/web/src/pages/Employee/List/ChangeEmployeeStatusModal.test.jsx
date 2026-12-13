import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ChangeEmployeeStatusModal } from "./ChangeEmployeeStatusModal";
import { employeeService } from "../../../services/employee/employeeService";

jest.mock("../../../services/employee/employeeService", () => ({
  employeeService: {
    updateEmployeeStatus: jest.fn(),
  },
}));

describe("ChangeEmployeeStatusModal Component", () => {
  const mockEmployee = {
    id: "emp-123",
    employeeName: "John Doe",
    employeeId: "KCEM1001",
    status: "ACTIVE",
  };

  const mockOnClose = jest.fn();
  const mockOnSuccess = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the modal with title, radios, resigned checkbox, fields, and buttons", () => {
    render(
      <ChangeEmployeeStatusModal
        open={true}
        onClose={mockOnClose}
        employee={mockEmployee}
        onSuccess={mockOnSuccess}
      />
    );

    expect(
      screen.getByText("Are you sure you want to change the employee status ?")
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Locked")).toBeInTheDocument();
    expect(screen.getByLabelText("Deactivate")).toBeInTheDocument();
    expect(screen.getByLabelText("Resigned")).toBeInTheDocument();

    expect(screen.getByTestId("Select-reason")).toBeInTheDocument();
    expect(screen.getByTestId("Comments-className")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /save/i })).toBeInTheDocument();
  });

  it("calls onClose when Cancel button or Close icon is clicked", () => {
    render(
      <ChangeEmployeeStatusModal
        open={true}
        onClose={mockOnClose}
        employee={mockEmployee}
        onSuccess={mockOnSuccess}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(mockOnClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId("Close-button"));
    expect(mockOnClose).toHaveBeenCalledTimes(2);
  });

  it("shows confirmation dialog when Resigned checkbox is clicked", () => {
    render(
      <ChangeEmployeeStatusModal
        open={true}
        onClose={mockOnClose}
        employee={mockEmployee}
        onSuccess={mockOnSuccess}
      />
    );

    const resignedCheckbox = screen.getByRole("checkbox", { name: /resigned/i });
    fireEvent.click(resignedCheckbox);

    expect(
      screen.getByText(/Are you sure you want to change the status of this employee \(John Doe - KCEM1001\)/i)
    ).toBeInTheDocument();

    expect(screen.getByRole("button", { name: /no/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /yes/i })).toBeInTheDocument();
  });
});

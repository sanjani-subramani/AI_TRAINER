import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { MemberDetailsSection } from "./MemberDetailsSection";

describe("MemberDetailsSection", () => {
  const mockMember = {
    contactNumber: "9876543210",
    customerName: "John Doe",
    address: "Bangalore, India",
    emailId: "john@example.com",
    product: "5x50",
    initiator: "EMP001",
    wings: "Sales",
    branch: "BLR",
    group: "GRP-1",
    secondaryAllocatedPerson: "EMP002",
    primaryAllocatedPerson: "EMP001",
    assignedDate: "01-01-2025",
    status: "HOT",
    followUpDate: "15-01-2025",
    remarks: "High priority lead",
    generatedDate: "01 Jan 2025, 10:00 AM",
  };

  it("renders member details fields accurately", () => {
    render(<MemberDetailsSection member={mockMember} />);

    expect(screen.getByText("Member details")).toBeInTheDocument();
    expect(screen.getByText("9876543210")).toBeInTheDocument();
    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("Bangalore, India")).toBeInTheDocument();
    expect(screen.getByText("john@example.com")).toBeInTheDocument();
    expect(screen.getByText("5x50")).toBeInTheDocument();
    expect(screen.getByText("HOT")).toBeInTheDocument();
    expect(screen.getByText("High priority lead")).toBeInTheDocument();
  });

  it("toggles collapse and expand when chevron is clicked", () => {
    render(<MemberDetailsSection member={mockMember} initialExpanded={true} />);

    const collapseButton = screen.getByLabelText("collapse member details");
    expect(collapseButton).toBeInTheDocument();

    fireEvent.click(collapseButton);
    expect(screen.getByLabelText("expand member details")).toBeInTheDocument();
  });

  it("calls onEdit handler when edit button is clicked", () => {
    const handleEdit = jest.fn();
    render(<MemberDetailsSection member={mockMember} onEdit={handleEdit} />);

    const editButton = screen.getByLabelText("edit member details");
    fireEvent.click(editButton);

    expect(handleEdit).toHaveBeenCalledTimes(1);
  });
});

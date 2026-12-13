import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import "@testing-library/jest-dom";
import SupervisorForSection from "./SupervisorForSection";

jest.mock("../../../services/department/departmentService", () => ({
  departmentService: {
    getOrgHierarchyLevelValues: jest.fn().mockResolvedValue(["Option1", "Option2"]),
  },
}));

describe("SupervisorForSection Component", () => {
  const departmentsData = [
    { department: "Sales", subDepartment: "Direct Sales" },
    { department: "Finance", subDepartment: "Accounts" },
  ];

  it("disables the delete button when there is only one supervisor and all fields are empty", async () => {
    const onRemove = jest.fn();
    await act(async () => {
      render(
        <SupervisorForSection
          values={[{}]}
          onRemove={onRemove}
          departmentsData={departmentsData}
        />
      );
    });

    const deleteBtn = screen.getByRole("button", { name: /Delete 1 Supervisor/i });
    expect(deleteBtn).toBeDisabled();
  });

  it("disables the delete button when single supervisor has only empty or whitespace string values", async () => {
    const onRemove = jest.fn();
    await act(async () => {
      render(
        <SupervisorForSection
          values={[{ department: "   ", subDepartment: "", hierarchyLevel: null, hierarchyValue: undefined }]}
          onRemove={onRemove}
          departmentsData={departmentsData}
        />
      );
    });

    const deleteBtn = screen.getByRole("button", { name: /Delete 1 Supervisor/i });
    expect(deleteBtn).toBeDisabled();
  });

  it("enables the delete button when a single supervisor has at least one field populated", async () => {
    const onRemove = jest.fn();
    await act(async () => {
      render(
        <SupervisorForSection
          values={[{ department: "Sales" }]}
          onRemove={onRemove}
          departmentsData={departmentsData}
        />
      );
    });

    const deleteBtn = screen.getByRole("button", { name: /Delete 1 Supervisor/i });
    expect(deleteBtn).not.toBeDisabled();
  });

  it("calls onRemove with correct index when delete button is clicked on single populated supervisor", async () => {
    const onRemove = jest.fn();
    await act(async () => {
      render(
        <SupervisorForSection
          values={[{ hierarchyLevel: "Zone" }]}
          onRemove={onRemove}
          departmentsData={departmentsData}
        />
      );
    });

    const deleteBtn = screen.getByRole("button", { name: /Delete 1 Supervisor/i });
    expect(deleteBtn).not.toBeDisabled();
    await act(async () => {
      fireEvent.click(deleteBtn);
    });
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenCalledWith(0);
  });

  it("enables delete buttons for all items when there are multiple supervisors", async () => {
    const onRemove = jest.fn();
    await act(async () => {
      render(
        <SupervisorForSection
          values={[{}, {}]}
          onRemove={onRemove}
          departmentsData={departmentsData}
        />
      );
    });

    const deleteBtn1 = screen.getByRole("button", { name: /Delete 1 Supervisor/i });
    const deleteBtn2 = screen.getByRole("button", { name: /Delete 2 Supervisor/i });

    expect(deleteBtn1).not.toBeDisabled();
    expect(deleteBtn2).not.toBeDisabled();
  });
});

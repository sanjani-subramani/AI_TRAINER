import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import { AddEmployeeModal } from "./AddEmployeeModal";
import { memberService } from "../../../services/member/memberService";
import { employeeService } from "../../../services/employee/employeeService";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("../../../services/member/memberService", () => ({
  memberService: {
    searchByPhoneNumber: jest.fn(),
  },
}));

jest.mock("../../../services/employee/employeeService", () => ({
  employeeService: {
    getEmployeesByMemberId: jest.fn(),
  },
}));

jest.mock("../Creation/SelectAadhaarTypeSection", () => ({
  __esModule: true,
  default: ({ open, onSkip }) =>
    open ? (
      <div data-testid="aadhaar-modal">
        <button type="button" onClick={onSkip}>
          Skip for now
        </button>
      </div>
    ) : null,
}));

jest.mock("../../../components/shared/ConfirmationModal", () => ({
  ConfirmationModal: ({ open, onClose, onConfirm }) =>
    open ? (
      <div data-testid="cancel-confirm">
        <button type="button" onClick={onClose}>
          Yes
        </button>
        <button type="button" onClick={onConfirm}>
          No
        </button>
      </div>
    ) : null,
}));

const renderModal = (props = {}) =>
  render(
    <MemoryRouter>
      <AddEmployeeModal open employmentType="Full Time" onClose={jest.fn()} {...props} />
    </MemoryRouter>,
  );

describe("AddEmployeeModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    memberService.searchByPhoneNumber.mockResolvedValue([]);
    employeeService.getEmployeesByMemberId.mockResolvedValue([]);
  });

  it("always shows the name dropdown with add new employee and searched names", async () => {
    memberService.searchByPhoneNumber.mockResolvedValue([
      { memberId: "M1", name: "KJHG", phoneNumber: "8989895889", memberPosition: "" },
      { memberId: "M2", name: "Second", phoneNumber: "8989895889", memberPosition: "" },
    ]);

    renderModal();

    expect(screen.getByLabelText(/^name$/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /next/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/mobile number/i), {
      target: { value: "8989895889" },
    });

    await waitFor(() => {
      expect(memberService.searchByPhoneNumber).toHaveBeenCalledWith("8989895889");
    });

    fireEvent.mouseDown(screen.getByLabelText(/^name$/i));
    expect(await screen.findByRole("option", { name: /add new employee/i })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "KJHG" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Second" })).toBeInTheDocument();
  });

  it("changes the submit label to add new employee when that name option is selected", async () => {
    renderModal();

    fireEvent.mouseDown(screen.getByLabelText(/^name$/i));
    fireEvent.click(await screen.findByRole("option", { name: /add new employee/i }));

    expect(screen.getByRole("button", { name: /add new employee/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^next$/i })).not.toBeInTheDocument();
  });

  it("opens aadhaar flow for a new employee and skip continues to employment entry", async () => {
    renderModal();

    fireEvent.change(screen.getByLabelText(/mobile number/i), {
      target: { value: "8989895889" },
    });
    fireEvent.mouseDown(screen.getByLabelText(/^name$/i));
    fireEvent.click(await screen.findByRole("option", { name: /add new employee/i }));
    fireEvent.click(screen.getByRole("button", { name: /add new employee/i }));

    expect(await screen.findByTestId("aadhaar-modal")).toBeInTheDocument();
    fireEvent.click(screen.getByText(/skip for now/i));

    expect(mockNavigate).toHaveBeenCalledWith("/employment-entry", {
      state: {
        from: "/employee-list",
        employmentType: "Full Time",
        phoneNumber: "8989895889",
        mobileNumber: "8989895889",
        isNewEmployee: true,
      },
    });
  });

  it("goes next to employment entry for an existing member who is not already an employee", async () => {
    memberService.searchByPhoneNumber.mockResolvedValue([
      { memberId: "M1", name: "Only Member", phoneNumber: "8989895889", memberPosition: "" },
    ]);

    renderModal();

    fireEvent.change(screen.getByLabelText(/mobile number/i), {
      target: { value: "8989895889" },
    });
    await waitFor(() => expect(memberService.searchByPhoneNumber).toHaveBeenCalled());

    fireEvent.mouseDown(screen.getByLabelText(/^name$/i));
    fireEvent.click(await screen.findByRole("option", { name: "Only Member" }));
    fireEvent.click(screen.getByRole("button", { name: /next/i }));

    await waitFor(() => {
      expect(employeeService.getEmployeesByMemberId).toHaveBeenCalledWith("M1");
    });
    expect(mockNavigate).toHaveBeenCalledWith("/employee-work-assignment", {
      state: {
        from: "/employee-list",
        employmentType: "Full Time",
        phoneNumber: "8989895889",
        mobileNumber: "8989895889",
        memberId: "M1",
        memberName: "Only Member",
        employeeName: "Only Member",
        employeePhoneNumber: "8989895889",
        isNewEmployee: false,
      },
    });
  });

  it("blocks submit when the member is already an active employee", async () => {
    memberService.searchByPhoneNumber.mockResolvedValue([
      { memberId: "M1", name: "Existing", phoneNumber: "8989895889", memberPosition: "E" },
    ]);
    employeeService.getEmployeesByMemberId.mockResolvedValue([
      { employeeId: "EM0001", status: "ACTIVE" },
    ]);

    renderModal();

    fireEvent.change(screen.getByLabelText(/mobile number/i), {
      target: { value: "8989895889" },
    });
    await waitFor(() => expect(memberService.searchByPhoneNumber).toHaveBeenCalled());

    fireEvent.mouseDown(screen.getByLabelText(/^name$/i));
    fireEvent.click(await screen.findByRole("option", { name: "Existing" }));
    fireEvent.click(screen.getByRole("button", { name: /next/i }));

    expect(await screen.findByText(/employee already exists/i)).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

import React from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import EmployeeView from "./EmployeeView";
import { campaignService } from "../../../services/campaign/campaignService";
import { employeeService } from "../../../services/employee/employeeService";
import { memberService } from "../../../services/member/memberService";

jest.mock("../../../services/employee/employeeService", () => ({
  employeeService: {
    getEmployeeById: jest.fn(),
  },
}));

jest.mock("../../../services/campaign/campaignService", () => ({
  campaignService: {
    getLeadsByEmployee: jest.fn(),
  },
}));

jest.mock("../../../services/member/memberService", () => ({
  memberService: {
    getMemberFullDetails: jest.fn(),
    updateMember: jest.fn(),
  },
  mapMemberDetailToPersonalInfo: jest.fn((member) => ({
    memberId: member?.id ?? "",
    name: member?.individualMemberAccount?.name ?? "",
    phoneNumber: member?.phoneNumber ?? "",
  })),
  toTenDigitPhone: jest.fn((value) => String(value ?? "").replace(/\D/g, "").slice(-10)),
}));

jest.mock("../../../components/shared/PageBreadcrumb/pageBreadcrumbBackHandler", () => ({
  pageBreadcrumbBackHandler: {
    set: jest.fn(),
    clear: jest.fn(),
  },
}));

jest.mock("../../../services/file/fileService", () => ({
  fileService: {
    getSignedUrl: jest.fn().mockResolvedValue(""),
  },
}));

jest.mock("./EmployeeViewHeaderSection", () => () => <div data-testid="employee-view-header" />);
jest.mock("./EmployeeViewDetailsSection", () => () => <div data-testid="employee-view-details" />);
jest.mock("./EmployeeViewLeadsSection", () => () => <div data-testid="employee-view-leads" />);
jest.mock("./EmployeeViewPersonalInfoSection", () => () => (
  <div data-testid="employee-view-personal-info" />
));

const renderView = (employee) =>
  render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: "/employee-view/12",
          state: { employee, from: "/employee-creation" },
        },
      ]}
    >
      <Routes>
        <Route path="/employee-view/:id" element={<EmployeeView />} />
      </Routes>
    </MemoryRouter>,
  );

describe("EmployeeView", () => {
  beforeEach(() => {
    employeeService.getEmployeeById.mockResolvedValue({
      id: 12,
      employeeName: "Ramesh",
      employeeId: "KCEM2452",
      memberId: "MEM-12",
    });
    campaignService.getLeadsByEmployee.mockResolvedValue({ rows: [], total: 0 });
    memberService.getMemberFullDetails.mockResolvedValue({
      id: "MEM-12",
      phoneNumber: "9876543210",
      individualMemberAccount: { name: "Ramesh" },
    });
  });

  it("renders the header, tabs, and personal information tab by default", async () => {
    renderView({ id: 12, employeeName: "Ramesh", employeeId: "KCEM2452", memberId: "MEM-12" });

    await waitFor(() => {
      expect(screen.getByTestId("employee-view-header")).toBeInTheDocument();
    });
    expect(screen.getByRole("navigation", { name: "Employee details tabs" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Personal Information" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Employee Details" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lead Information" })).toBeInTheDocument();
    expect(screen.getByTestId("employee-view-personal-info")).toBeInTheDocument();
    expect(screen.queryByTestId("employee-view-leads")).not.toBeInTheDocument();
    expect(screen.queryByTestId("employee-view-details")).not.toBeInTheDocument();

    await waitFor(() => {
      expect(campaignService.getLeadsByEmployee).toHaveBeenCalledTimes(1);
    });
    expect(campaignService.getLeadsByEmployee).toHaveBeenCalledWith("12", {
      page: 0,
      size: 10,
    });
    await waitFor(() => {
      expect(memberService.getMemberFullDetails).toHaveBeenCalledWith("MEM-12");
    });
  });

  it("shows employee details when that tab is selected", async () => {
    renderView({ id: 12, employeeName: "Ramesh", employeeId: "KCEM2452", memberId: "MEM-12" });

    await waitFor(() => {
      expect(screen.getByTestId("employee-view-personal-info")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Employee Details" }));

    expect(screen.getByTestId("employee-view-details")).toBeInTheDocument();
    expect(screen.queryByTestId("employee-view-personal-info")).not.toBeInTheDocument();
    expect(screen.queryByTestId("employee-view-leads")).not.toBeInTheDocument();
  });

  it("shows the lead list when that tab is selected", async () => {
    renderView({ id: 12, employeeName: "Ramesh", employeeId: "KCEM2452", memberId: "MEM-12" });

    await waitFor(() => {
      expect(screen.getByTestId("employee-view-personal-info")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Lead Information" }));

    expect(screen.getByTestId("employee-view-leads")).toBeInTheDocument();
    expect(screen.queryByTestId("employee-view-details")).not.toBeInTheDocument();
    expect(screen.queryByTestId("employee-view-personal-info")).not.toBeInTheDocument();
  });
});

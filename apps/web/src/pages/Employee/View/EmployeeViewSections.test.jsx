import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { BrowserRouter } from "react-router-dom";
import EmployeeViewHeaderSection from "./EmployeeViewHeaderSection";
import EmployeeViewDetailsSection from "./EmployeeViewDetailsSection";
import EmployeeViewLeadsSection from "./EmployeeViewLeadsSection";
import EmployeeViewPersonalInfoSection from "./EmployeeViewPersonalInfoSection";
import EmployeeViewTabsSection from "./EmployeeViewTabsSection";
import { userStore } from "../../../stores/userStore";

jest.mock("../../../services/employee/employeeService", () => ({
  employeeService: {
    updateEmployeeStatus: jest.fn(),
  },
}));

const employee = {
  employeeName: "Ramesh Kumar",
  employeeId: "KCEM2452",
  phoneNumber: "9876543210",
  department: "Sales",
  designation: "Manager",
  emailId: "ramesh",
};

describe("Employee view sections", () => {
  it("shows the employee summary fields in the header", () => {
    render(
      <EmployeeViewHeaderSection
        employee={employee}
        personalInfo={{
          name: "Ramesh Kumar",
          salutation: "Mr",
          phoneNumber: "9876543210",
          aadhaarNumber: "123412341234",
          panNumber: "ABCDE1234F",
          gender: "Male",
          dateOfBirth: "22/01/1990",
        }}
        leadCount={3}
      />,
    );

    expect(screen.getByText("Mr. RAMESH KUMAR")).toBeInTheDocument();
    expect(screen.getByText("+91 9876543210")).toBeInTheDocument();
    expect(screen.getByText("********1234")).toBeInTheDocument();
    expect(screen.getByText("******234F")).toBeInTheDocument();
    expect(screen.getByText("Male")).toBeInTheDocument();
    expect(screen.getByText("22/01/1990")).toBeInTheDocument();
    expect(screen.getByText("KCEM2452")).toBeInTheDocument();
    expect(screen.getByText("Sales")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("renders View Signature button with signature icon when signatureUrl is provided", () => {
    render(
      <EmployeeViewHeaderSection
        employee={employee}
        personalInfo={{
          name: "Ramesh Kumar",
        }}
        signatureUrl="https://example.com/signature.png"
      />,
    );

    const button = screen.getByRole("button", { name: /view signature/i });
    expect(button).toBeInTheDocument();
    const iconImg = screen.getByTestId("user-sign-img");
    expect(iconImg).toBeInTheDocument();
  });

  it("renders default profile avatar matching uploaded size (240x160) when no profilePhotoUrl is provided", () => {
    render(
      <EmployeeViewHeaderSection
        employee={employee}
        personalInfo={{
          name: "Ramesh Kumar",
        }}
      />,
    );

    const avatar = screen.getByText("R");
    expect(avatar).toBeInTheDocument();
    expect(avatar).toHaveStyle({ width: "240px", height: "160px" });
  });

  it("renders employee information fields", () => {
    render(
      <BrowserRouter>
        <EmployeeViewDetailsSection employee={employee} />
      </BrowserRouter>,
    );

    expect(screen.getByText("Employee information")).toBeInTheDocument();
    expect(screen.getByText("ramesh@mykcpl.com")).toBeInTheDocument();
    expect(screen.getByText("Manager")).toBeInTheDocument();
  });

  it("shows an empty leads message when the employee has no leads", () => {
    render(
      <BrowserRouter>
        <EmployeeViewLeadsSection rows={[]} total={0} />
      </BrowserRouter>,
    );

    expect(screen.getByText("Leads")).toBeInTheDocument();
    expect(screen.getByText("No leads found for this employee.")).toBeInTheDocument();
  });

  it("renders the three employee view tabs with employee details selected", () => {
    render(<EmployeeViewTabsSection activeTab="employee-details" />);

    expect(screen.getByRole("button", { name: "Personal Information" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Employee Details" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("button", { name: "Lead Information" })).toBeInTheDocument();
  });

  it("renders masked personal information fields and address details", () => {
    render(
      <EmployeeViewPersonalInfoSection
        personalInfo={{
          phoneNumber: "9876543210",
          aadhaarNumber: "123412341234",
          name: "Ramesh Kumar",
          salutation: "Mr",
          gender: "Male",
          dateOfBirth: "22/01/1990",
          panNumber: "ABCDE1234F",
          addressDetails: {
            doorNo: "27",
            address: "North Street",
            city: "Uthamapalayam",
            pincode: "625540",
            district: "Theni",
            state: "TAMIL NADU",
          },
          employmentDetails: {
            employmentType: "Private",
            companyOrDepartment: "QC",
            designation: "Developer",
            ctc: 100000,
            netSalary: 100000,
          },
        }}
      />,
    );

    expect(screen.getByText("Personal information")).toBeInTheDocument();
    expect(screen.getByText("+91 9876543210")).toBeInTheDocument();
    expect(screen.getByText("********1234")).toBeInTheDocument();
    expect(screen.getByText("Mr. RAMESH KUMAR")).toBeInTheDocument();
    expect(screen.getByText("******234F")).toBeInTheDocument();
    expect(screen.getByText("Address details")).toBeInTheDocument();
    expect(screen.getByText("North Street")).toBeInTheDocument();
    expect(screen.getByText("Uthamapalayam")).toBeInTheDocument();
    expect(screen.getByText("Employment details")).toBeInTheDocument();
    expect(screen.getByText("Private")).toBeInTheDocument();
    expect(screen.getByText("Developer")).toBeInTheDocument();
  });

  describe("employee-edit permission", () => {
    const personalInfo = {
      name: "Ramesh Kumar",
      memberId: "M1",
      addressDetails: { doorNo: "27", address: "North Street", city: "Uthamapalayam" },
      employmentDetails: { employmentType: "Private", designation: "Developer" },
    };
    const onSaveSection = jest.fn();

    const renderSections = () =>
      render(
        <BrowserRouter>
          <EmployeeViewHeaderSection employee={employee} personalInfo={personalInfo} onSaveSection={onSaveSection} />
          <EmployeeViewPersonalInfoSection personalInfo={personalInfo} onSaveSection={onSaveSection} />
          <EmployeeViewDetailsSection employee={{ ...employee, id: 7 }} onStatusChanged={jest.fn()} />
        </BrowserRouter>,
      );

    afterEach(() => userStore.clear());

    it("shows edit controls disabled for a view-only user", () => {
      userStore.setProfile({ role: "HR", userName: "viewer" });
      userStore.setPermissions(["employee-view"]);
      renderSections();

      expect(screen.getByRole("button", { name: /edit personal information/i })).toBeDisabled();
      expect(screen.getByRole("button", { name: /edit address details/i })).toBeDisabled();
      expect(screen.getByRole("button", { name: /edit employment details/i })).toBeDisabled();
      expect(screen.getByRole("button", { name: /add documents/i })).toBeDisabled();
      expect(screen.getByRole("button", { name: /add profile photo/i })).toBeDisabled();
      expect(screen.getByRole("button", { name: /add signature/i })).toBeDisabled();
      expect(screen.getByRole("button", { name: /edit employee information/i })).toBeDisabled();
      expect(screen.getByRole("button", { name: /deactivate/i })).toBeDisabled();
    });

    it("enables edit controls with employee-edit and employee-delete", () => {
      userStore.setProfile({ role: "HR", userName: "editor" });
      userStore.setPermissions(["employee-view", "employee-edit", "employee-delete"]);
      renderSections();

      expect(screen.getByRole("button", { name: /edit personal information/i })).toBeEnabled();
      expect(screen.getByRole("button", { name: /add documents/i })).toBeEnabled();
      expect(screen.getByRole("button", { name: /add profile photo/i })).toBeEnabled();
      expect(screen.getByRole("button", { name: /add signature/i })).toBeEnabled();
      expect(screen.getByRole("button", { name: /edit employee information/i })).toBeEnabled();
      expect(screen.getByRole("button", { name: /deactivate/i })).toBeEnabled();
    });
  });
});

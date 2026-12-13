import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import EmployeeDetailView from "./EmployeeDetail";

// Mock child components to isolate the EmployeeDetail wrapper test
jest.mock("./EmploymentTypeSection", () => () => <div data-testid="mock-employment-type" />);
jest.mock("./EmployeeInformationSection", () => () => <div data-testid="mock-employee-information" />);
jest.mock("./EmployeeInformationHeaderSection", () => () => <div data-testid="mock-employee-information-header" />);
jest.mock("./EmployeeInformationFieldsSection", () => () => <div data-testid="mock-employee-information-fields" />);
jest.mock("./WorkingLocationSection", () => () => <div data-testid="mock-working-location" />);
jest.mock("./ExecutionSection", () => () => <div data-testid="mock-execution" />);
jest.mock("./FirstExecutionSection", () => () => <div data-testid="mock-first-execution" />);
jest.mock("./SecondExecutionSection", () => () => <div data-testid="mock-second-execution" />);
jest.mock("./SupervisorSection", () => () => <div data-testid="mock-supervisor" />);
jest.mock("./FirstSupervisorSection", () => () => <div data-testid="mock-first-supervisor" />);
jest.mock("./SecondSupervisorSection", () => () => <div data-testid="mock-second-supervisor" />);
jest.mock("./SubscriberViewsPermissionSection", () => () => <div data-testid="mock-subscriber-views-permission" />);
jest.mock("./SubscriberPermissionTagListSection", () => () => <div data-testid="mock-subscriber-permission-tag-list" />);
jest.mock("./FormFooterSection", () => () => <div data-testid="mock-form-footer" />);

describe("EmployeeDetail Component", () => {
  it("renders correctly and contains the main layout sections", () => {
    render(<EmployeeDetailView />);
    
    // Check if key child components are rendered
    expect(screen.getByTestId("mock-employment-type")).toBeInTheDocument();
    expect(screen.getByTestId("mock-employee-information")).toBeInTheDocument();
    expect(screen.getByTestId("mock-working-location")).toBeInTheDocument();
    expect(screen.getByTestId("mock-form-footer")).toBeInTheDocument();
  });
});

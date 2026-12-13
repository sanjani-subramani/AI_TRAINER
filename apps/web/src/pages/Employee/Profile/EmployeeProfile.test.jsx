import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import EmployeeProfile from "./EmployeeProfile";

// Mock child components to isolate the wrapper test
jest.mock("./ProfileHeaderSection", () => () => <div data-testid="mock-header" />);
jest.mock("./ProfileSummarySection", () => () => <div data-testid="mock-summary" />);
jest.mock("./EmployeeProfileDetailSection", () => () => <div data-testid="mock-profile-detail" />);
jest.mock("./EmployeeWorkAssignmentSection", () => () => <div data-testid="mock-work-assignment" />);
jest.mock("./SubscriberViewsPermissionSection", () => () => <div data-testid="mock-subscriber" />);

jest.mock("../../../services/company/companyService", () => ({
  companyService: {
    getCompanyConfig: jest.fn().mockResolvedValue({}),
  },
}));

jest.mock("../../../services/file/fileService", () => ({
  fileService: {
    getSignedUrl: jest.fn().mockResolvedValue(""),
  },
}));

describe("EmployeeProfile Component", () => {
  it("renders correctly and contains the main layout sections", () => {
    render(<EmployeeProfile />);
    
    // Check if key child components are rendered
    expect(screen.getByTestId("mock-header")).toBeInTheDocument();
    expect(screen.getByTestId("mock-summary")).toBeInTheDocument();
    expect(screen.getByTestId("mock-profile-detail")).toBeInTheDocument();
    expect(screen.getByTestId("mock-work-assignment")).toBeInTheDocument();
  });
});

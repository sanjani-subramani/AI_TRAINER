import React from "react";
import { render, screen } from "@testing-library/react";
import MemberDashboardView from "./MemberDashboard";

// Mock the child components to simplify the test and focus on the layout wrapper
jest.mock("./DashboardContentSection", () => () => <div data-testid="mock-dashboard-content" />);

jest.mock("../../services/company/companyService", () => ({
  companyService: {
    getCompanyConfig: jest.fn().mockResolvedValue({}),
  },
}));

jest.mock("../../services/file/fileService", () => ({
  fileService: {
    getSignedUrl: jest.fn().mockResolvedValue(""),
  },
}));

describe("MemberDashboardView", () => {
  it("renders the MemberDashboard layout correctly", () => {
    render(<MemberDashboardView />);
    
    // Verify main component wrapper renders
    const mainBox = screen.getByRole("main");
    expect(mainBox).toBeInTheDocument();
    
    // Verify the child component is rendered inside
    expect(screen.getByTestId("mock-dashboard-content")).toBeInTheDocument();
  });
});

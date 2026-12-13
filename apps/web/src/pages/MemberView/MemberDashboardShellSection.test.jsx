import React from "react";
import { render, screen } from "@testing-library/react";
import MemberDashboardShellSection from "./MemberDashboardShellSection";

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

describe("MemberDashboardShellSection", () => {
  it("renders header elements correctly", () => {
    render(<MemberDashboardShellSection />);

    // Check company name
    expect(screen.getByText(/Kodachadri chits pvt ltd/i)).toBeInTheDocument();
    
    // Check user info
    expect(screen.getByText(/Visvesvaraya Madh/i)).toBeInTheDocument();
    
    // Check static time
    expect(screen.getByText(/11.20.00, 20\/11\/2023/i)).toBeInTheDocument();
  });
});

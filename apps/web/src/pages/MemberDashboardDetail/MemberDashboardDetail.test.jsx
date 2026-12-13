import React from "react";
import { render, screen } from "@testing-library/react";
import MemberDashboardDetailView from "./MemberDashboardDetail";

// Mock the child component to focus on layout
jest.mock("./LeadDashboardSection", () => () => <div data-testid="mock-lead-dashboard" />);

describe("MemberDashboardDetailView", () => {
  it("renders the detail dashboard layout correctly", () => {
    render(<MemberDashboardDetailView />);
    
    // Verify main wrapper
    const mainBox = screen.getByRole("main");
    expect(mainBox).toBeInTheDocument();
    
    // Verify child is rendered
    expect(screen.getByTestId("mock-lead-dashboard")).toBeInTheDocument();
  });
});

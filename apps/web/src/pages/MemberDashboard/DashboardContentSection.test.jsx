import React from "react";
import { render, screen } from "@testing-library/react";
import DashboardContentSection from "./DashboardContentSection";

describe("DashboardContentSection", () => {
  it("renders the dashboard layout and static elements", () => {
    render(<DashboardContentSection />);

    // Header Name
    expect(screen.getByText("Karthik")).toBeInTheDocument();

    // Summary Cards (checks that some of the predefined text exists)
    expect(screen.getAllByText("All").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Active").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Converted").length).toBeGreaterThan(0);
    
    // Section Headers
    expect(screen.getByText(/Karthik's Active campaign list/i)).toBeInTheDocument();
    expect(screen.getByText(/All campaign performance/i)).toBeInTheDocument();
  });
});

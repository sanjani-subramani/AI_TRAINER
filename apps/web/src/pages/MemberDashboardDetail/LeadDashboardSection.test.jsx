import React from "react";
import { render, screen } from "@testing-library/react";
import LeadDashboardSection from "./LeadDashboardSection";

describe("LeadDashboardSection", () => {
  it("renders static elements and headers correctly", () => {
    render(<LeadDashboardSection />);

    // Top summary cards (should find 'All' and 'Active' text)
    expect(screen.getAllByText("All").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Active").length).toBeGreaterThan(0);

    // Section headers
    expect(screen.getAllByText(/All campaign/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/All campaign performance over the last 7 days/i)).toBeInTheDocument();
    expect(screen.getByText(/Campaign list/i)).toBeInTheDocument();
    expect(screen.getByText(/Karthik's Converted campaign leads list/i)).toBeInTheDocument();
    
    // Table Headers
    expect(screen.getByText("Generated Date")).toBeInTheDocument();
    expect(screen.getByText("Contact number")).toBeInTheDocument();
    expect(screen.getByText("Customer Name")).toBeInTheDocument();
    expect(screen.getByText("Campaign name")).toBeInTheDocument();
  });
});

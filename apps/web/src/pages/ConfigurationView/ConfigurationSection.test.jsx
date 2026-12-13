import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import ConfigurationSection from "./ConfigurationSection";

describe("ConfigurationSection Component", () => {
  it("renders the main configuration button and sections", () => {
    render(<ConfigurationSection />);
    
    // Check if the main Configuration toggle button is present
    expect(screen.getByRole("button", { name: /Configuration/i })).toBeInTheDocument();
    
    // Check if the Department and Hierarchy sections are present (they are visible by default because configuration is expanded)
    expect(screen.getByText("Department")).toBeInTheDocument();
    expect(screen.getByText("Organization hierarchy")).toBeInTheDocument();
  });

  it("displays the hardcoded company information correctly", () => {
    render(<ConfigurationSection />);
    
    // Verify Company Information section is visible
    expect(screen.getByText("Company information")).toBeInTheDocument();
    expect(screen.getAllByText("Company name")[0]).toBeInTheDocument();
    expect(screen.getByText("Bangalore")).toBeInTheDocument();
    
    // Verify Authorized person section
    expect(screen.getByText("Authorized person")).toBeInTheDocument();
    expect(screen.getByText("+91 9000000000")).toBeInTheDocument();
    
    // Verify Default branch name
    expect(screen.getByText("Default branch name (main branch)*")).toBeInTheDocument();
    expect(screen.getByText("Corporate office")).toBeInTheDocument();
  });

  it("toggles the configuration details when the Configuration button is clicked", () => {
    render(<ConfigurationSection />);
    
    // By default, the configuration details are expanded and visible
    expect(screen.getByText("Company information")).toBeInTheDocument();
    
    // Find the toggle button
    const toggleButton = screen.getByRole("button", { name: /Configuration/i });
    
    // Click to collapse
    fireEvent.click(toggleButton);
    
    // The details should no longer be in the document
    expect(screen.queryByText("Company information")).not.toBeInTheDocument();
    expect(screen.queryByText("Department")).not.toBeInTheDocument();
    expect(screen.queryByText("Organization hierarchy")).not.toBeInTheDocument();
    
    // Click again to expand
    fireEvent.click(toggleButton);
    
    // Details should be back
    expect(screen.getByText("Company information")).toBeInTheDocument();
    expect(screen.getByText("Department")).toBeInTheDocument();
  });
});

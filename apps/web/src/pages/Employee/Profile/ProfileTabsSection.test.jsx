import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ProfileTabsSection } from "./ProfileTabsSection";

describe("ProfileTabsSection Component", () => {
  it("renders the personal details fields correctly", () => {
    render(<ProfileTabsSection />);
    
    // Check labels
    expect(screen.getByText("S/O, D/O Name")).toBeInTheDocument();
    expect(screen.getByText("Gender")).toBeInTheDocument();
    expect(screen.getByText("Date of Birth")).toBeInTheDocument();

    // Check values
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Male")).toBeInTheDocument();
    expect(screen.getByText("22/01/2022")).toBeInTheDocument();
  });
});

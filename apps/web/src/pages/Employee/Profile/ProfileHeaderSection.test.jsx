import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ProfileHeaderSection } from "./ProfileHeaderSection";

describe("ProfileHeaderSection Component", () => {
  it("renders the employee name and rating", () => {
    render(<ProfileHeaderSection />);
    
    expect(screen.getByText("Sir M. Visvesvaraya Madhvacharya Bangalore")).toBeInTheDocument();
    expect(screen.getByText("4.0")).toBeInTheDocument();
    expect(screen.getByText("E")).toBeInTheDocument(); // Chip label
  });
});

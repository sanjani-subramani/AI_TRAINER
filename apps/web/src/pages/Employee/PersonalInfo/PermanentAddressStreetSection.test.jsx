import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import PermanentAddressStreetSection from "./PermanentAddressStreetSection";

describe("PermanentAddressStreetSection Component", () => {
  it("renders all address text fields correctly", () => {
    render(<PermanentAddressStreetSection />);
    
    // Check if fields are rendered by label
    expect(screen.getByLabelText("Res.Door No.")).toBeInTheDocument();
    expect(screen.getByLabelText("Land mark")).toBeInTheDocument();
    expect(screen.getByLabelText("Street")).toBeInTheDocument();
    expect(screen.getByLabelText("Pin code")).toBeInTheDocument();
    expect(screen.getByLabelText("City")).toBeInTheDocument();
  });
});

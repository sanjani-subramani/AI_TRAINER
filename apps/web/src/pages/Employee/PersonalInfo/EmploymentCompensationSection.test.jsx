import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import EmploymentCompensationSection from "./EmploymentCompensationSection";

describe("EmploymentCompensationSection Component", () => {
  it("renders the mandatory fields text", () => {
    render(<EmploymentCompensationSection />);
    expect(screen.getByText("All fields are mandatory")).toBeInTheDocument();
  });

  it("renders Cancel and Save buttons", () => {
    render(<EmploymentCompensationSection />);
    expect(screen.getByRole("button", { name: /Cancel/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Save & Add Employee Details/i })).toBeEnabled();
  });

  it("disables Save when Aadhaar is already linked", () => {
    render(<EmploymentCompensationSection saveDisabled />);
    expect(screen.getByRole("button", { name: /Save & Add Employee Details/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Cancel/i })).toBeEnabled();
  });
});

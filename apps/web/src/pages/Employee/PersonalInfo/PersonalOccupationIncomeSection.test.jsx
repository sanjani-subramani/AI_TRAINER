import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { PersonalOccupationIncomeSection } from "./PersonalOccupationIncomeSection";

describe("PersonalOccupationIncomeSection Component", () => {
  it("renders Occupation dropdown with empty selection / placeholder by default", () => {
    render(
      <PersonalOccupationIncomeSection
        occupation=""
        onOccupationChange={jest.fn()}
      />
    );

    const combobox = screen.getByRole("combobox", { name: /occupation/i });
    expect(combobox).toBeInTheDocument();
    const input = document.querySelector('input[data-id="occupation-select"]');
    expect(input).toHaveValue("");
  });

  it("renders Occupation dropdown with Employee when provided in props", () => {
    render(
      <PersonalOccupationIncomeSection
        occupation="EMPLOYEE"
        onOccupationChange={jest.fn()}
      />
    );

    const input = document.querySelector('input[data-id="occupation-select"]');
    expect(input).toHaveValue("EMPLOYEE");
  });

  it("renders Occupation dropdown with Business when provided in props", () => {
    render(
      <PersonalOccupationIncomeSection
        occupation="Business"
        onOccupationChange={jest.fn()}
      />
    );

    const input = document.querySelector('input[data-id="occupation-select"]');
    expect(input).toHaveValue("Business");
  });

  it("renders Occupation dropdown with Other when provided in props", () => {
    render(
      <PersonalOccupationIncomeSection
        occupation="Other"
        onOccupationChange={jest.fn()}
      />
    );

    const input = document.querySelector('input[data-id="occupation-select"]');
    expect(input).toHaveValue("Other");
  });

  it("displays Employee, Business, and Other in the dropdown menu and triggers onOccupationChange when selected", async () => {
    const handleOccupationChange = jest.fn();

    render(
      <PersonalOccupationIncomeSection
        occupation=""
        onOccupationChange={handleOccupationChange}
      />
    );

    const selectButton = screen.getByRole("combobox", { name: /occupation/i });
    fireEvent.mouseDown(selectButton);

    const listbox = screen.getByRole("listbox");
    expect(listbox).toBeInTheDocument();

    const options = within(listbox).getAllByRole("option");
    expect(options).toHaveLength(3);
    expect(options[0]).toHaveTextContent("Employee");
    expect(options[1]).toHaveTextContent("Business");
    expect(options[2]).toHaveTextContent("Other");

    // Click 'Business'
    fireEvent.click(options[1]);
    expect(handleOccupationChange).toHaveBeenCalledWith("Business");
  });
});

import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { PersonalVerificationDetailsSection } from "./PersonalVerificationDetailsSection";

describe("PersonalVerificationDetailsSection Component", () => {
  it("renders Gender dropdown with empty selection / placeholder by default", () => {
    render(
      <PersonalVerificationDetailsSection
        gender=""
        onGenderChange={jest.fn()}
      />
    );

    const combobox = screen.getByRole("combobox", { name: /gender/i });
    expect(combobox).toBeInTheDocument();
    const input = document.querySelector('input[data-id="gender-select"]');
    expect(input).toHaveValue("");
  });

  it("renders Gender dropdown with Male when provided in props", () => {
    render(
      <PersonalVerificationDetailsSection
        gender="Male"
        onGenderChange={jest.fn()}
      />
    );

    const genderInput = screen.getByDisplayValue("Male");
    expect(genderInput).toBeInTheDocument();
  });

  it("renders Gender dropdown with Female when provided in props", () => {
    render(
      <PersonalVerificationDetailsSection
        gender="Female"
        onGenderChange={jest.fn()}
      />
    );

    const genderInput = screen.getByDisplayValue("Female");
    expect(genderInput).toBeInTheDocument();
  });

  it("renders Gender dropdown with Other when provided in props", () => {
    render(
      <PersonalVerificationDetailsSection
        gender="Other"
        onGenderChange={jest.fn()}
      />
    );

    const genderInput = screen.getByDisplayValue("Other");
    expect(genderInput).toBeInTheDocument();
  });

  it("displays Male, Female, and Other in the dropdown menu and triggers onGenderChange when selected", async () => {
    const handleGenderChange = jest.fn();

    render(
      <PersonalVerificationDetailsSection
        gender=""
        onGenderChange={handleGenderChange}
      />
    );

    const selectButton = screen.getByRole("combobox", { name: /gender/i });
    fireEvent.mouseDown(selectButton);

    const listbox = screen.getByRole("listbox");
    expect(listbox).toBeInTheDocument();

    const options = within(listbox).getAllByRole("option");
    expect(options).toHaveLength(3);
    expect(options[0]).toHaveTextContent("Male");
    expect(options[1]).toHaveTextContent("Female");
    expect(options[2]).toHaveTextContent("Other");

    fireEvent.click(options[0]);
    expect(handleGenderChange).toHaveBeenCalledWith("Male");
  });

  it("renders PAN file error message and icon error when file exceeds size limit", () => {
    render(
      <PersonalVerificationDetailsSection
        panFileError={{ isError: true, message: "File size exceeds 5MB limit" }}
      />
    );

    expect(screen.getByText("File size exceeds 5MB limit")).toBeInTheDocument();
  });
});

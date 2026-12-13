import React from "react";
import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import EmployeeList from "./EmployeeList";

// Mock the child component to simplify the test
jest.mock("./EmployeeInfoSection", () => () => <div data-testid="employee-info-section" />);

describe("EmployeeList Component", () => {
  it("renders without crashing and includes the EmployeeInfoSection", () => {
    render(
      <MemoryRouter>
        <EmployeeList />
      </MemoryRouter>,
    );

    // Check if the mock child component is rendered
    expect(screen.getByTestId("employee-info-section")).toBeInTheDocument();
  });

  it("shows the Saved Successfully toast when navigated with showSuccessToast state", () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: "/employee-list", state: { showSuccessToast: true } }]}>
        <EmployeeList />
      </MemoryRouter>,
    );

    expect(screen.getByText("Saved Successfully")).toBeInTheDocument();
  });
});

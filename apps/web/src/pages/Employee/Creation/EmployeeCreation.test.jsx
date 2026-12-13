import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import EmployeeCreation from "./EmployeeCreation";

jest.mock("./EmployeeCreationSearchSection", () => () => (
  <div data-testid="employee-creation-search-section" />
));
jest.mock("./EmployeeCreationWidgetsSection", () => () => (
  <div data-testid="employee-creation-widgets-section" />
));

describe("EmployeeCreation Component", () => {
  it("renders the dashboard search layout without crashing", () => {
    render(<EmployeeCreation />);

    expect(screen.getByTestId("employee-creation-search-section")).toBeInTheDocument();
    expect(screen.getByTestId("employee-creation-widgets-section")).toBeInTheDocument();
  });
});

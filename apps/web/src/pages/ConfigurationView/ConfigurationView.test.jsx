import React from "react";
import { render, screen } from "@testing-library/react";
import ConfigurationView from "./ConfigurationView";

// Mock the child component so we can verify it renders without testing its internal implementation twice
jest.mock("./ConfigurationSection", () => () => (
  <div data-testid="mock-configuration-section">Mocked Configuration Section</div>
));

describe("ConfigurationView Component", () => {
  it("renders the ConfigurationView wrapper and delegates to ConfigurationSection", () => {
    render(<ConfigurationView />);
    
    // Check if the mocked child component is rendered
    expect(screen.getByTestId("mock-configuration-section")).toBeInTheDocument();
  });
});

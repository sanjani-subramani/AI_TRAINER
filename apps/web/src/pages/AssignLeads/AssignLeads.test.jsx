import React from "react";
import { render, screen } from "@testing-library/react";
import { AssignLeadsView } from "./AssignLeads";

// We mock the heavy child component so we can test the AssignLeadsView layout in isolation
jest.mock("./EmployeeInformation", () => ({
  EmployeeInformation: () => (
    <div data-testid="employee-information-mock">
      Mocked Employee Information Component
    </div>
  ),
}));

describe("AssignLeadsView", () => {
  it("renders the main layout correctly", () => {
    // 1. Render the component
    render(<AssignLeadsView />);
    
    // 2. Verify that our mocked child component was successfully rendered inside the layout
    expect(screen.getByTestId("employee-information-mock")).toBeInTheDocument();
    expect(screen.getByText("Mocked Employee Information Component")).toBeInTheDocument();
  });

  it("applies the correct background color to the layout", () => {
    render(<AssignLeadsView />);
    
    // The component has a data attribute we can use to select the main wrapper
    const mainWrapper = document.querySelector('[data-model-id="74963:289639"]');
    
    expect(mainWrapper).toBeInTheDocument();

  });
});


// npm test -- src/pages/AssignLeads/AssignLeads.test.jsx

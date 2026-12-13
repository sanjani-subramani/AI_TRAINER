import React from "react";
import { render, screen } from "@testing-library/react";
import OperationsSidebarSection from "./OperationsSidebarSection";

describe("OperationsSidebarSection", () => {
  it("renders navigation buttons", () => {
    render(<OperationsSidebarSection />);

    // The sidebar contains icons but doesn't render raw text for 'Operation' according to the cat output 
    // Actually, looking closely, it does have Tooltips or buttons.
    // Let's assert on the buttons being present via Aria Labels
    const appsBtn = screen.getByRole("button", { name: /apps/i });
    expect(appsBtn).toBeInTheDocument();

    const tuneBtn = screen.getByRole("button", { name: /tune/i });
    expect(tuneBtn).toBeInTheDocument();
    
    const contentBtn = screen.getByRole("button", { name: /content/i });
    expect(contentBtn).toBeInTheDocument();
  });
});

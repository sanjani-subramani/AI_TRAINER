import React from "react";
import { render, screen } from "@testing-library/react";
import MemberDetailActivitySection from "./MemberDetailActivitySection";

describe("MemberDetailActivitySection", () => {
  it("renders sections correctly", () => {
    render(<MemberDetailActivitySection />);

    // Check headings
    const detailHeaders = screen.getAllByText(/Member details/i);
    expect(detailHeaders.length).toBeGreaterThan(0);
    
    const activityHeaders = screen.getAllByText(/Activity Logs/i);
    expect(activityHeaders.length).toBeGreaterThan(0);
  });
});

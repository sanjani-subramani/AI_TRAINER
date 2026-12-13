import { render, screen } from "@testing-library/react";
import React from "react";
import { BrowserRouter } from "react-router-dom";
import { MemberView } from "./MemberView";

describe("MemberView Page", () => {
  it("renders both Member Details and Activity Logs sections", () => {
    render(
      <BrowserRouter>
        <MemberView />
      </BrowserRouter>
    );

    expect(screen.getByText("Report")).toBeInTheDocument();
    expect(screen.getByText("Member details")).toBeInTheDocument();
    expect(screen.getByText("Activity Logs")).toBeInTheDocument();
  });
});

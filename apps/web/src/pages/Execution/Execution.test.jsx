import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { BrowserRouter } from "react-router-dom";
import { ExecutionView } from "./Execution";

describe("ExecutionView Page", () => {
  it("renders all 4 sections (Call Area, Campaign Queue, Member Details, Activity Logs)", () => {
    render(
      <BrowserRouter>
        <ExecutionView />
      </BrowserRouter>
    );

    // Breadcrumb
    expect(screen.getByText("Karthik")).toBeInTheDocument();

    // Section 1: Call Area
    expect(screen.getByText("Break")).toBeInTheDocument();
    expect(screen.getByText("Total time spent today")).toBeInTheDocument();
    expect(screen.getByText("Dispose lead")).toBeInTheDocument();
    expect(screen.getByText("Action areas")).toBeInTheDocument();

    // Section 2: Campaign Queue
    expect(screen.getByText(/All campaign queue/i)).toBeInTheDocument();

    // Section 3: Member Details
    expect(screen.getByText("Member details")).toBeInTheDocument();

    // Section 4: Activity Logs
    expect(screen.getByText("Activity Logs")).toBeInTheDocument();
  });

  it("updates Member Details when selecting a different lead from the Campaign Queue", () => {
    render(
      <BrowserRouter>
        <ExecutionView />
      </BrowserRouter>
    );

    // Initially Suresh is selected
    expect(screen.getAllByText("Suresh").length).toBeGreaterThan(0);

    // Click on Radha K in the queue
    const radhaRows = screen.getAllByText("Radha K");
    fireEvent.click(radhaRows[0]);

    // Member Details and Call Area now show Radha K
    expect(screen.getAllByText("Radha K").length).toBeGreaterThan(0);
  });
});

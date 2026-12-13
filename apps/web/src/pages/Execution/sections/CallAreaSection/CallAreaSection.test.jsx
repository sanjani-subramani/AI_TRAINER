import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { CallAreaSection } from "./CallAreaSection";

describe("CallAreaSection (Ticket 8)", () => {
  const mockLead = {
    id: "lead-1",
    customerName: "Arjun M",
    contactNumber: "9876500001",
    campaignName: "Facebook",
    product: "3x30",
  };

  it("renders active caller details, timer, Break button, and action areas", () => {
    render(<CallAreaSection activeLead={mockLead} isCalling={true} />);

    expect(screen.getByText("Arjun M")).toBeInTheDocument();
    expect(screen.getByText("9876500001")).toBeInTheDocument();
    expect(screen.getByText("Break")).toBeInTheDocument();
    expect(screen.getByText("Total time spent today")).toBeInTheDocument();
    expect(screen.getByText("Dispose lead")).toBeInTheDocument();
    expect(screen.getByText("Action areas")).toBeInTheDocument();
    expect(screen.getByText("View Profiles")).toBeInTheDocument();
    expect(screen.getByText("Comments")).toBeInTheDocument();
    expect(screen.getByText("Attachment")).toBeInTheDocument();
    expect(screen.getByText("Call recording")).toBeInTheDocument();
    expect(screen.getByText("Whats app")).toBeInTheDocument();
    expect(screen.getByText("SMS")).toBeInTheDocument();
    expect(screen.getByText("Email")).toBeInTheDocument();
  });

  it("opens in-call controls dialog when clicking the timer button", () => {
    render(<CallAreaSection activeLead={mockLead} isCalling={true} />);

    const callTimerButton = screen.getByText(/00\.05/i);
    fireEvent.click(callTimerButton);
    expect(screen.getByText(/Live Call Controls/i)).toBeInTheDocument();
  });

  it("opens Dispose Lead dialog and submits disposition outcome", () => {
    const handleSubmitOutcome = jest.fn();
    render(<CallAreaSection activeLead={mockLead} onSubmitOutcome={handleSubmitOutcome} />);

    // Click Dispose lead
    fireEvent.click(screen.getByText("Dispose lead"));

    expect(screen.getByText(/Dispose Lead — Arjun/i)).toBeInTheDocument();

    const notesInput = screen.getByPlaceholderText(/Add call discussion notes/i);
    fireEvent.change(notesInput, { target: { value: "Customer agreed to sign up" } });

    fireEvent.click(screen.getByText("Save & Next Lead"));
    expect(handleSubmitOutcome).toHaveBeenCalledWith(
      expect.objectContaining({
        outcome: "CONNECTED_INTERESTED",
        notes: "Customer agreed to sign up",
        leadId: "lead-1",
        proceedToNext: true,
      })
    );
  });

  it("opens Break modal when clicking Break button", () => {
    render(<CallAreaSection activeLead={mockLead} isCalling={true} />);

    fireEvent.click(screen.getByText("Break"));
    expect(screen.getByText("Take a Break")).toBeInTheDocument();
    expect(screen.getByText("Start Break")).toBeInTheDocument();
  });

  it("opens WhatsApp composer modal when clicking WhatsApp action card", () => {
    render(<CallAreaSection activeLead={mockLead} isCalling={true} />);

    fireEvent.click(screen.getByText("Whats app"));
    expect(screen.getByText(/Send WhatsApp Message/i)).toBeInTheDocument();
    expect(screen.getByText("Open in WhatsApp")).toBeInTheDocument();
  });
});

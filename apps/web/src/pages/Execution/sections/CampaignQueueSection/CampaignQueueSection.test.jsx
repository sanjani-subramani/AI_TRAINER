import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { CampaignQueueSection } from "./CampaignQueueSection";
import { MOCK_QUEUE_LEADS } from "./mockQueueData";

describe("CampaignQueueSection (Ticket 9)", () => {
  it("renders queue table header, filter controls, and leads", () => {
    render(<CampaignQueueSection leads={MOCK_QUEUE_LEADS} />);

    expect(screen.getByText(/All campaign queue/i)).toBeInTheDocument();
    expect(screen.getByText("Add leads")).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Search by name/i)).toBeInTheDocument();
    expect(screen.getByText("Arjun M")).toBeInTheDocument();
    expect(screen.getByText("Meera T")).toBeInTheDocument();
  });

  it("filters leads by search text", () => {
    render(<CampaignQueueSection leads={MOCK_QUEUE_LEADS} />);

    const searchInput = screen.getByPlaceholderText(/Search by name/i);
    fireEvent.change(searchInput, { target: { value: "Meera" } });

    expect(screen.getByText("Meera T")).toBeInTheDocument();
    expect(screen.queryByText("Arjun M")).not.toBeInTheDocument();
  });

  it("calls onSelectLead when row or view button is clicked", () => {
    const handleSelectLead = jest.fn();
    render(<CampaignQueueSection leads={MOCK_QUEUE_LEADS} onSelectLead={handleSelectLead} />);

    const viewButtons = screen.getAllByRole("button", { name: /View details for/i });
    fireEvent.click(viewButtons[0]);

    expect(handleSelectLead).toHaveBeenCalledWith(
      expect.objectContaining({ customerName: "Arjun M" })
    );
  });
});

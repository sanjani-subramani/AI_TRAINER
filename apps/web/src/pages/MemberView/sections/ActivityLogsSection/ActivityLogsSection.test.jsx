import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { ActivityLogsSection } from "./ActivityLogsSection";

describe("ActivityLogsSection", () => {
  it("renders Activity Logs section header and date groups", () => {
    render(<ActivityLogsSection />);

    expect(screen.getByText("Activity Logs")).toBeInTheDocument();
    expect(screen.getAllByText("Today").length).toBeGreaterThan(0);
    expect(screen.getByText("Wednesday 03 Dec 2021")).toBeInTheDocument();
    expect(screen.getByText("Monday 01 Dec 2021")).toBeInTheDocument();
  });

  it("renders empty state illustration and buttons for empty group", () => {
    render(<ActivityLogsSection />);

    expect(screen.getByText("No record found")).toBeInTheDocument();
  });

  it("opens comment modal when Add comment button is clicked", () => {
    render(<ActivityLogsSection />);

    const addCommentButtons = screen.getAllByRole("button", { name: /add comment/i });
    fireEvent.click(addCommentButtons[0]);

    expect(screen.getByText("Add Comment")).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/type your comment or note here/i)).toBeInTheDocument();
  });

  it("opens attachment modal when Add attachment button is clicked", () => {
    render(<ActivityLogsSection />);

    const addAttachmentButtons = screen.getAllByRole("button", { name: /add attachment/i });
    fireEvent.click(addAttachmentButtons[0]);

    expect(screen.getByText("Add Attachment")).toBeInTheDocument();
    expect(screen.getByText(/click or drag & drop files to upload/i)).toBeInTheDocument();
  });
});

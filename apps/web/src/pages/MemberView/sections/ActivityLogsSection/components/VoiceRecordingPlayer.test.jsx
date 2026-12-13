import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { VoiceRecordingPlayer } from "./VoiceRecordingPlayer";

describe("VoiceRecordingPlayer", () => {
  it("renders player with timestamp and employee attribution", () => {
    render(
      <VoiceRecordingPlayer
        timestamp="06/21 - 12:07 PM"
        employeeName="Alice"
        employeeId="EMP123"
      />
    );

    expect(screen.getByText("Call: 06/21 - 12:07 PM")).toBeInTheDocument();
    expect(screen.getByText("Alice | EMP123")).toBeInTheDocument();
    expect(screen.getByLabelText("play audio")).toBeInTheDocument();
  });

  it("toggles play and pause on button click", () => {
    render(<VoiceRecordingPlayer />);

    const playButton = screen.getByLabelText("play audio");
    fireEvent.click(playButton);

    expect(screen.getByLabelText("pause audio")).toBeInTheDocument();

    const pauseButton = screen.getByLabelText("pause audio");
    fireEvent.click(pauseButton);

    expect(screen.getByLabelText("play audio")).toBeInTheDocument();
  });

  it("opens options menu when more button is clicked", () => {
    render(<VoiceRecordingPlayer />);

    const moreButton = screen.getByLabelText("more audio options");
    fireEvent.click(moreButton);

    expect(screen.getByText("Download Audio")).toBeInTheDocument();
  });
});

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { PracticeCallPanel } from "./PracticeCallPanel";
import { practiceCallService } from "../../services/trainer/practiceCallService";

jest.mock("../../services/trainer/practiceCallService", () => ({
  practiceCallService: {
    personas: jest.fn(),
    speech: jest.fn(),
    start: jest.fn(),
    say: jest.fn(),
    sayAudio: jest.fn(),
    end: jest.fn(),
    score: jest.fn(),
  },
}));

const lead = { campaignId: 1, leadId: 2, customerName: "Test Customer" };
const turn = (role, text) => ({ role, text });

describe("PracticeCallPanel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    practiceCallService.personas.mockResolvedValue([
      { id: "interested", name: "Interested", summary: "Filled a form", difficulty: "easy", trainee_goal: "Confirm and call back" },
      { id: "busy-callback", name: "Busy", summary: "In a meeting", difficulty: "easy", trainee_goal: "Get a time" },
    ]);
    practiceCallService.speech.mockResolvedValue({ aiOnline: true, serverStt: false });
    practiceCallService.start.mockResolvedValue({
      id: 9, reply: "Hello? Yes, who is this?", replyMs: 120, transcript: [turn("customer", "Hello? Yes, who is this?")],
    });
    practiceCallService.say.mockResolvedValue({
      id: 9, reply: "Okay.", replyMs: 300, ended: false,
      flags: [{ quote: "guaranteed", why: "Never promise returns." }],
      transcript: [turn("customer", "Hello? Yes, who is this?"), turn("agent", "Guaranteed returns"), turn("customer", "Okay.")],
    });
    practiceCallService.end.mockResolvedValue({ id: 9, status: "ended" });
    practiceCallService.score.mockResolvedValue({
      total: 65, disposition: { outcome: "FOLLOW_UP" }, replyTimes: { count: 2, avgMs: 210, maxMs: 300 },
      score: { summary: "Score 65/100.", criteria: [{ key: "compliance", label: "Compliance", max: 20, score: 10, feedback: "Risky" }] },
    });
  });

  it("needs a lead before starting", () => {
    render(<PracticeCallPanel lead={null} />);
    expect(screen.getByTestId("practice-call-start")).toBeDisabled();
  });

  it("runs a typed practice call, then scores it after the disposition", async () => {
    const onStartCall = jest.fn().mockResolvedValue({ id: 33 });
    const onEndCall = jest.fn();
    render(<PracticeCallPanel lead={lead} onStartCall={onStartCall} onEndCall={onEndCall} />);
    fireEvent.click(screen.getByTestId("practice-call-start"));
    expect(await screen.findByText("Busy")).toBeInTheDocument();
    expect(screen.getByText(/browser's speech service/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("practice-begin"));

    expect(await screen.findByText("Hello? Yes, who is this?")).toBeInTheDocument();
    expect(onStartCall).toHaveBeenCalledWith(lead);
    expect(practiceCallService.start).toHaveBeenCalledWith({
      personaId: "interested", language: "en", campaignId: 1, leadId: 2, callRecordId: 33, voiceConsent: false,
    });
    expect(screen.getByText("Hold to talk").closest("button")).toBeDisabled();

    fireEvent.change(screen.getByTestId("practice-input"), { target: { value: "Guaranteed returns" } });
    fireEvent.click(screen.getByTestId("practice-send"));
    expect(await screen.findByTestId("practice-flags")).toHaveTextContent("Never promise returns.");
    expect(practiceCallService.say).toHaveBeenCalledWith(9, "Guaranteed returns");

    fireEvent.click(screen.getByTestId("practice-end"));
    expect(await screen.findByTestId("practice-ended")).toHaveTextContent("Dispose");
    expect(onEndCall).toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("practice-score-button"));
    await waitFor(() => expect(screen.getByTestId("practice-score")).toHaveTextContent("Score 65/100"));
    expect(screen.getByText(/Saved disposition: FOLLOW_UP/)).toBeInTheDocument();
    expect(screen.getByText(/average 0.2 s/)).toBeInTheDocument();
  });
});

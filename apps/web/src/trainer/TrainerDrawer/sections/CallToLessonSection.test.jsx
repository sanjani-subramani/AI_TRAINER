import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CallToLessonSection } from "./CallToLessonSection";
import { WordingCheck } from "./WordingCheck";
import { trainerService } from "../../../services/trainer/trainerService";

jest.mock("../../../services/trainer/trainerService", () => ({
  trainerService: {
    callToLesson: jest.fn(),
    callToLessonDrafts: jest.fn(),
    transcribeRecording: jest.fn(),
    checkWording: jest.fn(),
  },
}));

describe("Call-to-Lesson and the wording check", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    trainerService.callToLessonDrafts.mockResolvedValue([]);
  });

  it("creates drafts from a transcript with the call-record fields", async () => {
    trainerService.callToLesson.mockResolvedValue({
      lessonPath: "drafts/call-to-lesson/c2l-x.md", personaPath: "drafts/call-to-lesson/c2l-x.persona.yaml",
      lessonMd: "---\nid: c2l-x\n---\n# Lesson X\n\nWhat went well", flags: [{ rule: "no-risk", quote: "100% safe" }],
    });
    const onError = jest.fn();
    render(<CallToLessonSection onError={onError} />);
    expect(await screen.findByText("None yet.")).toBeInTheDocument();
    fireEvent.change(screen.getByTestId("c2l-transcript"), { target: { value: "Agent: Hi\nCustomer: Hello" } });
    fireEvent.click(screen.getByTestId("c2l-generate"));
    expect(await screen.findByTestId("c2l-result")).toHaveTextContent("Draft - needs admin approval");
    expect(screen.getByTestId("c2l-result")).toHaveTextContent("“100% safe”");
    expect(trainerService.callToLesson).toHaveBeenCalledWith({
      title: "", transcript: "Agent: Hi\nCustomer: Hello", outcome: "",
      call: { callDirection: "OUTBOUND", callStatus: "COMPLETED" },
    });
    await waitFor(() => expect(trainerService.callToLessonDrafts).toHaveBeenCalledTimes(2));
    expect(onError).not.toHaveBeenCalled();
  });

  it("flags risky wording", async () => {
    trainerService.checkWording.mockResolvedValue({ ok: false, flags: [{ rule: "otp-pin", quote: "OTP", why: "Never ask." }] });
    render(<WordingCheck onError={jest.fn()} />);
    fireEvent.change(screen.getByTestId("wording-input"), { target: { value: "Tell me the OTP" } });
    fireEvent.click(screen.getByTestId("wording-check"));
    expect(await screen.findByTestId("wording-result")).toHaveTextContent("“OTP” - Never ask.");
  });
});

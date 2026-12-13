import { apiClient } from "../api/client";
import { practiceCallService } from "./practiceCallService";

jest.mock("../api/client", () => ({ apiClient: jest.fn() }));

describe("practiceCallService", () => {
  beforeEach(() => apiClient.mockReset().mockResolvedValue({ success: true, data: { id: 7 } }));

  it("starts a practice call on the selected lead", async () => {
    await expect(practiceCallService.start({
      personaId: "interested", language: "ta", campaignId: 1, leadId: 2, callRecordId: 3, voiceConsent: true,
    })).resolves.toEqual({ id: 7 });
    expect(apiClient).toHaveBeenCalledWith("/trainer/practice-calls/start", {
      showLoader: false,
      method: "POST",
      body: JSON.stringify({ personaId: "interested", language: "ta", campaignId: 1, leadId: 2, callRecordId: 3, voiceConsent: true }),
    });
  });

  it("sends typed words as a turn", async () => {
    await practiceCallService.say(7, "Hello");
    expect(apiClient).toHaveBeenCalledWith("/trainer/practice-calls/7/turn", {
      showLoader: false, method: "POST", body: JSON.stringify({ text: "Hello" }),
    });
  });

  it("sends a push-to-talk clip as multipart", async () => {
    await practiceCallService.sayAudio(7, new Blob(["x"], { type: "audio/webm" }));
    const [path, options] = apiClient.mock.calls[0];
    expect(path).toBe("/trainer/practice-calls/7/audio");
    expect(options.body).toBeInstanceOf(FormData);
    expect(options.body.get("audio")).toBeTruthy();
  });

  it("scores the call", async () => {
    await practiceCallService.score(7);
    expect(apiClient).toHaveBeenCalledWith("/trainer/practice-calls/7/score", { method: "POST" });
  });
});

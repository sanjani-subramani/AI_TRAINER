import { apiClient } from "../api/client";
import { trainerService } from "./trainerService";

jest.mock("../api/client", () => ({ apiClient: jest.fn() }));

describe("trainerService", () => {
  beforeEach(() => apiClient.mockReset().mockResolvedValue({ success: true, data: { ok: 1 } }));

  it("checks a task with the typed answer", async () => {
    await expect(trainerService.checkTask("rc-07-history", "Supervisor One 01-01-2026")).resolves.toEqual({ ok: 1 });
    expect(apiClient).toHaveBeenCalledWith("/trainer/tasks/rc-07-history/check", {
      method: "POST", body: JSON.stringify({ answer: "Supervisor One 01-01-2026" }),
    });
  });

  it("submits quiz answers with the confidence", async () => {
    await trainerService.submitQuiz("real-crm-foundation", { a: { choice: 1, confidence: "sure" } });
    expect(apiClient).toHaveBeenCalledWith("/trainer/quizzes/real-crm-foundation/submit", {
      showLoader: false, method: "POST", body: JSON.stringify({ answers: { a: { choice: 1, confidence: "sure" } }, mode: "quiz" }),
    });
  });

  it("asks the trainer with the current route", async () => {
    await trainerService.ask("What is RNR?", "/execution");
    expect(apiClient).toHaveBeenCalledWith("/trainer/ask", {
      method: "POST", body: JSON.stringify({ question: "What is RNR?", route: "/execution", language: "en" }),
    });
  });

  it("polls the coach watch with since and mission", async () => {
    await trainerService.watch({ since: "2026-12-14T10:00:00", missionId: "rc-04-rnr" });
    expect(apiClient.mock.calls[0][0]).toBe("/trainer/watch?since=2026-12-14T10%3A00%3A00&missionId=rc-04-rnr");
  });

  it("asks the tutor with history and route", async () => {
    await trainerService.tutorAsk("And then?", [{ q: "What is RNR?" }], "/execution");
    const [path, opts] = apiClient.mock.calls[0];
    expect(path).toBe("/trainer/tutor/ask");
    expect(JSON.parse(opts.body)).toEqual({ question: "And then?", history: [{ q: "What is RNR?" }], route: "/execution" });
  });

  it("sends voice with consent and reads a trainee report", async () => {
    await trainerService.tutorTranscribe(new Blob(["x"]));
    const form = apiClient.mock.calls[0][1].body;
    expect(form.get("consent")).toBe("true");
    await trainerService.report("trainee1");
    expect(apiClient.mock.calls[1][0]).toBe("/trainer/trainees/trainee1/report");
    await trainerService.report();
    expect(apiClient.mock.calls[2][0]).toBe("/trainer/report");
  });
});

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
      method: "POST", body: JSON.stringify({ answers: { a: { choice: 1, confidence: "sure" } }, mode: "quiz" }),
    });
  });

  it("asks the trainer with the current route", async () => {
    await trainerService.ask("What is RNR?", "/execution");
    expect(apiClient).toHaveBeenCalledWith("/trainer/ask", {
      method: "POST", body: JSON.stringify({ question: "What is RNR?", route: "/execution", language: "en" }),
    });
  });
});

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QuizRunner } from "./QuizRunner";

const QUIZ = {
  id: "q1",
  title: "Practice quiz",
  questions: [
    { id: "a", topic: "lead-lifecycle", q: "First status?", options: ["ACTIVE", "UNALLOCATED"], risky: false },
    { id: "b", topic: "compliance", q: "Ask for OTP?", options: ["Yes", "Never"], risky: true },
  ],
};

describe("QuizRunner", () => {
  it("needs an answer and Sure/Unsure for every question, then shows confident mistakes", async () => {
    const onSubmit = jest.fn().mockResolvedValue({
      score: 1, total: 2, pct: 50, remedial: [{ topic: "compliance", lessonId: "compliance" }],
      results: [
        { id: "a", correct: true, answer: 1, flag: "", explain: "Starts Un-allocated." },
        { id: "b", correct: false, answer: 1, flag: "confident_wrong", explain: "Never ask for an OTP." },
      ],
    });
    render(<QuizRunner quiz={QUIZ} onSubmit={onSubmit} onDone={jest.fn()} onOpenLesson={jest.fn()} />);
    const submit = screen.getByTestId("quiz-submit");
    expect(submit).toBeDisabled();

    fireEvent.click(screen.getByLabelText("UNALLOCATED"));
    fireEvent.click(screen.getByLabelText("Yes"));
    fireEvent.click(screen.getAllByRole("button", { name: "Unsure" })[0]);
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getAllByRole("button", { name: "Sure" })[1]);
    expect(submit).toBeEnabled();

    fireEvent.click(submit);
    await waitFor(() => expect(screen.getByTestId("quiz-result")).toBeInTheDocument());
    expect(onSubmit).toHaveBeenCalledWith(
      { a: { choice: 1, confidence: "unsure" }, b: { choice: 0, confidence: "sure" } }, "quiz",
    );
    expect(screen.getByText("You were sure, but wrong")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "compliance" })).toBeInTheDocument();
  });
});

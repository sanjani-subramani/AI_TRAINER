import { fireEvent, render, screen } from "@testing-library/react";
import { TaskCard } from "./TaskCard";

const base = {
  id: "rc-01-import", order: 1, title: "Import a lead file", goal: "Create a campaign and import.",
  practiceRole: "Supervisor", status: "started", hintCount: 2, hintsUsed: 1, hints: ["Use the practice file."],
  feedback: [{ ok: true, text: "A new campaign exists" }, { ok: false, text: "Your summary does not match" }],
  question: "Imported / duplicates / skipped?", tour: "tour-campaign-create",
};

const handlers = () => ({
  onStart: jest.fn(), onCheck: jest.fn(), onHint: jest.fn(), onTour: jest.fn(), onPractiseAs: jest.fn(),
});

describe("TaskCard", () => {
  it("sends the typed answer with Check, and shows hints and feedback", () => {
    const h = handlers();
    render(<TaskCard task={base} practiceRole="Supervisor" {...h} />);
    expect(screen.getByText("Use the practice file.")).toBeInTheDocument();
    expect(screen.getByText(/Your summary does not match/)).toBeInTheDocument();
    const check = screen.getByTestId("task-check-rc-01-import");
    expect(check).toBeDisabled();
    fireEvent.change(screen.getByTestId("task-answer-rc-01-import"), { target: { value: "5/1/3" } });
    fireEvent.click(check);
    expect(h.onCheck).toHaveBeenCalledWith("rc-01-import", "5/1/3");
    fireEvent.click(screen.getByRole("button", { name: "Show me" }));
    expect(h.onTour).toHaveBeenCalledWith("tour-campaign-create");
  });

  it("offers to switch the practice role when the task needs another one", () => {
    const h = handlers();
    render(<TaskCard task={{ ...base, status: "not_started" }} practiceRole="Telecaller" {...h} />);
    expect(screen.getByText("Practise as Supervisor for this task.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Switch" }));
    expect(h.onPractiseAs).toHaveBeenCalledWith("Supervisor");
    expect(screen.getByTestId("task-check-rc-01-import")).toBeDisabled();
  });
});

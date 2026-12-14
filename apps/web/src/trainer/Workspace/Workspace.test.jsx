import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { trainerService } from "../../services/trainer/trainerService";
import { CoachDock } from "./CoachDock";
import { MissionCard } from "./MissionCard";
import { TrainerLauncher } from "./TrainerLauncher";
import { MasteryBars, ScoreBreakdown } from "./ui";
import { AssessmentView } from "./views/AssessmentView";
import { HomeView } from "./views/HomeView";
import { PaymentExercise } from "./views/PaymentExercise";
import { QuestionRunner } from "./views/QuestionRunner";
import { TutorView, uniqueSources } from "./views/TutorView";

jest.mock("../../services/api/config", () => ({ API_BASE_URL: "" }));
jest.mock("../../services/trainer/trainerService", () => ({
  trainerService: {
    home: jest.fn(), mission: jest.fn(), watch: jest.fn(), tutorAsk: jest.fn(), tutorTranscribe: jest.fn(),
    checkTask: jest.fn(), hint: jest.fn(), submitQuiz: jest.fn(), paymentExercise: jest.fn(), checkPayment: jest.fn(),
    checkWording: jest.fn(), assessment: jest.fn(), overview: jest.fn(), lesson: jest.fn(), teachBack: jest.fn(),
    completeLesson: jest.fn(), diagnostic: jest.fn(), retest: jest.fn(),
  },
}));

beforeAll(() => { Element.prototype.scrollIntoView = jest.fn(); });
beforeEach(() => jest.clearAllMocks());

const MISSION = {
  id: "rc-04-rnr", order: 4, title: "Dispose a lead as RNR", goal: "Dispose a lead as RNR.", route: "/execution",
  practiceRole: "Telecaller", status: "started", hintCount: 2, hintsUsed: 0, hints: [], feedback: [], progress: 50,
  question: "Phone number of the RNR lead",
  steps: [{ text: "Start a call", done: true }, { text: "Dispose it as RNR", done: false }],
};

describe("MissionCard", () => {
  it("offers a one-click role switch when the mission needs another role", () => {
    const onStart = jest.fn();
    render(<MissionCard mission={{ ...MISSION, status: "not_started" }} practiceRole="Supervisor"
      onStart={onStart} onCheck={jest.fn()} onHint={jest.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Start as Telecaller" }));
    expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ id: "rc-04-rnr" }));
  });

  it("shows live step ticks and a success screen after a passing check", async () => {
    const onCheck = jest.fn().mockResolvedValue({ passed: true });
    const { rerender } = render(<MissionCard mission={MISSION} practiceRole="Telecaller" onStart={jest.fn()}
      onCheck={onCheck} onHint={jest.fn()} onNext={jest.fn()} />);
    expect(screen.getByTitle("Done")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    fireEvent.change(screen.getByTestId("task-answer-rc-04-rnr"), { target: { value: "8000030650" } });
    await act(async () => { fireEvent.click(screen.getByTestId("task-check-rc-04-rnr")); });
    expect(onCheck).toHaveBeenCalledWith("rc-04-rnr", "8000030650");
    rerender(<MissionCard mission={{ ...MISSION, status: "passed", progress: 100 }} practiceRole="Telecaller"
      onStart={jest.fn()} onCheck={onCheck} onHint={jest.fn()} onNext={jest.fn()} />);
    expect(screen.getByText("Mission complete!")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next mission" })).toBeInTheDocument();
  });
});

describe("HomeView", () => {
  it("shows one recommended next step, progress and the four features", async () => {
    trainerService.home.mockResolvedValue({
      greeting: "Good morning, Trainee", next: { kind: "assessment", title: "Take the check-up", why: "So I know where to start." },
      progress: { overall: 20, missions: { passed: 1, total: 10 }, lessons: { done: 2, total: 13 }, calls: { avg: 0 } },
      mastery: [{ topic: "lead-lifecycle", label: "Lead status", mastery: 40, answered: 2 }],
    });
    const onNext = jest.fn();
    const onGo = jest.fn();
    render(<HomeView onGo={onGo} onNext={onNext} />);
    expect(await screen.findByText(/Good morning, Trainee/)).toBeInTheDocument();
    fireEvent.click(within(screen.getByTestId("next-step")).getByRole("button", { name: "Let's go" }));
    expect(onNext).toHaveBeenCalledWith(expect.objectContaining({ kind: "assessment" }));
    expect(screen.getByText("1/10")).toBeInTheDocument();
    for (const view of ["tutor", "roleplay", "missions", "assessment"]) {
      expect(screen.getByTestId(`feature-${view}`)).toBeInTheDocument();
    }
    fireEvent.click(screen.getByTestId("feature-tutor"));
    expect(onGo).toHaveBeenCalledWith("tutor");
  });

  it("explains a loading error in plain words with a retry", async () => {
    trainerService.home.mockRejectedValue(new Error("Network Error"));
    render(<HomeView onGo={jest.fn()} onNext={jest.fn()} />);
    expect(await screen.findByText(/Network Error/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });
});

describe("QuestionRunner", () => {
  it("asks one question at a time and gives instant feedback", async () => {
    trainerService.submitQuiz.mockResolvedValue({ results: [{ id: "q1", correct: false, flag: "confident_wrong", explain: "RNR means ringing, no response." }] });
    const onDone = jest.fn();
    render(<QuestionRunner quizId="real-crm-foundation" onDone={onDone} onError={jest.fn()}
      questions={[{ id: "q1", q: "What is RNR?", options: ["Ringing, no response", "Not now"] }]} />);
    expect(screen.getByText("What is RNR?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Not now/ }));
    fireEvent.click(screen.getByRole("button", { name: "Sure" }));
    await act(async () => { fireEvent.click(screen.getByTestId("runner-check")); });
    expect(screen.getByText("Not quite.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    expect(screen.getByTestId("runner-done")).toHaveTextContent("0 / 1 right");
    expect(screen.getByTestId("runner-done")).toHaveTextContent(/confident but wrong/);
  });
});

describe("ScoreBreakdown and MasteryBars", () => {
  it("shows the three dimensions and what to say instead", () => {
    render(<ScoreBreakdown score={{
      total: 45,
      dimensions: [{ key: "communication", label: "Communication", score: 13, max: 30, pct: 43, feedback: "Greet first." }],
      sayInstead: [{ criterion: "compliance", issue: "Threatened the customer", youSaid: "We will take legal action.", tryThis: "I understand. Can we agree a date?" }],
    }} />);
    expect(screen.getByText("Communication")).toBeInTheDocument();
    expect(screen.getByText(/We will take legal action/)).toBeInTheDocument();
    expect(screen.getByText(/Can we agree a date/)).toBeInTheDocument();
  });

  it("lists real CRM topics before practice-example topics", () => {
    render(<MasteryBars topics={[
      { topic: "payments", label: "Payments", pct: 10, practice: true },
      { topic: "lead-lifecycle", label: "Lead status", pct: 50 },
    ]} />);
    const labels = screen.getAllByText(/Payments|Lead status/).map((n) => n.textContent);
    expect(labels[0]).toMatch(/Lead status/);
  });
});

describe("PaymentExercise", () => {
  it("marks each field and explains a wrong customer", async () => {
    trainerService.paymentExercise.mockResolvedValue({
      id: "pay-1", story: "Lakshmi paid ₹2,750 two days ago.", date: "2026-12-12", today: "2026-12-14", attempts: 0, passed: 0,
      customers: [{ id: "PX-1001", name: "Lakshmi Narayan", phone: "90000 11021" }, { id: "PX-1002", name: "Lakshmi Narayanan", phone: "90000 11085" }],
    });
    trainerService.checkPayment.mockResolvedValue({
      passed: false, totals: { attempts: 1, passed: 0 },
      checks: [{ field: "customer", ok: false, text: "Wrong customer: you picked Lakshmi Narayan (PX-1001)." },
        { field: "amount", ok: true, text: "Amount matches the receipt" }, { field: "date", ok: true, text: "Date ok" }],
    });
    render(<PaymentExercise onBack={jest.fn()} />);
    expect(await screen.findByText(/Practice example - needs confirmation/)).toBeInTheDocument();
    const combo = screen.getByLabelText(/Customer/);
    fireEvent.change(combo, { target: { value: "PX-1001" } });
    fireEvent.click(await screen.findByText(/PX-1001/));
    fireEvent.change(screen.getByTestId("payment-amount"), { target: { value: "2750" } });
    fireEvent.change(screen.getByTestId("payment-date"), { target: { value: "2026-12-12" } });
    await act(async () => { fireEvent.click(screen.getByTestId("payment-check")); });
    expect(trainerService.checkPayment).toHaveBeenCalledWith(expect.objectContaining({ customerId: "PX-1001", amount: "2750" }));
    expect(screen.getByTestId("payment-result")).toHaveTextContent("Wrong customer");
    expect(screen.getByText(/0\/1 correct so far/)).toBeInTheDocument();
  });
});

describe("TutorView", () => {
  it("answers in a chat bubble with one chip per source and an engine tag", async () => {
    trainerService.tutorAsk.mockResolvedValue({
      answer: "It clears the assignee and sub-status.", engine: "rules",
      sources: [{ path: "a#1", title: "Lead status › Moves" }, { path: "a#2", title: "Lead status › Other" }],
      suggestions: ["What happens when a lead moves to Un-allocated?", "When does Void become Inactive?"],
    });
    render(<TutorView route="/execution" />);
    fireEvent.change(screen.getByPlaceholderText(/Type a question/), { target: { value: "What happens when a lead moves to Un-allocated?" } });
    await act(async () => { fireEvent.submit(screen.getByPlaceholderText(/Type a question/).closest("form")); });
    expect(await screen.findByTestId("tutor-answer")).toHaveTextContent("clears the assignee");
    expect(screen.getAllByText("Source: Lead status")).toHaveLength(1);
    expect(screen.getByText("Scripted")).toBeInTheDocument();
    // the question just asked is not offered again as a quick reply
    expect(screen.getAllByText("What happens when a lead moves to Un-allocated?")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "When does Void become Inactive?" })).toBeInTheDocument();
  });

  it("dedupes sources by lesson title", () => {
    expect(uniqueSources([{ title: "A › x" }, { title: "A › y" }, { title: "B" }])).toEqual(["A", "B"]);
  });

  it("opens the Compliance Guard wording check", async () => {
    trainerService.checkWording.mockResolvedValue({ ok: false, flags: [{ rule: "guarantee", quote: "guaranteed", why: "Never promise returns." }] });
    render(<TutorView route="/execution" />);
    fireEvent.click(screen.getByTestId("tutor-wording-toggle"));
    fireEvent.change(screen.getByTestId("wording-input"), { target: { value: "You get guaranteed returns" } });
    await act(async () => { fireEvent.click(screen.getByTestId("wording-check")); });
    expect(screen.getByTestId("wording-result")).toHaveTextContent("Never promise returns.");
  });
});

describe("CoachDock", () => {
  it("watches backend activity and narrates it with a verdict", async () => {
    trainerService.mission.mockResolvedValue({ ...MISSION, steps: MISSION.steps });
    trainerService.watch.mockResolvedValue({
      now: "2026-12-14T10:00:00", engine: "rules",
      events: [{ id: "d1", kind: "disposition", verdict: "good", text: "You disposed Bakhshi Singhal as “RNR”." }],
      mission: { ...MISSION, steps: [{ text: "Start a call", done: true }, { text: "Dispose it as RNR", done: true }] },
    });
    render(<CoachDock missionId="rc-04-rnr" practiceRole="Telecaller" route="/execution" side="left"
      onSide={jest.fn()} onExpand={jest.fn()} onClose={jest.fn()} onStartMission={jest.fn()} />);
    expect(screen.getByTestId("coach-dock")).toBeInTheDocument();
    expect(await screen.findByText(/You disposed Bakhshi Singhal/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByTitle("Done").length).toBeGreaterThanOrEqual(2));
  });
});

describe("TrainerLauncher", () => {
  afterEach(() => localStorage.removeItem("trainer.launcher"));

  it("opens on click and with Alt+T", () => {
    const onOpen = jest.fn();
    render(<TrainerLauncher onOpen={onOpen} />);
    fireEvent.click(screen.getByTestId("trainer-fab"));
    fireEvent.keyDown(window, { altKey: true, code: "KeyT", key: "t" });
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it("sits where it was last dragged to, against the side edge", () => {
    localStorage.setItem("trainer.launcher", JSON.stringify({ side: "left", top: 30 }));
    render(<TrainerLauncher onOpen={jest.fn()} />);
    const style = window.getComputedStyle(screen.getByTestId("trainer-fab"));
    expect(style.left).toBe("0px");
    expect(style.top).toBe("30%");
  });
});

describe("Training plan lessons", () => {
  it("lists every lesson, switches language and checks a teach-back", async () => {
    trainerService.assessment.mockResolvedValue({ answered: 3, weak: [], topics: [] });
    trainerService.overview.mockResolvedValue({ lessons: [
      { id: "dispose-flow", title: "Calling and disposing a lead", minutes: 4, done: true },
      { id: "status-moves", title: "Moving leads", minutes: 3, done: false }] });
    trainerService.lesson.mockImplementation(async (id, lang) => ({
      id, topic: "dispose-flow", title: "x", lang, body: lang === "ta" ? "தமிழ் பாடம்" : "English lesson", status: "approved" }));
    trainerService.teachBack.mockResolvedValue({ score: 70, passed: true, feedback: "Good.", covered: ["Dispose lead"],
      missing: ["Save Only"], engine: "rules" });
    render(<AssessmentView onError={jest.fn()} />);
    expect(await screen.findByTestId("all-lessons")).toHaveTextContent("(1/2 read)");
    fireEvent.click(screen.getByTestId("lesson-dispose-flow"));
    expect(await screen.findByText("English lesson")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "தமிழ்" }));
    expect(await screen.findByText("தமிழ் பாடம்")).toBeInTheDocument();
    expect(screen.getByText(/Draft translation/)).toBeInTheDocument();
    expect(trainerService.lesson).toHaveBeenLastCalledWith("dispose-flow", "ta");
    fireEvent.change(screen.getByTestId("teachback-input"), { target: { value: "Click a lead then press Dispose lead and save" } });
    await act(async () => { fireEvent.click(screen.getByTestId("teachback-check")); });
    expect(trainerService.teachBack).toHaveBeenCalledWith("dispose-flow", "Click a lead then press Dispose lead and save", "ta");
    expect(screen.getByTestId("teachback-result")).toHaveTextContent("70/100");
    expect(screen.getByTestId("teachback-result")).toHaveTextContent("Also mention: Save Only");
  });
});

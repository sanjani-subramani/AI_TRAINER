import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { authService } from "../../services/auth/authService";
import { trainerService } from "../../services/trainer/trainerService";
import { TrainerDrawer } from "./TrainerDrawer";

jest.mock("../../services/api/config", () => ({ API_BASE_URL: "" }));
jest.mock("../../services/trainer/trainerService", () => ({
  trainerService: {
    overview: jest.fn(), context: jest.fn(), tasks: jest.fn(), tours: jest.fn(), completeTour: jest.fn(),
    startTask: jest.fn(), checkTask: jest.fn(), hint: jest.fn(), setPracticeRole: jest.fn(),
    trainees: jest.fn(), content: jest.fn(),
  },
}));

const TASK = {
  id: "rc-04-rnr", order: 4, title: "Dispose a lead as RNR", goal: "Dispose a lead as RNR.", route: "/execution",
  practiceRole: "Telecaller", status: "not_started", hintCount: 1, hintsUsed: 0, hints: [], feedback: [],
};

const READINESS = {
  overall: 10, riskAdjusted: 10, lessons: { done: 1, total: 13 }, tasks: { passed: 0, total: 10, items: [] },
  quiz: { pct: 0, topics: [] }, roleplay: { avg: 0, personas: 0 }, gate: [{ item: "All practice tasks passed", ok: false }],
};

const renderAt = (path) => render(<MemoryRouter initialEntries={[path]}><TrainerDrawer /></MemoryRouter>);

describe("TrainerDrawer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    trainerService.overview.mockResolvedValue({
      displayName: "Trainee One", trainingRole: "trainee", practiceRole: "Telecaller",
      practiceRoles: ["Telecaller", "Supervisor", "Admin"], lessons: [], quizzes: [], tours: [], practiceFiles: [],
      readiness: READINESS,
    });
    trainerService.context.mockResolvedValue({ route: "/execution", tasks: [TASK], tours: [{ id: "tour-execution", title: "Working your queue" }] });
    trainerService.tasks.mockResolvedValue({ practiceRole: "Telecaller", tasks: [TASK] });
  });

  afterEach(() => authService.clearToken());

  it("is hidden when nobody is logged in", () => {
    authService.clearToken();
    renderAt("/dashboard");
    expect(screen.queryByTestId("trainer-fab")).toBeNull();
  });

  it("keeps a fresh check result when an older refresh finishes after it", async () => {
    authService.setToken("test-token");
    const started = { ...TASK, status: "started", question: null };
    trainerService.context.mockResolvedValue({ route: "/execution", tasks: [started], tours: [] });
    trainerService.tasks.mockResolvedValue({ practiceRole: "Telecaller", tasks: [started] });
    renderAt("/execution");
    fireEvent.click(screen.getByTestId("trainer-fab"));
    expect(await screen.findByText("Started")).toBeInTheDocument();

    // Reopen the drawer: this refresh is slow and still returns the old "started" state.
    let release;
    const ov = await trainerService.overview.mock.results[0].value;
    trainerService.overview.mockReturnValueOnce(new Promise((resolve) => { release = () => resolve(ov); }));
    fireEvent.click(screen.getByRole("button", { name: "Close the AI Trainer" }));
    fireEvent.click(screen.getByTestId("trainer-fab"));
    await waitFor(() => expect(trainerService.overview).toHaveBeenCalledTimes(2));

    trainerService.checkTask.mockResolvedValue({ ...started, status: "passed", passed: true, message: "Well done" });
    fireEvent.click(await screen.findByTestId("task-check-rc-04-rnr"));
    expect(await screen.findByText("Passed")).toBeInTheDocument();
    release();
    await waitFor(() => expect(trainerService.tasks).toHaveBeenCalledTimes(2));
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByText("Passed")).toBeInTheDocument();
    expect(screen.queryByText("Started")).toBeNull();
  });

  it("opens with the current page's tasks and tours, and starts a task", async () => {
    authService.setToken("test-token");
    trainerService.startTask.mockResolvedValue({ ...TASK, status: "started" });
    renderAt("/execution");
    fireEvent.click(screen.getByTestId("trainer-fab"));
    await waitFor(() => expect(trainerService.context).toHaveBeenCalledWith("/execution"));
    expect(await screen.findByTestId("task-rc-04-rnr")).toBeInTheDocument();
    expect(screen.getByTestId("tour-tour-execution")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Trainees" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await waitFor(() => expect(trainerService.startTask).toHaveBeenCalledWith("rc-04-rnr"));
    expect(await screen.findByText("Started")).toBeInTheDocument();
  });

  it("shows the readiness on the Progress tab", async () => {
    authService.setToken("test-token");
    renderAt("/dashboard");
    fireEvent.click(screen.getByTestId("trainer-fab"));
    await waitFor(() => expect(trainerService.overview).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("tab", { name: "Progress" }));
    expect(await screen.findByTestId("readiness")).toBeInTheDocument();
    expect(screen.getByText("All practice tasks passed")).toBeInTheDocument();
  });
});

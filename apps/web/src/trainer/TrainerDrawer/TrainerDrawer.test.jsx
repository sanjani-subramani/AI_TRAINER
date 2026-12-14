import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { authService } from "../../services/auth/authService";
import { trainerService } from "../../services/trainer/trainerService";
import { coachState } from "../Workspace/missionState";
import { TrainerDrawer } from "./TrainerDrawer";

jest.mock("../../services/api/config", () => ({ API_BASE_URL: "" }));
jest.mock("../../services/trainer/trainerService", () => ({
  trainerService: {
    overview: jest.fn(), home: jest.fn(), tours: jest.fn(), completeTour: jest.fn(), startTask: jest.fn(),
    setPracticeRole: jest.fn(), tasks: jest.fn(), mission: jest.fn(), watch: jest.fn(), checkTask: jest.fn(),
    hint: jest.fn(), tutorAsk: jest.fn(), trainees: jest.fn(), content: jest.fn(),
  },
}));

const HOME = {
  greeting: "Hello, Trainee One", next: { kind: "mission", title: "Mission 4", why: "Next in your path.", missionId: "rc-04-rnr" },
  progress: { overall: 10, missions: { passed: 0, total: 10 }, lessons: { done: 0, total: 13 }, calls: { avg: 0 } }, mastery: [],
};

const renderAt = (path) => render(<MemoryRouter initialEntries={[path]}><TrainerDrawer /></MemoryRouter>);

describe("TrainerDrawer workspace", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    coachState.clear();
    trainerService.overview.mockResolvedValue({
      displayName: "Trainee One", trainingRole: "trainee", practiceRole: "Telecaller",
      practiceRoles: ["Telecaller", "Supervisor", "Admin"], tours: [], practiceFiles: [],
    });
    trainerService.home.mockResolvedValue(HOME);
    trainerService.tours.mockResolvedValue([]);
  });

  afterEach(() => { authService.clearToken(); coachState.clear(); });

  it("is hidden when nobody is logged in", () => {
    authService.clearToken();
    renderAt("/dashboard");
    expect(screen.queryByTestId("trainer-fab")).toBeNull();
  });

  it("opens a large workspace on Home and hides the launcher so it never covers content", async () => {
    authService.setToken("test-token");
    renderAt("/dashboard");
    fireEvent.click(screen.getByTestId("trainer-fab"));
    expect(await screen.findByTestId("trainer-home")).toBeInTheDocument();
    expect(screen.getByTestId("trainer-drawer")).toBeInTheDocument();
    expect(screen.queryByTestId("trainer-fab")).toBeNull();
    expect(screen.getByTestId("practice-role")).toHaveTextContent("Practising as Telecaller");
    // staff-only area is not offered to a trainee
    expect(screen.queryByTestId("nav-staff")).toBeNull();
  });

  it("switches to the small docked coach and back", async () => {
    authService.setToken("test-token");
    trainerService.watch.mockResolvedValue({ now: "2026-12-14T10:00:00", events: [] });
    renderAt("/execution");
    fireEvent.click(screen.getByTestId("trainer-fab"));
    await screen.findByTestId("trainer-home");
    fireEvent.click(screen.getByTestId("dock-coach"));
    expect(await screen.findByTestId("coach-dock")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId("trainer-drawer")).toBeNull());
    fireEvent.click(screen.getByTestId("coach-expand"));
    expect(await screen.findByTestId("trainer-drawer")).toBeInTheDocument();
  });

  it("shows the Trainees & content area to supervisors", async () => {
    authService.setToken("test-token");
    trainerService.overview.mockResolvedValue({
      displayName: "Practice Supervisor", trainingRole: "supervisor", practiceRole: null, practiceRoles: [], tours: [], practiceFiles: [],
    });
    renderAt("/dashboard");
    await act(async () => { fireEvent.click(screen.getByTestId("trainer-fab")); });
    expect(await screen.findByTestId("nav-staff")).toBeInTheDocument();
    expect(screen.queryByTestId("practice-role")).toBeNull();
  });
});

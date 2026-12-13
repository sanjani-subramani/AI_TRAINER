import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import React from "react";
import { BrowserRouter } from "react-router-dom";
import { ExecutionView } from "./Execution";
import { executionService } from "../../services/execution/executionService";

// TRAINING CLONE: the page now loads its queue from the clone backend, so the service is mocked here
// (the real test rendered mockQueueData.js). Practice names only.
// TRAINING CLONE: the AI Trainer practice-call panel has its own tests (src/trainer/PracticeCall).
jest.mock("../../trainer/PracticeCall", () => ({ PracticeCallPanel: () => null }));
// TRAINING CLONE: this page renders many MUI sections; on a busy laptop a test can pass 5 s, so allow 20 s.
jest.setTimeout(20000);

jest.mock("../../services/execution/executionService", () => ({
  executionService: {
    getQueue: jest.fn(),
    getActivity: jest.fn(),
    startCall: jest.fn(),
    endCall: jest.fn(),
    saveDisposition: jest.fn(),
    addMessage: jest.fn(),
    addAttachment: jest.fn(),
  },
}));

const LEADS = [
  {
    id: "1-11", campaignId: 1, leadId: 11, generatedDate: "01-01-2026  10:00:00", contactNumber: "8000000011",
    customerName: "Practice Lead A", campaignName: "Practice Drive", product: "General Inquiry", branch: "MYSURU",
    zone: "Zone 1", subzone: "A1", route: "MYSURU-R1", leadsGeneratedBy: "Sup-KC1", address: "Mysuru",
    emailId: "a@example.com", initiator: "Sup-KC1", wings: "Tele Calling", allocatedPerson: "Trainee One-KC3",
    assignedDate: "02-01-2026", status: "", leadStatus: "ACTIVE", followUpDate: "", remarks: "", lastOutcome: "",
  },
  {
    id: "1-12", campaignId: 1, leadId: 12, generatedDate: "01-01-2026  11:00:00", contactNumber: "8000000012",
    customerName: "Practice Lead B", campaignName: "Practice Drive", product: "General Inquiry", branch: "MYSURU",
    zone: "Zone 1", subzone: "A1", route: "MYSURU-R1", leadsGeneratedBy: "Sup-KC1", address: "Mandya",
    emailId: "b@example.com", initiator: "Sup-KC1", wings: "Tele Calling", allocatedPerson: "Trainee One-KC3",
    assignedDate: "02-01-2026", status: "WARM", leadStatus: "ACTIVE", followUpDate: "", remarks: "", lastOutcome: "",
  },
];

const renderPage = () =>
  render(
    <BrowserRouter>
      <ExecutionView />
    </BrowserRouter>
  );

describe("ExecutionView Page", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    executionService.getQueue.mockResolvedValue({
      campaigns: [{ id: 1, name: "Practice Drive", activeLeads: 2 }],
      leads: LEADS,
      employeeName: "Trainee One",
      employeeCode: "KC3",
    });
    executionService.getActivity.mockResolvedValue({ activities: [], history: [] });
    executionService.startCall.mockResolvedValue({ id: 5, leadId: 12, startTime: "2026-01-02T10:00:00Z" });
    executionService.endCall.mockResolvedValue({ id: 5, leadId: 12, endTime: "2026-01-02T10:01:00Z" });
    executionService.saveDisposition.mockResolvedValue({ substatus: "WARM" });
  });

  it("renders all 4 sections (Call Area, Campaign Queue, Member Details, Activity Logs)", async () => {
    renderPage();

    // Breadcrumb shows the logged-in employee from the queue
    expect(await screen.findByText("Trainee One")).toBeInTheDocument();

    // Section 1: Call Area
    expect(screen.getByText("Break")).toBeInTheDocument();
    expect(screen.getByText("Total time spent today")).toBeInTheDocument();
    expect(screen.getByText("Dispose lead")).toBeInTheDocument();
    expect(screen.getByText("Action areas")).toBeInTheDocument();

    // Section 2: Campaign Queue
    expect(screen.getByText(/All campaign queue/i)).toBeInTheDocument();

    // Section 3: Member Details
    expect(screen.getByText("Member details")).toBeInTheDocument();

    // Section 4: Activity Logs
    expect(screen.getByText("Activity Logs")).toBeInTheDocument();
  });

  it("selecting a lead from the queue starts a simulated call and updates the details", async () => {
    renderPage();

    await waitFor(() => expect(screen.getAllByText("Practice Lead A").length).toBeGreaterThan(0));

    fireEvent.click(screen.getAllByText("Practice Lead B")[0]);

    await waitFor(() =>
      expect(executionService.startCall).toHaveBeenCalledWith({ campaignId: 1, leadId: 12 })
    );
    expect(screen.getAllByText("Practice Lead B").length).toBeGreaterThan(0);
  });

  it("saves a disposition through the backend", async () => {
    renderPage();
    await waitFor(() => expect(screen.getAllByText("Practice Lead A").length).toBeGreaterThan(0));

    fireEvent.click(screen.getByText("Dispose lead"));
    fireEvent.click(screen.getByText("Save Only"));

    await waitFor(() =>
      expect(executionService.saveDisposition).toHaveBeenCalledWith(
        expect.objectContaining({ campaignId: 1, leadId: 11, outcome: "CONNECTED_INTERESTED", interestLevel: "WARM" })
      )
    );
  });

  it("shows the Compliance Guard warning when the saved remark is risky (TRAINING CLONE)", async () => {
    executionService.saveDisposition.mockResolvedValueOnce({
      substatus: "WARM", compliance: { checked: true, flags: [{ rule: "no-risk", quote: "100% safe", why: "Never say it." }] },
    });
    renderPage();
    await waitFor(() => expect(screen.getAllByText("Practice Lead A").length).toBeGreaterThan(0));
    fireEvent.click(screen.getByText("Dispose lead"));
    fireEvent.click(screen.getByText("Save Only"));
    expect(await screen.findByTestId("compliance-warning")).toHaveTextContent("“100% safe” - Never say it.");
  });
});

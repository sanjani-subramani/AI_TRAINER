import { toActivityGroups } from "./activityMapper";

describe("activityMapper (training clone)", () => {
  const now = new Date("2026-01-10T12:00:00");

  it("returns the empty Today card when there is nothing", () => {
    expect(toActivityGroups({ activities: [], history: [] }, now)).toEqual([
      { id: "today-empty", dateTitle: "Today", isEmpty: true },
    ]);
  });

  it("groups activities and history by day, newest first", () => {
    const groups = toActivityGroups(
      {
        activities: [
          {
            type: "DISPOSITION", outcome: "RNR", outcomeLabel: "RNR (Ring No Response)", substatus: "RNR",
            createdAt: "2026-01-10T06:00:00Z", createdBy: "KC3", createdByName: "Trainee One",
          },
          { type: "WHATSAPP", text: "Hello", simulated: true, createdAt: "2026-01-09T06:00:00Z", createdBy: "KC3" },
        ],
        history: [
          {
            reason: "Initial Assignment", oldStatus: "UNALLOCATED", newStatus: "ACTIVE", toEmployee: "Trainee One (KC3)",
            assignedByName: "Practice Supervisor (KC2)", assignedAt: "2026-01-08T06:00:00Z",
          },
        ],
      },
      now
    );
    expect(groups.map((g) => g.dateTitle)).toEqual(["Today", "Yesterday", "Thursday 08 Jan 2026"]);
    expect(groups[0].items[0]).toMatchObject({ kind: "comm", channel: "call" });
    expect(groups[0].items[0].message).toContain("sub-status RNR");
    expect(groups[1].items[0].message).toBe("[Simulated, not sent] Hello");
    expect(groups[2].items[0]).toMatchObject({
      kind: "audit", employeeName: "Practice Supervisor", employeeId: "KC2",
      changes: ["Initial Assignment", "Status changed from UNALLOCATED to ACTIVE", "Assigned to Trainee One (KC3)"],
    });
  });
});

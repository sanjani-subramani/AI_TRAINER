import { getPageBreadcrumbTrail, ROUTES } from "./constants";

describe("getPageBreadcrumbTrail for employee work assignment", () => {
  it("includes Member Entry when arriving with a personalInfoSnapshot (came from the create-member flow)", () => {
    const trail = getPageBreadcrumbTrail(ROUTES.employeeWorkAssignment, {
      personalInfoSnapshot: { name: "Test User" },
    });

    expect(trail.map((crumb) => crumb.label)).toEqual([
      "Dashboard",
      "Employee information",
      "Member Entry",
      "Add Employee Information",
    ]);
  });

  it("omits Member Entry when arriving without a personalInfoSnapshot (selected an existing member from Add Employee)", () => {
    const trail = getPageBreadcrumbTrail(ROUTES.employeeWorkAssignment, {
      memberId: "M1",
      isNewEmployee: false,
    });

    expect(trail.map((crumb) => crumb.label)).toEqual([
      "Dashboard",
      "Employee information",
      "Add Employee Information",
    ]);
  });

  it("omits Member Entry when there is no location state at all", () => {
    const trail = getPageBreadcrumbTrail(ROUTES.employeeWorkAssignment, undefined);

    expect(trail.map((crumb) => crumb.label)).toEqual([
      "Dashboard",
      "Employee information",
      "Add Employee Information",
    ]);
  });
});

describe("getPageBreadcrumbTrail for campaign lead lists", () => {
  it("shows the campaign instead of 'All Campaigns' when opened for one campaign", () => {
    const trail = getPageBreadcrumbTrail(ROUTES.campaignsListAll, { campaignId: 61, campaignName: "CRM6419" });

    expect(trail.map((crumb) => crumb.label)).toEqual(["Dashboard", "CRM6419", "All Leads"]);
    expect(trail[1].selectCampaign).toEqual({ name: "CRM6419", id: 61 });
  });

  it("labels the status list for one campaign", () => {
    const trail = getPageBreadcrumbTrail(ROUTES.campaignsListActive, { campaignId: 61, campaignName: "CRM6419" });

    expect(trail.map((crumb) => crumb.label)).toEqual(["Dashboard", "CRM6419", "Active Leads"]);
  });

  it("keeps the generic trail without a campaign", () => {
    const trail = getPageBreadcrumbTrail(ROUTES.campaignsListAll, undefined);

    expect(trail.map((crumb) => crumb.label)).toEqual(["Dashboard", "All Campaigns"]);
  });
});

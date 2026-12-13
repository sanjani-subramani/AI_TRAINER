jest.mock("../../../../services/campaign/campaignService", () => ({
  campaignService: {
    getAllCampaigns: jest.fn(),
    getDashboardList: jest.fn(),
    getDashboardStats: jest.fn(),
    updateLeadStatus: jest.fn(),
  },
}));

jest.mock("../../../../utils/permissionUtils", () => ({
  hasPermission: jest.fn(() => true),
}));

import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { campaignService } from "../../../../services/campaign/campaignService";
import { dashboardStore } from "../../../../stores/dashboardStore";
import { DashboardContentAreaSection } from "./DashboardContentAreaSection";

const renderSection = (props = {}) =>
  render(
    <MemoryRouter>
      <DashboardContentAreaSection {...props} />
    </MemoryRouter>,
  );

describe("DashboardContentAreaSection bottom list", () => {
  beforeEach(() => {
    campaignService.getAllCampaigns.mockResolvedValue([]);
    campaignService.getDashboardStats.mockResolvedValue(null);
    dashboardStore.setSelectedCard("All");
  });

  afterEach(() => {
    jest.clearAllMocks();
    dashboardStore.resetToAllCampaigns();
  });

  it("shows the campaign list for All campaigns", async () => {
    dashboardStore.setSelectedCampaign("All campaign", null);
    campaignService.getDashboardList.mockResolvedValue({
      content: [{ "Campaign Name": "Facebook", "Campaign ID": 61, All: 3, Unallocated: 3 }],
      totalElements: 1,
      totalPages: 1,
    });

    renderSection();

    expect(await screen.findByText("Facebook")).toBeInTheDocument();
    expect(screen.getByText("All campaign list")).toBeInTheDocument();
    expect(screen.getByText("Campaign Name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /View all campaigns/i })).toBeInTheDocument();
  });

  it("shows an allocation view when a specific campaign is selected", async () => {
    dashboardStore.setSelectedCampaign("Facebook", 61);
    campaignService.getDashboardList.mockResolvedValue({
      content: [{ "Allocation List": "Unallocated lead", "Employee ID": null, All: 3, "Unallocated Lead": 3 }],
      totalElements: 1,
      totalPages: 1,
    });
    const onOpenCampaignDetails = jest.fn();

    renderSection({ onOpenCampaignDetails });

    expect(await screen.findByText("Unallocated lead")).toBeInTheDocument();
    expect(screen.getByText("Facebook – Lead allocation")).toBeInTheDocument();
    expect(screen.queryByText("All campaign list")).not.toBeInTheDocument();
    expect(screen.getByText("Allocated to")).toBeInTheDocument();
    expect(screen.queryByText("Campaign Name")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Allocate/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /View campaign details/i }));
    expect(onOpenCampaignDetails).toHaveBeenCalledWith(61);
  });

  it("shows an empty message instead of 'Add new campaign' for a campaign with no leads", async () => {
    dashboardStore.setSelectedCampaign("Facebook", 61);
    campaignService.getDashboardList.mockResolvedValue({ content: [], totalElements: 0, totalPages: 0 });

    renderSection();

    expect(await screen.findByText("No leads for this campaign in the selected period.")).toBeInTheDocument();
    expect(screen.queryByText("Add new campaign")).not.toBeInTheDocument();
  });
});

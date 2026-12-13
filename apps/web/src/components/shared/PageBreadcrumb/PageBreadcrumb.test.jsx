import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { dashboardStore } from "../../../stores/dashboardStore";
import { ROUTES } from "../../../utils/constants";
import { PageBreadcrumb } from "./PageBreadcrumb";

const renderAt = (pathname, state) =>
  render(
    <MemoryRouter initialEntries={[{ pathname, state }]}>
      <Routes>
        <Route path="*" element={<PageBreadcrumb />} />
      </Routes>
    </MemoryRouter>,
  );

describe("PageBreadcrumb on campaign lead lists", () => {
  afterEach(() => dashboardStore.resetToAllCampaigns());

  it("shows the campaign name and selects that campaign when clicked", () => {
    renderAt(ROUTES.campaignsListAll, { campaignId: 61, campaignName: "CRM6419" });

    expect(screen.queryByText("All Campaigns")).not.toBeInTheDocument();
    expect(screen.getByText("All Leads")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "CRM6419" }));

    expect(dashboardStore.getState().selectedCampaignName).toBe("CRM6419");
    expect(dashboardStore.getState().selectedCampaignId).toBe(61);
  });

  it("resets to all campaigns when Dashboard is clicked", () => {
    dashboardStore.setSelectedCampaign("CRM6419", 61);
    renderAt(ROUTES.campaignsListActive, { campaignId: 61, campaignName: "CRM6419" });

    fireEvent.click(screen.getByRole("link", { name: "Dashboard" }));

    expect(dashboardStore.getState().selectedCampaignName).toBe("All campaign");
  });
});

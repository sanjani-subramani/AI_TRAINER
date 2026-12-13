import { dashboardStore } from "./dashboardStore";

describe("dashboardStore", () => {
  afterEach(() => {
    dashboardStore.clear();
  });

  it("should have correct default state", () => {
    const state = dashboardStore.getState();
    expect(state.selectedCampaignName).toBe("All campaign");
    expect(state.selectedCampaignId).toBeNull();
    expect(state.selectedCard).toBe("All");
    expect(state.currentPage).toBe(1);
    expect(state.calendar).toBeNull();
  });

  it("should correctly set selectedCampaignId", () => {
    dashboardStore.setSelectedCampaignId("cam-123");
    expect(dashboardStore.getState().selectedCampaignId).toBe("cam-123");
  });

  it("should set selectedCampaignId to null if passed null/undefined", () => {
    dashboardStore.setSelectedCampaignId(undefined);
    expect(dashboardStore.getState().selectedCampaignId).toBeNull();
  });

  it("should correctly set selectedCampaignName", () => {
    dashboardStore.setSelectedCampaignName("Test Campaign");
    expect(dashboardStore.getState().selectedCampaignName).toBe("Test Campaign");
  });

  it("should handle partial updates via individual setters", () => {
    dashboardStore.setCurrentPage(2);
    dashboardStore.setSelectedCard("Active");
    const state = dashboardStore.getState();
    expect(state.currentPage).toBe(2);
    expect(state.selectedCard).toBe("Active");
    // Ensure others are preserved
    expect(state.selectedCampaignName).toBe("All campaign");
  });
});

const getDefaultAppliedDateRange = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return {
    startDate: `${year}-${month}-01`,
    endDate: `${year}-${month}-${day}`,
    preset: "This Month till day",
  };
};

const createDefaultState = () => ({
  selectedCampaignName: "All campaign",
  selectedCampaignId: null,
  selectedCard: "All",
  currentPage: 1,
  calendar: null,
  appliedDateRange: getDefaultAppliedDateRange(),
});

let dashboardState = createDefaultState();
const listeners = new Set();

const emit = () => {
  listeners.forEach((listener) => listener());
};

export const dashboardStore = {
  getState() {
    return dashboardState;
  },
  getSelectedCampaignName() {
    return dashboardState.selectedCampaignName;
  },
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  setSelectedCampaign(selectedCampaignName, selectedCampaignId = null) {
    const nextId = selectedCampaignId ?? null;
    if (
      dashboardState.selectedCampaignName === selectedCampaignName
      && dashboardState.selectedCampaignId === nextId
    ) {
      return;
    }
    dashboardState.selectedCampaignName = selectedCampaignName;
    dashboardState.selectedCampaignId = nextId;
    emit();
  },
  setSelectedCampaignName(selectedCampaignName) {
    this.setSelectedCampaign(selectedCampaignName, dashboardState.selectedCampaignId);
  },
  setSelectedCampaignId(selectedCampaignId) {
    this.setSelectedCampaign(dashboardState.selectedCampaignName, selectedCampaignId);
  },
  resetToAllCampaigns() {
    this.setSelectedCampaign("All campaign", null);
  },
  setSelectedCard(selectedCard) {
    dashboardState.selectedCard = selectedCard;
  },
  setCurrentPage(currentPage) {
    dashboardState.currentPage = currentPage;
  },
  setCalendar(calendar) {
    dashboardState.calendar = calendar;
  },
  setAppliedDateRange(appliedDateRange) {
    dashboardState.appliedDateRange = appliedDateRange;
  },
  clear() {
    dashboardState = createDefaultState();
    emit();
  },
};

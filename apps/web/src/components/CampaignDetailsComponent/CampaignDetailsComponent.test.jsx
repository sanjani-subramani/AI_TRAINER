import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { CampaignDetailsComponent } from "./CampaignDetailsComponent";
import { userStore } from "../../stores/userStore";
import { campaignService } from "../../services/campaign/campaignService";
import { fileService } from "../../services/file/fileService";

jest.mock("../../services/campaign/campaignService", () => ({
  campaignService: {
    getCampaign: jest.fn(),
  },
}));

jest.mock("../../services/file/fileService", () => ({
  fileService: {
    getSignedUrl: jest.fn().mockResolvedValue("https://example.com/logo.png"),
  },
}));

describe("CampaignDetailsComponent - Permissions", () => {
  const mockCampaign = {
    id: "camp-123",
    name: "Facebook",
    category: "01",
    priority: "HIGH",
    campaignDate: "19-09-2026",
    logoUrl: "logos/facebook.png",
  };

  beforeEach(() => {
    userStore.clear();
    campaignService.getCampaign.mockResolvedValue(mockCampaign);
  });

  afterEach(() => {
    userStore.clear();
  });

  it("renders Edit button enabled when user has campaign-edit permission", async () => {
    userStore.setProfile({ role: "ADMIN", userName: "admin" });
    userStore.setPermissions(["*"]);

    const handleEdit = jest.fn();
    render(
      <CampaignDetailsComponent
        campaignId="camp-123"
        onClose={jest.fn()}
        onEdit={handleEdit}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Facebook")).toBeInTheDocument();
    });

    const editButton = screen.getByRole("button", { name: /^edit$/i });
    expect(editButton).toBeInTheDocument();
    expect(editButton).not.toBeDisabled();

    fireEvent.click(editButton);
    expect(handleEdit).toHaveBeenCalledWith("camp-123");
  });

  it("disables Edit button when user lacks campaign-edit permission (e.g. CRM Supervisor)", async () => {
    userStore.setProfile({ role: "CRM Supervisor", userName: "supervisor1" });
    userStore.setPermissions(["campaign-view", "campaign-add"]);

    const handleEdit = jest.fn();
    render(
      <CampaignDetailsComponent
        campaignId="camp-123"
        onClose={jest.fn()}
        onEdit={handleEdit}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Facebook")).toBeInTheDocument();
    });

    const editButton = screen.getByRole("button", { name: /^edit$/i });
    expect(editButton).toBeInTheDocument();
    expect(editButton).toBeDisabled();

    fireEvent.click(editButton);
    expect(handleEdit).not.toHaveBeenCalled();
  });
});

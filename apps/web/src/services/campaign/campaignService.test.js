jest.mock("../api/client", () => ({
  apiClient: jest.fn(),
}));

jest.mock("../file/fileService", () => ({
  fileService: {
    uploadFile: jest.fn(),
  },
}));

import { apiClient } from "../api/client";
import { campaignService } from "./campaignService";

const readBlob = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsText(blob);
});

describe("campaignService multipart requests", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("sends campaign metadata as the JSON request part required by the backend", async () => {
    apiClient.mockResolvedValue({
      data: { id: 42, name: "Sprint campaign" },
    });
    const leadFile = new File(["name,phone"], "leads.csv", { type: "text/csv" });

    await campaignService.createCampaign({
      name: "  Sprint campaign  ",
      category: "  Test  ",
      priority: "HIGH",
      campaignDate: "23-07-2026",
      logoUrl: "",
    }, leadFile);

    const [path, options] = apiClient.mock.calls[0];
    const campaignPart = options.body.get("campaign");

    expect(path).toBe("/api/v1/campaigns/create");
    expect(options.method).toBe("POST");
    expect([...options.body.keys()]).toEqual(["campaign", "file"]);
    expect(campaignPart.type).toBe("application/json");
    expect(JSON.parse(await readBlob(campaignPart))).toEqual({
      name: "Sprint campaign",
      category: "Test",
      priority: "HIGH",
      campaignDate: "23-07-2026",
    });
    expect(options.body.get("file")).toBe(leadFile);
  });
});

jest.mock("../api/client", () => ({
  apiClient: jest.fn(),
}));

jest.mock("../file/fileService", () => ({
  fileService: {
    uploadFile: jest.fn(),
  },
}));

import { apiClient } from "../api/client";
import { endpoints } from "../api/endpoints";
import { companyService } from "./companyService";

describe("companyService company config", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("loads the company config with a GET to the get endpoint", async () => {
    apiClient.mockResolvedValue({ data: { companyId: "c-1" } });

    await expect(companyService.getCompanyConfig()).resolves.toEqual({ companyId: "c-1" });

    expect(apiClient).toHaveBeenCalledWith(endpoints.companyConfigs);
  });

  it("saves the company config with a POST to the save endpoint", async () => {
    apiClient.mockResolvedValue({ data: { companyId: "c-1", companyName: "KCPL" } });

    await companyService.saveCompanyConfig({ companyId: "c-1", companyName: "KCPL", cinNumber: "  " });

    expect(apiClient).toHaveBeenCalledTimes(1);
    const [url, options] = apiClient.mock.calls[0];
    expect(url).toBe(endpoints.companyConfigSave);
    expect(url).toMatch(/\/company-configs\/save$/);
    expect(options.method).toBe("POST");
    const body = JSON.parse(options.body);
    expect(body.companyId).toBe("c-1");
    expect(body.companyName).toBe("KCPL");
    expect(body.cinNumber).toBeNull();
  });

  it("rejects saving without a company id", async () => {
    await expect(companyService.saveCompanyConfig({ companyName: "KCPL" })).rejects.toThrow(
      "Company ID is required",
    );
    expect(apiClient).not.toHaveBeenCalled();
  });
});

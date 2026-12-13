jest.mock("./config", () => ({
  API_BASE_URL: "https://backend.example",
  buildApiUrl: (path) => `https://backend.example${path}`,
}));

const mockRequest = jest.fn();

jest.mock("./axios.interceptor", () => ({
  __esModule: true,
  BACKEND_IAP_SESSION_REQUIRED_EVENT: "backend-iap-session-required",
  default: {
    request: (...args) => mockRequest(...args),
  },
}));

jest.mock("../../stores/spinnerStore", () => ({
  spinnerStore: {
    show: jest.fn(),
    hide: jest.fn(),
  },
}));

import { apiClient, BACKEND_IAP_SESSION_REQUIRED_EVENT } from "./client";
import { spinnerStore } from "../../stores/spinnerStore";

describe("apiClient", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("routes requests through the axios interceptor instance", async () => {
    mockRequest.mockResolvedValue({
      status: 200,
      data: { success: true, data: { id: 1 } },
    });

    const payload = await apiClient("/api/v1/campaigns", {
      method: "POST",
      body: JSON.stringify({ name: "Test" }),
    });

    expect(mockRequest).toHaveBeenCalledWith({
      url: "/api/v1/campaigns",
      method: "POST",
      data: JSON.stringify({ name: "Test" }),
      headers: undefined,
    });
    expect(payload).toEqual({ success: true, data: { id: 1 } });
    expect(spinnerStore.show).toHaveBeenCalled();
    expect(spinnerStore.hide).toHaveBeenCalled();
  });

  it("skips the global loader when showLoader is false", async () => {
    mockRequest.mockResolvedValue({
      status: 200,
      data: { data: "ok" },
    });

    await apiClient("/api/v1/files/signed-url", { showLoader: false });

    expect(spinnerStore.show).not.toHaveBeenCalled();
    expect(spinnerStore.hide).not.toHaveBeenCalled();
  });

  it("re-exports the IAP session event name for App listeners", () => {
    expect(BACKEND_IAP_SESSION_REQUIRED_EVENT).toBe("backend-iap-session-required");
  });

  it("surfaces interceptor session-expired errors unchanged", async () => {
    mockRequest.mockRejectedValue(
      new Error("Your secure backend session has expired. Sign in to the backend, then retry."),
    );

    await expect(apiClient("/api/v1/campaigns")).rejects.toThrow(
      "Your secure backend session has expired",
    );
  });
});

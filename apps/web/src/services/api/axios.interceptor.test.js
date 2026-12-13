const mockGetToken = jest.fn(() => null);
const mockLogout = jest.fn();

jest.mock("../auth/authService", () => ({
  authService: {
    getToken: (...args) => mockGetToken(...args),
    logout: (...args) => mockLogout(...args),
  },
}));

jest.mock("./config", () => ({
  API_BASE_URL: "https://backend.example",
}));

describe("axios interceptor auth behavior", () => {
  let api;
  let BACKEND_IAP_SESSION_REQUIRED_EVENT;
  let requestHandler;
  let responseErrorHandler;

  beforeEach(() => {
    jest.resetModules();
    mockGetToken.mockReset();
    mockLogout.mockReset();
    mockGetToken.mockReturnValue(null);
  });

  const loadInterceptor = async () => {
    const mod = await import("./axios.interceptor.js");
    api = mod.default;
    BACKEND_IAP_SESSION_REQUIRED_EVENT = mod.BACKEND_IAP_SESSION_REQUIRED_EVENT;

    const requestHandlers = api.interceptors.request.handlers.filter(Boolean);
    const responseHandlers = api.interceptors.response.handlers.filter(Boolean);
    requestHandler = requestHandlers[requestHandlers.length - 1].fulfilled;
    responseErrorHandler = responseHandlers[responseHandlers.length - 1].rejected;
  };

  it("attaches the Bearer token from authService on each request", async () => {
    mockGetToken.mockReturnValue("crm-access-token");
    await loadInterceptor();

    const config = await requestHandler({
      headers: {},
      data: { hello: "world" },
    });

    expect(config.headers.Authorization).toBe("Bearer crm-access-token");
    expect(config.headers["X-Requested-With"]).toBe("XMLHttpRequest");
  });

  it("removes Content-Type for FormData so multipart boundary can be set", async () => {
    await loadInterceptor();

    const config = await requestHandler({
      headers: { "Content-Type": "application/json" },
      data: new FormData(),
    });

    expect(config.headers["Content-Type"]).toBeUndefined();
  });

  it("clears auth and notifies the app on 401 responses", async () => {
    mockGetToken.mockReturnValue("stale-token");
    await loadInterceptor();

    const sessionRequired = jest.fn();
    window.addEventListener(BACKEND_IAP_SESSION_REQUIRED_EVENT, sessionRequired);

    await expect(
      responseErrorHandler({
        response: { status: 401 },
        config: {},
      }),
    ).rejects.toThrow("Your secure backend session has expired");

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(sessionRequired).toHaveBeenCalledWith(
      expect.objectContaining({
        detail: {
          loginUrl: "https://backend.example",
        },
      }),
    );

    window.removeEventListener(BACKEND_IAP_SESSION_REQUIRED_EVENT, sessionRequired);
  });

  it("does not clear auth when no token is stored", async () => {
    mockGetToken.mockReturnValue(null);
    await loadInterceptor();

    await expect(
      responseErrorHandler({
        response: { status: 401 },
        config: {},
      }),
    ).rejects.toThrow("Your secure backend session has expired");

    expect(mockLogout).not.toHaveBeenCalled();
  });
});

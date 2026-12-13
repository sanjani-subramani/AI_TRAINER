const TOKEN_KEY = "auth.token";
const PROFILE_KEY = "auth.profile";

const createAuthServiceTestHarness = ({
  persistedToken = null,
  persistedProfile = null,
  loginResponse = { token: "server-token", role: "ADMIN" },
} = {}) => {
  jest.resetModules();

  const storageGet = jest.fn((key) => {
    if (key === TOKEN_KEY) {
      return persistedToken;
    }

    if (key === PROFILE_KEY) {
      return persistedProfile;
    }

    return null;
  });

  const storageSet = jest.fn();
  const storageRemove = jest.fn();
  const apiClient = jest.fn().mockResolvedValue(loginResponse);

  const setAuthenticated = jest.fn();
  const clearAuthStore = jest.fn();

  const setProfile = jest.fn();
  const setPermissions = jest.fn();
  const clearUserStore = jest.fn();

  jest.doMock("../storage/localStorage", () => ({
    storage: {
      get: storageGet,
      set: storageSet,
      remove: storageRemove,
    },
  }));

  jest.doMock("../api/client", () => ({
    apiClient,
  }));

  jest.doMock("../../stores/authStore", () => ({
    authStore: {
      setAuthenticated,
      clear: clearAuthStore,
    },
  }));

  jest.doMock("../../stores/userStore", () => ({
    userStore: {
      setProfile,
      setPermissions,
      clear: clearUserStore,
    },
  }));

  const { endpoints } = require("../api/endpoints");
  const { authService } = require("./authService");

  return {
    authService,
    endpoints,
    storageGet,
    storageSet,
    storageRemove,
    apiClient,
    setAuthenticated,
    clearAuthStore,
    setProfile,
    clearUserStore,
  };
};

describe("authService", () => {
  afterEach(() => {
    jest.clearAllMocks();
    jest.dontMock("../storage/localStorage");
    jest.dontMock("../api/client");
    jest.dontMock("../../stores/authStore");
    jest.dontMock("../../stores/userStore");
  });

  it("hydrates stores from persisted token/profile on module load (lifecycle)", () => {
    const profile = { userName: "persisted-user", role: "AGENT" };

    const { setAuthenticated, setProfile } = createAuthServiceTestHarness({
      persistedToken: "persisted-token",
      persistedProfile: profile,
    });

    expect(setAuthenticated).toHaveBeenCalledWith("persisted-token");
    expect(setProfile).toHaveBeenCalledWith(profile);
  });

  it("does not hydrate stores when no persisted auth exists", () => {
    const { setAuthenticated, setProfile } = createAuthServiceTestHarness();

    expect(setAuthenticated).not.toHaveBeenCalled();
    expect(setProfile).not.toHaveBeenCalled();
  });

  it("calls login api and persists token/profile", async () => {
    const { authService, endpoints, apiClient, storageSet, setAuthenticated, setProfile } =
      createAuthServiceTestHarness({
        loginResponse: { token: "live-token", role: "ADMIN" },
      });

    const response = await authService.login("qa.user", "s3cret");

    expect(apiClient).toHaveBeenCalledWith(endpoints.login, {
      method: "POST",
      body: JSON.stringify({ userName: "qa.user", password: "s3cret" }),
    });
    expect(storageSet).toHaveBeenCalledWith(TOKEN_KEY, "live-token");
    expect(storageSet).toHaveBeenCalledWith(PROFILE_KEY, {
      userName: "qa.user",
      role: "ADMIN",
    });
    expect(setAuthenticated).toHaveBeenCalledWith("live-token");
    expect(setProfile).toHaveBeenCalledWith({
      userName: "qa.user",
      role: "ADMIN",
    });
    expect(response).toEqual({ token: "live-token", role: "ADMIN" });
  });

  it("clears storage and stores on logout", () => {
    const { authService, storageRemove, clearAuthStore, clearUserStore } =
      createAuthServiceTestHarness();

    authService.logout();

    expect(storageRemove).toHaveBeenCalledWith(TOKEN_KEY);
    expect(storageRemove).toHaveBeenCalledWith(PROFILE_KEY);
    expect(clearAuthStore).toHaveBeenCalledTimes(1);
    expect(clearUserStore).toHaveBeenCalledTimes(1);
  });
});

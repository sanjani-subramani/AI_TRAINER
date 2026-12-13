import { storage } from "../storage/localStorage";
import { apiClient } from "../api/client";
import { endpoints } from "../api/endpoints";
import { authStore } from "../../stores/authStore";
import { userStore } from "../../stores/userStore";
import { USER_ROLES } from "../../utils/constants";

const AUTH_TOKEN_KEY = "auth.token";
const AUTH_PROFILE_KEY = "auth.profile";
const AUTH_PERMISSIONS_KEY = "auth.permissions";

export const authService = {
  isAuthenticated() {
    return Boolean(storage.get(AUTH_TOKEN_KEY));
  },
  getToken() {
    return storage.get(AUTH_TOKEN_KEY);
  },
  setToken(token) {
    storage.set(AUTH_TOKEN_KEY, token);
  },
  clearToken() {
    storage.remove(AUTH_TOKEN_KEY);
  },
  getProfile() {
    return storage.get(AUTH_PROFILE_KEY);
  },
  setProfile(profile) {
    storage.set(AUTH_PROFILE_KEY, profile);
  },
  clearProfile() {
    storage.remove(AUTH_PROFILE_KEY);
  },
  getPermissions() {
    return storage.get(AUTH_PERMISSIONS_KEY) || [];
  },
  setPermissions(permissions) {
    storage.set(AUTH_PERMISSIONS_KEY, Array.isArray(permissions) ? permissions : []);
  },
  clearPermissions() {
    storage.remove(AUTH_PERMISSIONS_KEY);
  },
  async login(userName, password) {
    if ((userName === "mahi" && password === "kcpl") || (userName === "dialer" && password === "dialer")) {
      const profile = { userName, role: USER_ROLES.DIALER };
      const token = `mock-user-token-${userName}`;
      const permissions = ["execution-view", "execution-call", "execution-disposition", "execution-reschedule", "execution-nextlead", "callhistory-view"];
      this.setToken(token);
      this.setProfile(profile);
      this.setPermissions(permissions);
      authStore.setAuthenticated(token);
      userStore.setProfile(profile);
      userStore.setPermissions(permissions);
      return { token, role: USER_ROLES.DIALER, userName, permissions };
    }

    try {
      const response = await apiClient(endpoints.login, {
        method: "POST",
        body: JSON.stringify({ userName, password }),
      });

      const { token, role, permissions } = response;
      const profile = { userName, role };
      const permList = Array.isArray(permissions) ? permissions : [];

      this.setToken(token);
      this.setProfile(profile);
      this.setPermissions(permList);
      authStore.setAuthenticated(token);
      userStore.setProfile(profile);
      userStore.setPermissions(permList);

      return response;
    } catch (err) {
      if (userName === "admin" && password === "admin") {
        const profile = { userName: "admin", role: USER_ROLES.SUPERVISOR };
        const token = "mock-admin-token";
        const permissions = ["*"];
        this.setToken(token);
        this.setProfile(profile);
        this.setPermissions(permissions);
        authStore.setAuthenticated(token);
        userStore.setProfile(profile);
        userStore.setPermissions(permissions);
        return { token, role: USER_ROLES.SUPERVISOR, userName: "admin", permissions };
      }
      if ((userName === "mahi" && password === "kcpl") || (userName === "dialer" && password === "dialer")) {
        const profile = { userName, role: USER_ROLES.DIALER };
        const token = `mock-user-token-${userName}`;
        const permissions = ["execution-view", "execution-call", "execution-disposition", "execution-reschedule", "execution-nextlead", "callhistory-view"];
        this.setToken(token);
        this.setProfile(profile);
        this.setPermissions(permissions);
        authStore.setAuthenticated(token);
        userStore.setProfile(profile);
        userStore.setPermissions(permissions);
        return { token, role: USER_ROLES.DIALER, userName, permissions };
      }
      throw err;
    }
  },
  async forgotPassword(userName) {
    return apiClient(`${endpoints.forgotPassword}?UserName=${encodeURIComponent(userName)}`, {
      method: "POST",
    });
  },
  async confirmEmail(emailUniqueCode) {
    return apiClient(`${endpoints.emailConfirmation}?emailUniqueCode=${encodeURIComponent(emailUniqueCode)}`, {
      method: "GET",
    });
  },
  async resetPassword(userName, password) {
    return apiClient(endpoints.resetPassword, {
      method: "POST",
      body: JSON.stringify({ userName, password }),
    });
  },
  logout() {
    this.clearToken();
    this.clearProfile();
    this.clearPermissions();
    authStore.clear();
    userStore.clear();
  },
};

const persistedToken = authService.getToken();
if (persistedToken) {
  authStore.setAuthenticated(persistedToken);
}

const persistedProfile = authService.getProfile();
if (persistedProfile) {
  userStore.setProfile(persistedProfile);
}

const persistedPermissions = authService.getPermissions();
if (persistedPermissions && persistedPermissions.length > 0) {
  userStore.setPermissions(persistedPermissions);
}

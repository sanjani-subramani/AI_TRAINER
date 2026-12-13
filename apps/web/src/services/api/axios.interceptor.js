import axios from "axios";
import { authService } from "../auth/authService";
import { API_BASE_URL } from "./config";
import { viewSandbox } from "../trainer/viewSandbox";

export const BACKEND_IAP_SESSION_REQUIRED_EVENT = "backend-iap-session-required";

// TRAINING CLONE: Google IAP is not used, so a 401 only means the training login expired.
const SESSION_EXPIRED_MESSAGE = "Your session has expired. Please log in again.";
const IAP_SESSION_HANDLING_ENABLED = false;

const notifyBackendIapSessionRequired = () => {
  if (!IAP_SESSION_HANDLING_ENABLED) {
    return;
  }
  const token = authService.getToken();
  if (token?.startsWith("mock-") || typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent(BACKEND_IAP_SESSION_REQUIRED_EVENT, {
      detail: {
        loginUrl: API_BASE_URL || window.location.origin,
      },
    }),
  );
};

const clearLocalAuth = () => {
  const token = authService.getToken();
  if (!token || token.startsWith("mock-")) {
    return;
  }

  authService.logout();
};

const api = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 60000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = authService.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    config.headers["X-Requested-With"] = "XMLHttpRequest";

    // TRAINING CLONE: supervisor viewing a trainee's practice data (read-only).
    const viewing = viewSandbox.get();
    if (viewing?.sandbox) {
      config.headers["X-Training-Sandbox"] = viewing.sandbox;
    }

    // Let the browser set multipart boundary for FormData uploads.
    if (config.data instanceof FormData && config.headers) {
      if (typeof config.headers.delete === "function") {
        config.headers.delete("Content-Type");
      } else {
        delete config.headers["Content-Type"];
      }
    }

    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      notifyBackendIapSessionRequired();
      clearLocalAuth();
      return Promise.reject(new Error(SESSION_EXPIRED_MESSAGE));
    }

    return Promise.reject(error);
  },
);

export default api;

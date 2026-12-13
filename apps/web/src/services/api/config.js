/**
 * API base URL for HTTP requests.
 *
 * Development: leave empty — Vite dev-server proxies /api, /page, /actuator and /ai to the local backend.
 * Production: set VITE_API_BASE_URL to the live server origin (e.g. https://api.example.com).
 */
const normalizeBaseUrl = (baseUrl) => baseUrl.replace(/\/$/, "");

const getEnvBaseUrl = () => {
  try {
    if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_BASE_URL) {
      return import.meta.env.VITE_API_BASE_URL;
    }
  } catch (e) {
    // Fallback for environments where import.meta is unsupported
  }
  if (typeof process !== "undefined" && process.env && process.env.VITE_API_BASE_URL) {
    return process.env.VITE_API_BASE_URL;
  }
  return "";
};

export const API_BASE_URL = normalizeBaseUrl(getEnvBaseUrl());

export const buildApiUrl = (path) => {
  if (!path.startsWith("/")) {
    throw new Error(`API path must start with "/": ${path}`);
  }

  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
};

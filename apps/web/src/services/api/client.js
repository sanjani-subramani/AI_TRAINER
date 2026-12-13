import axios from "axios";
import api, { BACKEND_IAP_SESSION_REQUIRED_EVENT } from "./axios.interceptor";
import { spinnerStore } from "../../stores/spinnerStore";

export { BACKEND_IAP_SESSION_REQUIRED_EVENT };

const parseApiError = (payload, status) => {
  if (payload?.error?.message) {
    return payload.error.message;
  }

  if (payload?.message) {
    return payload.message;
  }

  if (typeof payload === "string" && payload) {
    return payload;
  }

  return `Failed to load`;
};

/**
 * Shared API client. Keeps the existing (path, options) call shape used by services
 * while routing requests through the axios interceptor instance.
 */
export const apiClient = async (path, options = {}) => {
  const { showLoader = true, method = "GET", body, headers, ...rest } = options;
  const shouldShowLoader = showLoader !== false;

  if (shouldShowLoader) {
    spinnerStore.show();
  }

  try {
    let response;
    try {
      response = await api.request({
        url: path,
        method,
        data: body,
        headers: headers || undefined,
        ...rest,
      });
    } catch (error) {
      // Interceptor already converted 401 into a plain Error with a clear message.
      if (!axios.isAxiosError(error)) {
        throw error;
      }

      if (!error.response) {
        throw new Error("Network connection failed. Please check your internet connection.");
      }

      const apiError = new Error(parseApiError(error.response.data, error.response.status));
      apiError.status = error.response.status;
      apiError.code = error.response.data?.error?.code;
      throw apiError;
    }

    const payload = response.data ?? {};

    if (payload?.success === false) {
      const apiError = new Error(parseApiError(payload, response.status));
      apiError.status = response.status;
      apiError.code = payload.error?.code;
      throw apiError;
    }

    return payload;
  } finally {
    if (shouldShowLoader) {
      spinnerStore.hide();
    }
  }
};

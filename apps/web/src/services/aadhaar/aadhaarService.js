import { apiClient } from "../api/client";
import { endpoints } from "../api/endpoints";
import { mapAadhaarMetadataToForm, splitAadhaarAddress } from "./mapAadhaarMetadataToForm";

export { mapAadhaarMetadataToForm, splitAadhaarAddress };

export const aadhaarService = {
  async extractAadhaarMetadata(file, { phoneNumber } = {}) {
    const formData = new FormData();
    formData.append("file", file);
    if (phoneNumber) {
      formData.append("phoneNumber", phoneNumber);
    }

    const response = await apiClient(endpoints.extractAadhaarMetadata, {
      method: "POST",
      body: formData,
      showLoader: false,
    });

    if (response?.error) {
      throw new Error(response.error.message || "Failed to verify Aadhaar. Please try again.");
    }

    return response?.data && typeof response.data === "object" ? response.data : response;
  },
};

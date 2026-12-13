import { apiClient } from "../api/client";
import { endpoints } from "../api/endpoints";

export const pincodeService = {
  async lookup(pincode) {
    const digits = String(pincode ?? "").trim();
    if (digits.length !== 6) {
      return null;
    }

    const response = await apiClient(endpoints.pincodeLookup(digits), { showLoader: false });

    return {
      city: response?.city ?? "",
      district: response?.districtName ?? "",
      state: response?.stateName ?? "",
    };
  },
};

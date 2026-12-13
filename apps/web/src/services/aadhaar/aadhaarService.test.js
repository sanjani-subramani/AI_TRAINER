jest.mock("../api/client", () => ({
  apiClient: jest.fn(),
}));

import { apiClient } from "../api/client";
import { aadhaarService } from "./aadhaarService";
import { mapAadhaarMetadataToForm } from "./mapAadhaarMetadataToForm";

describe("aadhaarService", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("posts the Aadhaar file to the extract-metadata endpoint without the global loader", async () => {
    const file = new File(["aadhaar"], "aadhaar.png", { type: "image/png" });
    apiClient.mockResolvedValue({ aadhaar_number: "123412341234", name: "Priya" });

    const result = await aadhaarService.extractAadhaarMetadata(file, {
      phoneNumber: "9876543210",
    });

    expect(apiClient).toHaveBeenCalledWith("/api/v1/ai/extract-metadata/aadhaar", {
      method: "POST",
      body: expect.any(FormData),
      showLoader: false,
    });
    const formData = apiClient.mock.calls[0][1].body;
    expect(formData.get("file")).toBe(file);
    expect(formData.get("phoneNumber")).toBe("9876543210");
    expect(result).toEqual({ aadhaar_number: "123412341234", name: "Priya" });
  });

  it("maps OCR metadata onto employment entry fields", () => {
    expect(
      mapAadhaarMetadataToForm({
        aadhaar_number: "1234 1234 1234",
        name: "Priya",
        gender: "female",
        date_of_birth: "17/02/1994",
        relationship_type: "d/o",
        relation_name: "Lakshmi",
        address: "12 Main Road",
        pincode: "560001",
      })
    ).toMatchObject({
      aadhaarNumber: "123412341234",
      name: "PRIYA",
      title: "",
      gender: "Female",
      dateOfBirth: "17/02/1994",
      relationPrefix: "",
      relationName: "LAKSHMI",
      address: "12 Main Road",
      pincode: "560001",
    });
  });
});

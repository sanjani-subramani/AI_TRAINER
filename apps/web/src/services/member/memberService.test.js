jest.mock("../api/client", () => ({
  apiClient: jest.fn(),
}));

import { apiClient } from "../api/client";
import { memberService } from "./memberService";

describe("memberService", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("returns an empty list when the phone number is blank", async () => {
    await expect(memberService.searchByPhoneNumber("   ")).resolves.toEqual([]);
    expect(apiClient).not.toHaveBeenCalled();
  });

  it("searches members by phone number and unique-ifies duplicate member ids", async () => {
    apiClient.mockResolvedValue({
      data: [
        { memberId: "M1", name: "First", phoneNumber: "9876500002" },
        { memberId: "M1", name: "First", phoneNumber: "9876500002" },
        { memberId: "M2", name: "Second", phoneNumber: "9876500002" },
      ],
      totalNoOfData: 3,
    });

    const members = await memberService.searchByPhoneNumber("9876500002");

    expect(apiClient).toHaveBeenCalledWith("/api/v1/members/list", {
      method: "POST",
      body: JSON.stringify({
        pagination: {
          pageNumber: 0,
          recordsPerPage: 100,
          status: "ON",
        },
        searchCriteriaList: [
          {
            filterKey: "phoneNumber",
            operation: "CONTAINS",
            value: "9876500002",
          },
        ],
      }),
    });
    expect(members).toEqual([
      { memberId: "M1", name: "First", phoneNumber: "9876500002", memberPosition: "" },
      { memberId: "M2", name: "Second", phoneNumber: "9876500002", memberPosition: "" },
    ]);
  });

  it("reads nested ApiResponse page data when present", async () => {
    apiClient.mockResolvedValue({
      success: true,
      data: {
        data: [{ memberId: "M9", name: "Nested", phoneNumber: "9000000000" }],
        totalNoOfData: 1,
      },
    });

    await expect(memberService.searchByPhoneNumber("9000000000")).resolves.toEqual([
      { memberId: "M9", name: "Nested", phoneNumber: "9000000000", memberPosition: "" },
    ]);
  });

  it("pre-creates a member with a 10-digit phone number", async () => {
    apiClient.mockResolvedValue({ memberId: "pre-1", phoneNumber: "9876543210" });

    await expect(memberService.preCreate("9876543210")).resolves.toEqual({
      memberId: "pre-1",
      phoneNumber: "9876543210",
      memberAccount: null,
    });
    expect(apiClient).toHaveBeenCalledWith("/api/v1/members/pre-create", {
      method: "POST",
      body: JSON.stringify({ phoneNumber: "9876543210" }),
    });
  });

  it("does not call pre-create when the phone number is not 10 digits", async () => {
    await expect(memberService.preCreate("123")).rejects.toThrow("Phone number must be exactly 10 digits");
    expect(apiClient).not.toHaveBeenCalled();
  });

  it("treats validate-aadhaar SUCCESS as available", async () => {
    apiClient.mockResolvedValue({ status: "SUCCESS" });

    await expect(
      memberService.validateAadhaar("9876543210", "123412341234", "pre-1"),
    ).resolves.toEqual({
      success: true,
      phoneNumber: "",
      memberId: "",
      message: "",
    });
    expect(apiClient).toHaveBeenCalledWith(
      "/api/v1/members/validate-aadhaar/9876543210/123412341234/pre-1",
      {
        method: "GET",
        validateStatus: expect.any(Function),
      },
    );
  });

  it("treats validate-aadhaar FAILED as already linked", async () => {
    apiClient.mockResolvedValue({
      status: "FAILED",
      phoneNumber: "9000000000",
      memberId: "other-1",
      message: "Aadhaar number is already linked with different phone number",
    });

    await expect(
      memberService.validateAadhaar("9876543210", "1234 1234 1234", "pre-1"),
    ).resolves.toEqual({
      success: false,
      phoneNumber: "9000000000",
      memberId: "other-1",
      message: "Aadhaar number is already linked with different phone number",
    });
  });

  it("returns null when getMemberById is called without a member id", async () => {
    await expect(memberService.getMemberById("  ")).resolves.toBeNull();
    expect(apiClient).not.toHaveBeenCalled();
  });

  it("loads personal information by member id", async () => {
    apiClient.mockResolvedValue({
      data: [
        {
          memberId: "MEM-12",
          name: "Ramesh Kumar",
          phoneNumber: "9876543210",
          salutation: "Mr",
          aadhaarNumber: "123412341234",
          panNumber: "ABCDE1234F",
          email: "ramesh@mykcpl.com",
          occupation: "Employee",
          ctc: 500000,
          gender: "Male",
          dob: "1990-01-22T00:00:00Z",
          baseBranch: "Bangalore",
        },
      ],
      totalNoOfData: 1,
    });

    await expect(memberService.getMemberById("MEM-12")).resolves.toEqual({
      memberId: "MEM-12",
      name: "Ramesh Kumar",
      phoneNumber: "9876543210",
      memberPosition: "",
      salutation: "Mr",
      aadhaarNumber: "123412341234",
      panNumber: "ABCDE1234F",
      email: "ramesh@mykcpl.com",
      occupation: "Employee",
      annualIncome: 500000,
      gender: "Male",
      dateOfBirth: "22/01/1990",
      baseBranch: "Bangalore",
      address: "",
    });
    expect(apiClient).toHaveBeenCalledWith("/api/v1/members/list", {
      method: "POST",
      showLoader: false,
      body: JSON.stringify({
        pagination: {
          pageNumber: 0,
          recordsPerPage: 1,
          status: "ON",
        },
        searchCriteriaList: [
          {
            filterKey: "memberId",
            operation: "EQUAL",
            value: "MEM-12",
          },
        ],
      }),
    });
  });

  it("maps additional addresses and Business occupation details from the full member detail payload", async () => {
    apiClient.mockResolvedValue({
      data: {
        id: "MEM-13",
        phoneNumber: "9876543210",
        individualMemberAccount: {
          name: "Business Owner",
          address: [
            { type: "Permanent", doorNo: "1", address: "Main St", city: "City", pincode: 600001, country: "India" },
            { type: "Office", doorNo: "2", address: "Office St", city: "Town", pincode: 600002, country: "India" },
          ],
          occupation: {
            type: "Business",
            annualIncome: 900000,
            businessDetails: {
              firm: "Acme Traders",
              nature: "Retail",
              turnOver: 500000,
              gstNumber: "29ABCDE1234F2Z5",
              document: [{ type: "GST certificate" }],
            },
          },
        },
      },
    });

    const info = await memberService.getMemberPersonalInfo("MEM-13");

    expect(info.occupationType).toBe("Business");
    expect(info.additionalAddresses).toEqual([
      { type: "Office", doorNo: "2", address: "Office St", landmark: "", city: "Town", pincode: "600002", district: "", state: "", country: "India" },
    ]);
    expect(info.businessDetails).toEqual({
      firm: "Acme Traders",
      nature: "Retail",
      turnOver: 500000,
      gstNumber: "29ABCDE1234F2Z5",
      documentType: "GST certificate",
    });
    expect(info.employmentDetails).toBeNull();
  });

  it("updates a member via POST /members/update keeping the member id in the payload", async () => {
    apiClient.mockResolvedValue({ id: "M1" });

    const result = await memberService.updateMember("M1", { phoneNumber: "9876500005", type: "Individual" });

    expect(apiClient).toHaveBeenCalledWith("/api/v1/members/update", {
      method: "POST",
      body: JSON.stringify({ phoneNumber: "9876500005", type: "Individual", id: "M1" }),
    });
    expect(result).toEqual({ memberId: "M1" });
  });
});

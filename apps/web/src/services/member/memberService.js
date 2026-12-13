import { apiClient } from "../api/client";
import { endpoints } from "../api/endpoints";
import { buildSearchDTO, createSearchCriterion } from "../api/search";

const extractMemberRows = (payload) => {
  if (Array.isArray(payload?.data?.data)) {
    return payload.data.data;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  return [];
};

const uniqueMembersById = (members) => {
  const seen = new Set();

  return members.filter((member) => {
    const memberId = member?.memberId;
    if (!memberId || seen.has(memberId)) {
      return false;
    }

    seen.add(memberId);
    return true;
  });
};

const formatDateOfBirth = (value) => {
  if (!value) {
    return "";
  }

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const [year, month, day] = value.slice(0, 10).split("-");
    return `${day}/${month}/${year}`;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
};

const mapMember = (member) => ({
  memberId: member.memberId ?? "",
  name: member.name ?? "",
  phoneNumber: member.phoneNumber ?? "",
  memberPosition: member.memberPosition ?? "",
});

const mapMemberPersonalInfo = (member) => ({
  ...mapMember(member),
  salutation: member.salutation ?? "",
  aadhaarNumber: member.aadhaarNumber ?? "",
  panNumber: member.panNumber ?? "",
  email: member.email ?? "",
  occupation: member.occupation ?? "",
  annualIncome: member.ctc ?? member.annualIncome ?? "",
  gender: member.gender ?? "",
  dateOfBirth: formatDateOfBirth(member.dob ?? member.dateOfBirth),
  baseBranch: member.baseBranch ?? "",
  address: member.address ?? "",
});

const findMemberDocumentNumber = (individualMemberAccount, docType) => {
  const document = individualMemberAccount?.document?.find((doc) => doc?.type === docType);
  return document?.number ?? "";
};

const findMemberDocumentLocation = (individualMemberAccount, docType) => {
  const document = individualMemberAccount?.document?.find((doc) => doc?.type === docType);
  // backend may return either 'location' or 'fileUrl' — handle both
  return document?.location || document?.fileUrl || "";
};

const pickPrimaryAddress = (addressList) => {
  if (!Array.isArray(addressList) || addressList.length === 0) {
    return null;
  }
  const upperType = (type) => String(type ?? "").toUpperCase();
  return (
    addressList.find((item) => upperType(item?.type) === "PERMANENT") ??
    addressList.find((item) => upperType(item?.type) === "RESIDENTIAL") ??
    addressList.find((item) => upperType(item?.type) === "CURRENT") ??
    addressList[0]
  );
};

const mapAddressDetails = (address) => ({
  doorNo: address.doorNo ? String(address.doorNo) : "",
  address: address.address ? String(address.address) : "",
  landmark: address.landmark ? String(address.landmark) : "",
  city: address.city ? String(address.city) : "",
  pincode: address.pincode != null ? String(address.pincode) : "",
  district: address.district ? String(address.district) : "",
  state: address.state ? String(address.state) : "",
  country: address.country ? String(address.country) : "",
});

const formatAddress = (address) => {
  if (!address) {
    return "";
  }
  const line = [address.doorNo, address.address, address.landmark, address.city, address.district, address.state]
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .join(", ");
  return address.pincode ? `${line}${line ? " - " : ""}${address.pincode}` : line;
};

// Maps the real MemberDTO returned by GET /api/v1/members/{id} (fields nested under
// individualMemberAccount, aadhaar/PAN numbers stored in the document[] list) —
// distinct from mapMemberPersonalInfo, which maps the flatter /members/list search projection.
const mapMemberDetailToPersonalInfo = (member) => {
  const individual = member?.individualMemberAccount ?? {};
  const addressList = Array.isArray(individual.address) ? individual.address : [];
  const primaryAddr = pickPrimaryAddress(addressList);
  const occ = individual.occupation ?? {};
  const empDetails = occ.employeeDetails ?? {};
  const bizDetails = occ.businessDetails ?? {};
  const otherDetails = occ.otherDetails ?? {};

  return {
    memberId: member?.id ?? "",
    phoneNumber: member?.phoneNumber ?? "",
    salutation: individual.salutation ?? "",
    name: individual.name ?? "",
    gender: individual.gender ?? "",
    relationPrefix: individual.relation ?? "",
    relationName: individual.relationName ?? "",
    dob: individual.dob ?? "",
    dateOfBirth: formatDateOfBirth(individual.dob),
    baseBranch: individual.baseBranch ?? "",
    email: individual.email ?? "",
    altPhoneNumber: Array.isArray(individual.altPhoneNumber)
      ? individual.altPhoneNumber[0] ?? ""
      : individual.altPhoneNumber ?? "",
    occupation: occ.type ?? "",
    annualIncome: occ.annualIncome ?? "",
    aadhaarNumber: findMemberDocumentNumber(individual, "AADHAR"),
    aadhaarFileUrl: findMemberDocumentLocation(individual, "AADHAR"),
    panNumber: findMemberDocumentNumber(individual, "PAN"),
    panFileUrl: findMemberDocumentLocation(individual, "PAN"),
    profilePhotoUrl: findMemberDocumentLocation(individual, "PHOTO"),
    signatureUrl: findMemberDocumentLocation(individual, "SIGNATURE"),
    otherDocuments: (individual.document || [])
      .filter((doc) => doc?.type && !["AADHAR", "PAN", "PHOTO", "SIGNATURE"].includes(doc.type))
      .map((doc) => ({ type: doc.type, location: doc.location || doc.fileUrl || "" })),
    address: formatAddress(primaryAddr),
    addressDetails: primaryAddr ? { ...mapAddressDetails(primaryAddr), type: primaryAddr.type ?? "Permanent" } : null,
    additionalAddresses: addressList
      .filter((addr) => addr !== primaryAddr && addr?.type)
      .map((addr) => ({ type: addr.type, ...mapAddressDetails(addr) })),
    occupationType: occ.type ?? "",
    employmentDetails:
      empDetails && Object.keys(empDetails).length > 0
        ? {
            employmentType: empDetails.type ?? "",
            companyOrDepartment: empDetails.compOrDept ?? "",
            designation: empDetails.designation ?? "",
            ctc: empDetails.ctc ?? "",
            netSalary: empDetails.netSalary ?? "",
          }
        : null,
    businessDetails:
      bizDetails && Object.keys(bizDetails).length > 0
        ? {
            firm: bizDetails.firm ?? "",
            nature: bizDetails.nature ?? "",
            turnOver: bizDetails.turnOver ?? "",
            gstNumber: bizDetails.gstNumber ?? "",
            documentType: (bizDetails.document || [])[0]?.type ?? "",
          }
        : null,
    otherOccupationDetails:
      otherDetails && Object.keys(otherDetails).length > 0
        ? {
            occupation: otherDetails.occupation ?? "",
            nature: otherDetails.nature ?? "",
            turnOver: otherDetails.turnOver ?? "",
            documentType: (otherDetails.document || [])[0]?.type ?? "",
          }
        : null,
  };
};

export const toTenDigitPhone = (phoneNumber) => String(phoneNumber ?? "").replace(/\D/g, "").slice(-10);

export { mapMemberDetailToPersonalInfo };

const unwrapMemberPayload = (payload) => {
  if (payload?.data && typeof payload.data === "object" && !Array.isArray(payload.data)) {
    return payload.data;
  }

  return payload ?? {};
};

export const memberService = {
  async searchByPhoneNumber(phoneNumber) {
    const trimmedPhone = String(phoneNumber ?? "").trim();
    if (!trimmedPhone) {
      return [];
    }

    const response = await apiClient(endpoints.membersList, {
      method: "POST",
      body: JSON.stringify(
        buildSearchDTO({
          page: 0,
          size: 100,
          criteria: [createSearchCriterion("phoneNumber", "CONTAINS", trimmedPhone)],
        }),
      ),
    });

    return uniqueMembersById(extractMemberRows(response)).map(mapMember);
  },

  async getMemberById(memberId) {
    const trimmedMemberId = String(memberId ?? "").trim();
    if (!trimmedMemberId) {
      return null;
    }

    const response = await apiClient(endpoints.membersList, {
      method: "POST",
      showLoader: false,
      body: JSON.stringify(
        buildSearchDTO({
          page: 0,
          size: 1,
          criteria: [createSearchCriterion("memberId", "EQUAL", trimmedMemberId)],
        }),
      ),
    });

    const rows = uniqueMembersById(extractMemberRows(response)).map(mapMemberPersonalInfo);
    return rows[0] ?? null;
  },

  async getMemberFullDetails(memberId) {
    const trimmedMemberId = String(memberId ?? "").trim();
    if (!trimmedMemberId) {
      return null;
    }
    const response = await apiClient(endpoints.memberById(trimmedMemberId), {
      method: "GET",
    });
    return unwrapMemberPayload(response);
  },

  async getMemberPersonalInfo(memberId) {
    const member = await this.getMemberFullDetails(memberId);
    return member && Object.keys(member).length > 0 ? mapMemberDetailToPersonalInfo(member) : null;
  },

  async preCreate(phoneNumber) {
    const digits = toTenDigitPhone(phoneNumber);
    if (digits.length !== 10) {
      throw new Error("Phone number must be exactly 10 digits");
    }

    const response = await apiClient(endpoints.membersPreCreate, {
      method: "POST",
      body: JSON.stringify({ phoneNumber: digits }),
    });
    const payload = unwrapMemberPayload(response);

    return {
      memberId: payload.memberId ?? payload.id ?? "",
      phoneNumber: payload.phoneNumber ?? digits,
      memberAccount: payload.memberAccount ?? null,
    };
  },

  async createMember(memberPayload) {
    const response = await apiClient(endpoints.membersCreate, {
      method: "POST",
      body: JSON.stringify(memberPayload),
    });
    const payload = unwrapMemberPayload(response);

    return {
      memberId: payload.memberId ?? payload.id ?? "",
    };
  },

  async updateMember(memberId, memberPayload) {
    const trimmedMemberId = String(memberId ?? "").trim();
    if (!trimmedMemberId) {
      throw new Error("Member ID is required to update a member.");
    }

    // POST /members/update is the backend's update route. PUT /members/update is matched as
    // PUT /members/{memberId} with memberId "update", which overwrites the payload id and makes the
    // member's own Aadhaar look like a duplicate.
    const response = await apiClient(endpoints.membersUpdate(), {
      method: "POST",
      body: JSON.stringify({ ...memberPayload, id: memberPayload?.id ?? trimmedMemberId }),
    });
    const payload = unwrapMemberPayload(response);

    return {
      memberId: payload.memberId ?? payload.id ?? trimmedMemberId,
    };
  },

  async validateAadhaar(phoneNumber, aadhaarNumber, memberId) {
    const digits = toTenDigitPhone(phoneNumber);
    const cleanedAadhaar = String(aadhaarNumber ?? "").replace(/\s+/g, "");
    const resolvedMemberId = String(memberId ?? "").trim();

    if (digits.length !== 10 || cleanedAadhaar.length !== 12 || !resolvedMemberId) {
      return { success: false, phoneNumber: "", memberId: "", message: "" };
    }

    const response = await apiClient(
      endpoints.membersValidateAadhaar(digits, cleanedAadhaar, resolvedMemberId),
      {
        method: "GET",
        validateStatus: (status) => status === 200 || status === 409,
      },
    );
    const payload = unwrapMemberPayload(response);
    const success = String(payload.status ?? "").toUpperCase() === "SUCCESS";

    return {
      success,
      phoneNumber: payload.phoneNumber ?? "",
      memberId: payload.memberId ?? "",
      message: payload.message ?? "",
    };
  },
};

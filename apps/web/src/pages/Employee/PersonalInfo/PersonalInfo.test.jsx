import React from "react";
import { MemoryRouter } from "react-router-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { PersonalInfo } from "./PersonalInfo";
import { memberService } from "../../../services/member/memberService";
import { fileService } from "../../../services/file/fileService";

jest.mock("../../../services/member/memberService", () => ({
  memberService: {
    preCreate: jest.fn(),
    validateAadhaar: jest.fn(),
    createMember: jest.fn(),
    updateMember: jest.fn(),
    getMemberFullDetails: jest.fn(),
  },
}));

jest.mock("../../../services/employee/employeeService", () => ({
  EMPLOYEE_ID_PREFIX: { "Full Time": "KCEM", "Part Time": "KCEP", Agent: "KCAD" },
  employeeService: {
    getTopEmployeeId: jest.fn(),
    createEmployee: jest.fn(),
  },
}));

jest.mock("../../../services/pincode/pincodeService", () => ({
  pincodeService: {
    lookup: jest.fn(),
  },
}));

jest.mock("../../../services/branch/branchService", () => ({
  branchService: {
    getZoneBranchList: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock("../../../services/file/fileService", () => ({
  fileService: {
    uploadFile: jest.fn(),
    getSignedUrl: jest.fn(),
  },
}));

jest.mock("../../../services/aadhaar/aadhaarService", () => ({
  aadhaarService: {
    extractAadhaarMetadata: jest.fn(),
  },
}));

jest.mock("./EmploymentCompensationSection", () => ({ saveDisabled, onSave, onSaveMember }) => (
  <>
    <button data-testid="mock-compensation" disabled={saveDisabled} onClick={onSave}>
      {saveDisabled ? "save-disabled" : "save-enabled"}
    </button>
    <button data-testid="mock-save-member" disabled={saveDisabled} onClick={onSaveMember}>
      Save
    </button>
  </>
));
jest.mock("./EmploymentPositionSection", () => () => <div data-testid="mock-position" />);
jest.mock("./PermanentAddressRegionSection", () => () => <div data-testid="mock-region" />);
jest.mock("./PermanentAddressStreetSection", () => () => <div data-testid="mock-street" />);
jest.mock("./PersonalAdditionalDocumentSection", () => () => <div data-testid="mock-additional-docs" />);
jest.mock("./PersonalDocumentUploadsSection", () => ({
  __esModule: true,
  default: () => <div data-testid="mock-uploads" />,
  UploadField: ({ title }) => <div data-testid="mock-upload-field">{title}</div>,
}));
jest.mock("./PersonalIdentityContactSection", () => ({ aadhaarError, aadhaarFileName, aadhaarPreviewUrl }) => (
  <div data-testid="mock-identity" data-filename={aadhaarFileName} data-preview={aadhaarPreviewUrl}>
    {typeof aadhaarError === "object" ? aadhaarError?.message : aadhaarError}
  </div>
));
jest.mock("./PersonalOccupationIncomeSection", () => () => <div data-testid="mock-occupation" />);
jest.mock("./PersonalVerificationDetailsSection", () => () => <div data-testid="mock-verification" />);

const renderPersonalInfo = (state) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: "/employment-entry", state }]}>
      <PersonalInfo />
    </MemoryRouter>,
  );

describe("PersonalInfo Component", () => {
  beforeEach(() => {
    memberService.preCreate.mockResolvedValue({ memberId: "pre-1", phoneNumber: "9876543210" });
    memberService.validateAadhaar.mockResolvedValue({ success: true, message: "" });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("renders correctly and contains all main layout sections", () => {
    renderPersonalInfo();

    expect(screen.getByText("Personal information")).toBeInTheDocument();
    expect(screen.getByText("Permanent address")).toBeInTheDocument();
    expect(screen.getByTestId("mock-identity")).toBeInTheDocument();
    expect(screen.getByTestId("mock-street")).toBeInTheDocument();
    expect(screen.getByTestId("mock-compensation")).toBeInTheDocument();
    expect(memberService.preCreate).not.toHaveBeenCalled();
    expect(memberService.validateAadhaar).not.toHaveBeenCalled();
  });

  it("hides Employment details until an occupation is selected", () => {
    renderPersonalInfo();

    expect(screen.queryByText("Employment details")).not.toBeInTheDocument();
  });

  it("shows the Employee fields once occupation resumes as EMPLOYEE", () => {
    renderPersonalInfo({ personalInfoSnapshot: { occupation: "Employee" } });

    expect(screen.getByText("Employee Details")).toBeInTheDocument();
    expect(screen.getByTestId("mock-position")).toBeInTheDocument();
  });

  it("shows Business fields (not Employee fields) once occupation resumes as BUSINESS", () => {
    renderPersonalInfo({ personalInfoSnapshot: { occupation: "Business" } });

    expect(screen.getByText("Business Details")).toBeInTheDocument();
    expect(screen.getByLabelText("Firm Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Document type (optional)")).toBeInTheDocument();
    expect(screen.queryByTestId("mock-position")).not.toBeInTheDocument();
  });

  it("shows Other occupation fields once occupation resumes as OTHER", () => {
    renderPersonalInfo({ personalInfoSnapshot: { occupation: "Other" } });

    expect(screen.getByText("Other occupation Details")).toBeInTheDocument();
    expect(screen.getByLabelText("Occupation")).toBeInTheDocument();
    expect(screen.getByLabelText("Nature of occupation")).toBeInTheDocument();
    expect(screen.queryByTestId("mock-position")).not.toBeInTheDocument();
  });

  it("pre-creates a member and validates Aadhaar after OCR navigation", async () => {
    renderPersonalInfo({
      phoneNumber: "9876543210",
      ocrMetadata: { aadhaar_number: "123412341234", name: "Priya" },
    });

    await waitFor(() => {
      expect(memberService.preCreate).toHaveBeenCalledWith("9876543210");
    });
    await waitFor(() => {
      expect(memberService.validateAadhaar).toHaveBeenCalledWith(
        "9876543210",
        "123412341234",
        "pre-1",
      );
    });
  });

  it("automatically populates and uploads Aadhaar file when navigating from OCR with aadhaarPhoto", async () => {
    fileService.uploadFile.mockResolvedValue({
      fileName: "my-aadhaar.jpg",
      fileUrl: "https://storage.googleapis.com/test-bucket/aadhaar.jpg",
    });

    renderPersonalInfo({
      phoneNumber: "9876543210",
      ocrMetadata: { aadhaar_number: "123412341234", name: "Priya" },
      aadhaarPhoto: "data:image/jpeg;base64,aGVsbG8=",
      aadhaarFileName: "my-aadhaar.jpg",
    });

    await waitFor(() => {
      expect(memberService.preCreate).toHaveBeenCalledWith("9876543210");
    });

    await waitFor(() => {
      expect(fileService.uploadFile).toHaveBeenCalledWith(
        "pre-1",
        "aadhaar",
        expect.any(File),
      );
    });

    const identityEl = screen.getByTestId("mock-identity");
    expect(identityEl.getAttribute("data-filename")).toBe("my-aadhaar.jpg");
    expect(identityEl.getAttribute("data-preview")).toBe("data:image/jpeg;base64,aGVsbG8=");
  });

  it("skips pre-create for an existing member and still validates Aadhaar", async () => {
    renderPersonalInfo({
      memberId: "M1",
      phoneNumber: "9876543210",
      ocrMetadata: { aadhaar_number: "123412341234" },
    });

    await waitFor(() => {
      expect(memberService.validateAadhaar).toHaveBeenCalledWith(
        "9876543210",
        "123412341234",
        "M1",
      );
    });
    expect(memberService.preCreate).not.toHaveBeenCalled();
  });

  it("shows the Aadhaar already linked error and disables save", async () => {
    memberService.validateAadhaar.mockResolvedValue({
      success: false,
      message: "Aadhaar number is already linked with different phone number",
    });

    renderPersonalInfo({
      phoneNumber: "9876543210",
      ocrMetadata: { aadhaar_number: "123412341234" },
    });

    expect(
      await screen.findByText("Aadhaar number is already linked with different phone number"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("mock-compensation")).toHaveTextContent("save-disabled");
  });

  it("validates that Aadhaar card number cannot start with 1 on save click", async () => {
    renderPersonalInfo({
      phoneNumber: "9876543210",
      ocrMetadata: { aadhaar_number: "123456789012" },
    });

    const saveBtn = screen.getByTestId("mock-compensation");
    fireEvent.click(saveBtn);

    expect(screen.getByTestId("mock-identity")).toHaveTextContent(
      "Aadhaar card number should not start with 1",
    );
  });

  const validSnapshot = {
    title: "Mr",
    name: "Test User",
    gender: "Male",
    relationPrefix: "S/o",
    relationName: "Father Name",
    aadhaarNumber: "234123412341",
    panNumber: "",
    dateOfBirth: "1990-01-01T00:00:00.000Z",
    age: "34",
    createdBranch: "Branch1",
    occupation: "Employee",
    annualIncome: "500000",
    email: "",
    altPhoneNumber: "",
    streetValues: { doorNo: "1", landmark: "LM", address: "Addr", pincode: "600001", city: "City" },
    regionValues: { district: "Dist", state: "State", country: "India" },
    additionalAddresses: [],
    positionValues: { type: "Private", department: "Dept", designation: "Desig", ctc: "500000" },
    netSalary: "400000",
    uploadedFiles: {
      aadhaar: { fileUrl: "http://x/aadhaar.jpg" },
      profilePhoto: { fileUrl: "http://x/photo.jpg" },
      signature: { fileUrl: "http://x/sign.jpg" },
    },
    otherDocuments: {},
  };

  it("creates a new member when clicking Save (member only) for a brand-new member", async () => {
    memberService.createMember.mockResolvedValue({ memberId: "new-member-id" });

    renderPersonalInfo({ phoneNumber: "9876543210", personalInfoSnapshot: validSnapshot });

    fireEvent.click(screen.getByTestId("mock-save-member"));

    await waitFor(() => {
      expect(memberService.createMember).toHaveBeenCalled();
    });
    expect(memberService.updateMember).not.toHaveBeenCalled();
  });

  it("updates the existing member (instead of silently doing nothing) when Save is clicked with a memberId already present", async () => {
    memberService.updateMember.mockResolvedValue({ memberId: "M1" });

    renderPersonalInfo({
      memberId: "M1",
      phoneNumber: "9876543210",
      personalInfoSnapshot: validSnapshot,
    });

    fireEvent.click(screen.getByTestId("mock-compensation"));

    await waitFor(() => {
      expect(memberService.updateMember).toHaveBeenCalledWith(
        "M1",
        expect.objectContaining({ id: "M1" }),
      );
    });
    expect(memberService.createMember).not.toHaveBeenCalled();
  });

  it("hydrates annual income and resolves signed URLs for documents when loading an existing member with no snapshot", async () => {
    memberService.getMemberFullDetails.mockResolvedValue({
      individualMemberAccount: {
        salutation: "Mr",
        name: "Loaded User",
        gender: "Male",
        relation: "S/o",
        relationName: "Loaded Father",
        dob: "1990-01-01T00:00:00.000Z",
        age: 34,
        baseBranch: "Branch1",
        email: "",
        document: [
          { type: "AADHAR", number: "234123412341", location: "aadhaar/m1/file.jpg" },
          { type: "PHOTO", location: "profilePhoto/m1/file.jpg" },
          { type: "SIGNATURE", location: "signature/m1/file.jpg" },
        ],
        address: [
          {
            type: "Permanent",
            doorNo: "1",
            address: "Addr",
            landmark: "LM",
            city: "City",
            pincode: 600001,
            district: "Dist",
            state: "State",
            country: "India",
          },
        ],
        occupation: {
          type: "Employee",
          annualIncome: 750000,
          employeeDetails: { type: "Private", compOrDept: "Dept", designation: "Desig", ctc: 500000, netSalary: 400000 },
        },
      },
    });
    fileService.getSignedUrl.mockResolvedValue("https://signed.example.com/file.jpg");
    memberService.updateMember.mockResolvedValue({ memberId: "M1" });

    renderPersonalInfo({ memberId: "M1" });

    await waitFor(() => {
      expect(memberService.getMemberFullDetails).toHaveBeenCalledWith("M1");
    });
    await waitFor(() => {
      expect(fileService.getSignedUrl).toHaveBeenCalledTimes(3);
    });
    expect(fileService.getSignedUrl).toHaveBeenCalledWith("aadhaar/m1/file.jpg");

    fireEvent.click(screen.getByTestId("mock-save-member"));

    await waitFor(() => {
      expect(memberService.updateMember).toHaveBeenCalledWith(
        "M1",
        expect.objectContaining({
          individualMemberAccount: expect.objectContaining({
            occupation: expect.objectContaining({ annualIncome: 750000 }),
          }),
        }),
      );
    });
  });
});

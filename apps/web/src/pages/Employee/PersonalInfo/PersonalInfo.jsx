import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Divider,
  TextField,
  Typography,
} from "@mui/material";
import { pageBreadcrumbBackHandler } from "../../../components/shared/PageBreadcrumb/pageBreadcrumbBackHandler";
import { aadhaarService } from "../../../services/aadhaar/aadhaarService";
import { mapAadhaarMetadataToForm } from "../../../services/aadhaar/mapAadhaarMetadataToForm";
import { branchService } from "../../../services/branch/branchService";
import { EMPLOYEE_ID_PREFIX, employeeService } from "../../../services/employee/employeeService";
import { fileService } from "../../../services/file/fileService";
import { memberService } from "../../../services/member/memberService";
import { pincodeService } from "../../../services/pincode/pincodeService";
import { ROUTES } from "../../../utils/constants";
import { dataURLtoFile } from "../Creation/aadhaarImageHelpers";
import EmploymentBusinessSection from "./EmploymentBusinessSection";
import EmploymentCompensationSection from "./EmploymentCompensationSection";
import EmploymentOtherSection from "./EmploymentOtherSection";
import EmploymentPositionSection from "./EmploymentPositionSection";
import MemberTypeToggle from "./MemberTypeToggle";
import PermanentAddressRegionSection from "./PermanentAddressRegionSection";
import PermanentAddressStreetSection from "./PermanentAddressStreetSection";
import PersonalAdditionalDocumentSection from "./PersonalAdditionalDocumentSection";
import PersonalDocumentUploadsSection, { UploadField } from "./PersonalDocumentUploadsSection";
import PersonalIdentityContactSection from "./PersonalIdentityContactSection";
import PersonalOccupationIncomeSection from "./PersonalOccupationIncomeSection";
import PersonalVerificationDetailsSection from "./PersonalVerificationDetailsSection";
import { entryFieldSx, entryGridSx, fieldCellSx } from "./entryFieldStyles";

const AADHAAR_ALREADY_LINKED_MESSAGE = "Aadhaar already linked.";

const toTenDigitPhone = (phoneNumber) => String(phoneNumber ?? "").replace(/\D/g, "").slice(-10);

const incrementEmployeeId = (topEmployeeId, prefix) => {
  const match = String(topEmployeeId ?? "").match(/(\d+)$/);
  if (!match) {
    return `${prefix}0001`;
  }

  const numericPart = match[1];
  const nextNumber = String(Number(numericPart) + 1).padStart(numericPart.length, "0");
  return `${prefix}${nextNumber}`;
};

const sectionTitle = (label) => (
  <Typography variant="body1" sx={{ textAlign: "left", fontWeight: 500 }}>
    {label}
  </Typography>
);

export const PersonalInfo = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from || ROUTES.employeeList;
  const phoneNumber =
    location.state?.phoneNumber || location.state?.mobileNumber || location.state?.employeePhoneNumber || "";
  const existingMemberId = String(location.state?.memberId ?? "").trim();
  const employmentType = location.state?.employmentType || "";
  const aadhaarPhoto = location.state?.aadhaarPhoto || "";
  const aadhaarFileName = location.state?.aadhaarFileName || "aadhaar.jpg";
  const resumeSnapshot = location.state?.personalInfoSnapshot || null;
  const resumeEmployeeDbId = location.state?.employeeDbId ?? null;
  const resumeEmployeeCode = location.state?.employeeCode || "";
  const ocrBase = mapAadhaarMetadataToForm(location.state?.ocrMetadata);
  const ocr = resumeSnapshot ? { ...ocrBase, gender: resumeSnapshot.gender || ocrBase.gender } : ocrBase;
  const [memberId, setMemberId] = useState(existingMemberId);
  const [memberAccount, setMemberAccount] = useState(null);
  const [aadhaarNumber, setAadhaarNumber] = useState(resumeSnapshot?.aadhaarNumber ?? ocr.aadhaarNumber ?? "");
  const [aadhaarLinkError, setAadhaarLinkError] = useState("");
  const [onboardingError, setOnboardingError] = useState("");

  const [title, setTitle] = useState(resumeSnapshot?.title || "");
  const [name, setName] = useState(resumeSnapshot?.name ?? ocr.name ?? "");
  const [gender, setGender] = useState(resumeSnapshot?.gender ?? ocr.gender ?? "");
  const [relationPrefix, setRelationPrefix] = useState(resumeSnapshot?.relationPrefix || "");
  const [relationName, setRelationName] = useState(resumeSnapshot?.relationName ?? ocr.relationName ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(() => {
    if (resumeSnapshot?.dateOfBirth) {
      return dayjs(resumeSnapshot.dateOfBirth);
    }
    return ocr.dateOfBirth ? dayjs(ocr.dateOfBirth, "DD/MM/YYYY") : null;
  });
  const [age, setAge] = useState(resumeSnapshot?.age ?? ocr.age ?? "");
  const [occupation, setOccupation] = useState(resumeSnapshot?.occupation ?? "");
  const [panNumber, setPanNumber] = useState(resumeSnapshot?.panNumber ?? "");
  const [annualIncome, setAnnualIncome] = useState(resumeSnapshot?.annualIncome ?? "");
  const [email, setEmail] = useState(resumeSnapshot?.email ?? "");
  const [altPhoneNumber, setAltPhoneNumber] = useState(resumeSnapshot?.altPhoneNumber ?? "");
  const [streetValues, setStreetValues] = useState(
    resumeSnapshot?.streetValues ?? {
      doorNo: ocr.doorNo || "",
      landmark: ocr.landmark || "",
      address: ocr.address || "",
      pincode: ocr.pincode || "",
      city: ocr.city || "",
    },
  );
  const [regionValues, setRegionValues] = useState(
    resumeSnapshot?.regionValues ?? {
      district: ocr.district || "",
      state: ocr.state || "",
      country: ocr.country || "India",
    },
  );
  const [additionalAddresses, setAdditionalAddresses] = useState(resumeSnapshot?.additionalAddresses ?? []);
  const [positionValues, setPositionValues] = useState(
    resumeSnapshot?.positionValues ?? { type: "", department: "", designation: "", ctc: "" },
  );
  const [netSalary, setNetSalary] = useState(resumeSnapshot?.netSalary ?? "");
  const [businessValues, setBusinessValues] = useState(
    resumeSnapshot?.businessValues ?? { firm: "", nature: "", turnOver: "", gstNumber: "", documentType: "" },
  );
  const [otherValues, setOtherValues] = useState(
    resumeSnapshot?.otherValues ?? { description: "", nature: "", turnOver: "", documentType: "" },
  );
  const [createdBranch, setCreatedBranch] = useState(resumeSnapshot?.createdBranch ?? "");
  const [branchOptions, setBranchOptions] = useState([]);
  const [uploadedFiles, setUploadedFiles] = useState(() => {
    if (resumeSnapshot?.uploadedFiles) {
      return resumeSnapshot.uploadedFiles;
    }
    if (aadhaarPhoto) {
      const mimeMatch = typeof aadhaarPhoto === "string" ? aadhaarPhoto.match(/data:(.*?);/) : null;
      const mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";
      return {
        aadhaar: {
          previewUrl: aadhaarPhoto,
          fileName: aadhaarFileName,
          mimeType,
        },
      };
    }
    return {};
  });
  const [otherDocuments, setOtherDocuments] = useState(resumeSnapshot?.otherDocuments ?? {});
  const [uploadError, setUploadError] = useState("");
  const [pincodeError, setPincodeError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [formErrors, setFormErrors] = useState({});

  const clearFieldError = (field) => {
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleBack = useCallback(() => {
    navigate(fromPath);
  }, [fromPath, navigate]);

  useEffect(() => {
    pageBreadcrumbBackHandler.set(handleBack);
    return () => pageBreadcrumbBackHandler.clear();
  }, [handleBack]);

  useEffect(() => {
    if (!existingMemberId || resumeSnapshot) {
      return undefined;
    }
    let cancelled = false;

    (async () => {
      try {
        const result = await memberService.getMemberFullDetails(existingMemberId);
        if (cancelled || !result) return;
        
        const individual = result.individualMemberAccount || {};
        const occ = individual.occupation || {};
        const emp = occ.employeeDetails || {};
        const biz = occ.businessDetails || {};
        const oth = occ.otherDetails || {};

        setTitle(individual.salutation || "");
        setName(individual.name || "");
        if (individual.gender) setGender(individual.gender);
        setRelationPrefix(individual.relation || "");
        setRelationName(individual.relationName || "");
        if (individual.dob) setDateOfBirth(dayjs(individual.dob));
        if (individual.age) setAge(String(individual.age));
        if (occ.type) setOccupation(occ.type);
        setAnnualIncome(occ.annualIncome != null ? String(occ.annualIncome) : "");
        setEmail(individual.email || "");
        setAltPhoneNumber(Array.isArray(individual.altPhoneNumber) ? (individual.altPhoneNumber[0] || "") : (individual.altPhoneNumber || ""));
        setCreatedBranch(individual.baseBranch || "");
        
        const resolveFileUrl = async (rawUrl) => {
          if (!rawUrl) return "";
          if (rawUrl.startsWith("http") || rawUrl.startsWith("blob:") || rawUrl.startsWith("data:")) {
            return rawUrl;
          }
          try {
            const signed = await fileService.getSignedUrl(rawUrl);
            return signed || rawUrl;
          } catch {
            return rawUrl;
          }
        };

        const docs = individual.document || [];
        const aadhaarDoc = docs.find(d => d.type === "AADHAR");
        const panDoc = docs.find(d => d.type === "PAN");
        const photoDoc = docs.find(d => d.type === "PHOTO");
        const signatureDoc = docs.find(d => d.type === "SIGNATURE");
        const businessDoc = (biz.document || [])[0];
        const otherOccupationDoc = (oth.document || [])[0];
        const extraDocs = docs.filter(
          (d) => !["AADHAR", "PAN", "PHOTO", "SIGNATURE"].includes(d.type) && d.type,
        );

        if (aadhaarDoc) {
          setAadhaarNumber(aadhaarDoc.number || "");
        }
        if (panDoc) {
          setPanNumber(panDoc.number || "");
        }

        const [aadhaarUrl, panUrl, photoUrl, signatureUrl, businessDocUrl, otherOccupationDocUrl, extraDocUrls] =
          await Promise.all([
            resolveFileUrl(aadhaarDoc?.location || aadhaarDoc?.fileUrl),
            resolveFileUrl(panDoc?.location || panDoc?.fileUrl),
            resolveFileUrl(photoDoc?.location || photoDoc?.fileUrl),
            resolveFileUrl(signatureDoc?.location || signatureDoc?.fileUrl),
            resolveFileUrl(businessDoc?.location || businessDoc?.fileUrl),
            resolveFileUrl(otherOccupationDoc?.location || otherOccupationDoc?.fileUrl),
            Promise.all(extraDocs.map((d) => resolveFileUrl(d.location || d.fileUrl))),
          ]);

        if (cancelled) return;

        setUploadedFiles((prev) => ({
          ...prev,
          ...(aadhaarUrl ? { aadhaar: { ...prev.aadhaar, fileUrl: aadhaarUrl } } : {}),
          ...(panUrl ? { pan: { ...prev.pan, fileUrl: panUrl } } : {}),
          ...(photoUrl ? { profilePhoto: { ...prev.profilePhoto, fileUrl: photoUrl } } : {}),
          ...(signatureUrl ? { signature: { ...prev.signature, fileUrl: signatureUrl } } : {}),
          ...(businessDocUrl ? { businessDocument: { ...prev.businessDocument, fileUrl: businessDocUrl } } : {}),
          ...(otherOccupationDocUrl
            ? { otherOccupationDocument: { ...prev.otherOccupationDocument, fileUrl: otherOccupationDocUrl } }
            : {}),
        }));

        if (extraDocs.length > 0) {
          setOtherDocuments((prev) => ({
            ...prev,
            ...extraDocs.reduce((acc, d, index) => {
              if (extraDocUrls[index]) {
                acc[d.type] = { fileUrl: extraDocUrls[index], fileName: d.type };
              }
              return acc;
            }, {}),
          }));
        }

        const addrs = individual.address || [];
        const resAddr = addrs.find(a => String(a.type).toUpperCase() === "PERMANENT") || addrs[0] || {};
        setStreetValues({
          doorNo: resAddr.doorNo || "",
          landmark: resAddr.landmark || "",
          address: resAddr.address || "",
          pincode: resAddr.pincode != null ? String(resAddr.pincode) : "",
          city: resAddr.city || "",
        });
        setRegionValues({
          district: resAddr.district || "",
          state: resAddr.state || "",
          country: resAddr.country || "",
        });

        const otherAddrs = addrs.filter(a => a !== resAddr && a.type).map(a => ({
          type: a.type,
          street: { doorNo: a.doorNo || "", landmark: a.landmark || "", address: a.address || "", pincode: a.pincode != null ? String(a.pincode) : "", city: a.city || "" },
          region: { district: a.district || "", state: a.state || "", country: a.country || "" }
        }));
        setAdditionalAddresses(otherAddrs);

        setPositionValues({
          type: emp.type || "",
          department: emp.compOrDept || "",
          designation: emp.designation || "",
          ctc: emp.ctc ? String(emp.ctc) : "",
        });
        if (emp.netSalary) setNetSalary(String(emp.netSalary));
        setBusinessValues({
          firm: biz.firm || "",
          nature: biz.nature || "",
          turnOver: biz.turnOver ? String(biz.turnOver) : "",
          gstNumber: biz.gstNumber || "",
          documentType: (biz.document || [])[0]?.type || "",
        });
        setOtherValues({
          description: oth.occupation || "",
          nature: oth.nature || "",
          turnOver: oth.turnOver ? String(oth.turnOver) : "",
          documentType: (oth.document || [])[0]?.type || "",
        });
      } catch (e) {
        // Leave fields as-is on failure
      }
    })();
    return () => { cancelled = true; };
  }, [existingMemberId, resumeSnapshot]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const branches = await branchService.getZoneBranchList();
        if (!cancelled) {
          setBranchOptions(branches);
        }
      } catch {
        // Branch dropdown is a convenience; leave it empty on failure.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const digits = toTenDigitPhone(phoneNumber);

    if (existingMemberId || digits.length !== 10) {
      return undefined;
    }

    (async () => {
      try {
        const result = await memberService.preCreate(digits);
        if (!cancelled) {
          setMemberId(result.memberId);
          setMemberAccount(result.memberAccount);
          setOnboardingError("");
        }
      } catch (error) {
        if (!cancelled) {
          setOnboardingError(error?.message || "Failed to pre-create member.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [existingMemberId, phoneNumber]);

  const aadhaarAutoUploadRef = useRef(false);

  useEffect(() => {
    if (!aadhaarPhoto || !memberId || aadhaarAutoUploadRef.current) {
      return;
    }
    if (uploadedFiles.aadhaar?.fileUrl) {
      return;
    }

    const file = dataURLtoFile(aadhaarPhoto, aadhaarFileName);
    if (!file) {
      return;
    }

    aadhaarAutoUploadRef.current = true;
    (async () => {
      try {
        const result = await fileService.uploadFile(memberId, "aadhaar", file);
        setUploadedFiles((prev) => ({
          ...prev,
          aadhaar: {
            ...prev.aadhaar,
            fileName: result?.fileName || prev.aadhaar?.fileName || aadhaarFileName,
            fileUrl: result?.fileUrl || "",
          },
        }));
      } catch (error) {
        console.error("Auto-upload Aadhaar file failed:", error);
      }
    })();
  }, [aadhaarPhoto, memberId, aadhaarFileName, uploadedFiles.aadhaar?.fileUrl]);

  useEffect(() => {
    let cancelled = false;
    const cleanedAadhaar = String(aadhaarNumber ?? "").replace(/\s+/g, "");
    const digits = toTenDigitPhone(phoneNumber);

    if (cleanedAadhaar.length !== 12 || !memberId || digits.length !== 10) {
      setAadhaarLinkError("");
      return undefined;
    }

    (async () => {
      try {
        const result = await memberService.validateAadhaar(digits, cleanedAadhaar, memberId);
        if (!cancelled) {
          setAadhaarLinkError(
            result.success ? "" : result.message || AADHAAR_ALREADY_LINKED_MESSAGE,
          );
        }
      } catch (error) {
        if (!cancelled) {
          setAadhaarLinkError(error?.message || AADHAAR_ALREADY_LINKED_MESSAGE);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [aadhaarNumber, memberId, phoneNumber]);

  useEffect(() => {
    let cancelled = false;

    if (streetValues.pincode.length === 6) {
      (async () => {
        try {
          const result = await pincodeService.lookup(streetValues.pincode);
          if (!cancelled && result) {
            setStreetValues((prev) => ({ ...prev, city: result.city || prev.city }));
            setRegionValues((prev) => ({
              ...prev,
              district: result.district || prev.district,
              state: result.state || prev.state,
              country: prev.country || "India",
            }));
            setPincodeError("");
          }
        } catch (error) {
          if (!cancelled) {
            setPincodeError(error?.message || "Failed to fetch details for this pincode");
          }
        }
      })();
    } else {
      setPincodeError("");
    }

    return () => {
      cancelled = true;
    };
  }, [streetValues.pincode]);

  const handleStreetFieldChange = (key, value) => {
    setStreetValues((prev) => ({ ...prev, [key]: value }));
    clearFieldError(key);
  };

  const handleRegionFieldChange = (key, value) => {
    setRegionValues((prev) => ({ ...prev, [key]: value }));
    clearFieldError(key);
  };

  const handlePositionFieldChange = (key, value) => {
    setPositionValues((prev) => ({ ...prev, [key]: value }));
    clearFieldError(key);
  };

  const handleBusinessFieldChange = (key, value) => {
    setBusinessValues((prev) => ({ ...prev, [key]: value }));
    clearFieldError(key);
  };

  const handleOtherFieldChange = (key, value) => {
    setOtherValues((prev) => ({ ...prev, [key]: value }));
    clearFieldError(key);
  };

  const handleAddAddressType = (type) => {
    setAdditionalAddresses((prev) => {
      if (prev.some((entry) => entry.type === type)) {
        return prev;
      }
      return [
        ...prev,
        {
          type,
          street: { doorNo: "", landmark: "", address: "", pincode: "", city: "" },
          region: { district: "", state: "", country: "" },
        },
      ];
    });
  };

  const handleRemoveAddressType = (type) => {
    setAdditionalAddresses((prev) => prev.filter((entry) => entry.type !== type));
  };

  const handleAdditionalStreetFieldChange = (type, key, value) => {
    setAdditionalAddresses((prev) =>
      prev.map((entry) =>
        entry.type === type ? { ...entry, street: { ...entry.street, [key]: value } } : entry,
      ),
    );
    clearFieldError(`${type}_${key}`);

    if (key === "pincode" && value.length === 6) {
      (async () => {
        try {
          const result = await pincodeService.lookup(value);
          if (result) {
            setAdditionalAddresses((prev) =>
              prev.map((entry) =>
                entry.type === type
                  ? {
                      ...entry,
                      street: { ...entry.street, city: result.city || entry.street.city },
                      region: {
                        ...entry.region,
                        district: result.district || entry.region.district,
                        state: result.state || entry.region.state,
                        country: entry.region.country || "India",
                      },
                    }
                  : entry,
              ),
            );
            clearFieldError(`${type}_pincode`);
          }
        } catch (error) {
          setFormErrors((prev) => ({
            ...prev,
            [`${type}_pincode`]: {
              isError: true,
              message: error?.message || "Failed to fetch details for this pincode",
            },
          }));
        }
      })();
    }
  };

  const handleAdditionalRegionFieldChange = (type, key, value) => {
    setAdditionalAddresses((prev) =>
      prev.map((entry) =>
        entry.type === type ? { ...entry, region: { ...entry.region, [key]: value } } : entry,
      ),
    );
    clearFieldError(`${type}_${key}`);
  };

  const ageNumber = Number(age);
  const isDobValid = Boolean(
    dateOfBirth &&
    dateOfBirth.isValid() &&
    !dateOfBirth.isAfter(dayjs(), "day") &&
    ageNumber >= 18
  );
  const dobError = dateOfBirth && dateOfBirth.isValid()
    ? dateOfBirth.isAfter(dayjs(), "day")
      ? "Date of Birth cannot be in the future"
      : ageNumber < 18
      ? "Employee must be at least 18 years old"
      : ""
    : "";

  const isPanValid = !panNumber.trim() || /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panNumber.trim());
  const panError = panNumber.trim() && !isPanValid ? "Invalid PAN format (e.g. ABCDE1234F)" : "";

  const primaryDigits = phoneNumber.replace(/\D/g, "");
  const altDigits = altPhoneNumber.replace(/\D/g, "");
  const isAltPhoneValid = altDigits.length === 0 || (altDigits.length === 10 && altDigits !== primaryDigits);
  const altPhoneError =
    altDigits.length > 0 && altDigits.length < 10
      ? "Alternate phone number must be 10 digits"
      : altDigits.length === 10 && altDigits === primaryDigits
      ? "Alternate phone cannot be same as primary mobile"
      : "";

  const isEmailValid = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const emailError = !isEmailValid && email.trim() ? "Please enter a valid email address" : "";

  const ctcNumber = Number(positionValues.ctc) || 0;
  const netSalaryNumber = Number(netSalary) || 0;
  const isSalaryValid = ctcNumber > 0 && netSalaryNumber > 0 && ctcNumber >= netSalaryNumber;
  const salaryError =
    ctcNumber > 0 && netSalaryNumber > 0 && netSalaryNumber > ctcNumber
      ? "Net salary cannot exceed CTC"
      : "";

  const isAnnualIncomeValid = Boolean(String(annualIncome).trim()) && Number(annualIncome) > 0;

  const employmentSectionTitle =
    occupation === "Other"
      ? "Other occupation Details"
      : occupation === "Business"
      ? "Business Details"
      : occupation === "Employee"
      ? "Employee Details"
      : "Employment details";

  const isEmploymentDetailsValid =
    occupation === "Employee"
      ? Boolean(positionValues.type) &&
        Boolean(positionValues.department.trim()) &&
        Boolean(positionValues.designation.trim()) &&
        Boolean(String(positionValues.ctc).trim()) &&
        isSalaryValid
      : occupation === "Business"
      ? Boolean(businessValues.firm.trim()) &&
        Boolean(businessValues.nature.trim()) &&
        Boolean(String(businessValues.turnOver).trim())
      : occupation === "Other"
      ? Boolean(otherValues.description.trim()) &&
        Boolean(otherValues.nature.trim()) &&
        Boolean(String(otherValues.turnOver).trim())
      : false;

  const isFormValid =
    primaryDigits.length === 10 &&
    aadhaarNumber.replace(/\D/g, "").length === 12 &&
    !aadhaarNumber.replace(/\D/g, "").startsWith("1") &&
    Boolean(uploadedFiles.aadhaar?.previewUrl || uploadedFiles.aadhaar?.fileUrl) &&
    Boolean(uploadedFiles.profilePhoto?.previewUrl || uploadedFiles.profilePhoto?.fileUrl) &&
    Boolean(uploadedFiles.signature?.previewUrl || uploadedFiles.signature?.fileUrl) &&
    Boolean(title) &&
    Boolean(name.trim()) &&
    Boolean(relationPrefix) &&
    Boolean(relationName.trim()) &&
    isDobValid &&
    Boolean(gender) &&
    Boolean(occupation) &&
    Boolean(createdBranch) &&
    isAnnualIncomeValid &&
    isEmailValid &&
    isPanValid &&
    isAltPhoneValid &&
    !pincodeError &&
    Boolean(streetValues.doorNo.trim()) &&
    Boolean(streetValues.landmark.trim()) &&
    Boolean(streetValues.address.trim()) &&
    streetValues.pincode.trim().length === 6 &&
    Boolean(streetValues.city.trim()) &&
    Boolean(regionValues.district.trim()) &&
    Boolean(regionValues.state.trim()) &&
    Boolean(regionValues.country.trim()) &&
    isEmploymentDetailsValid;

  const handleDateOfBirthChange = (newValue) => {
    setDateOfBirth(newValue);
    setAge(newValue && newValue.isValid() ? String(dayjs().diff(newValue, "year")) : "");
  };

  const handleFileSelect = async (fileType, file) => {
    if (!memberId) {
      setUploadError("Please wait for the member setup to finish before uploading files.");
      return;
    }

    if (!file || file.size === 0) {
      setUploadError("Selected file is empty or corrupted.");
      return;
    }

    const sizeInMb = file.size / 1024 / 1024;
    if (sizeInMb > 5) {
      setFormErrors((prev) => ({
        ...prev,
        [fileType]: { isError: true, message: "File size exceeds 5MB limit" },
      }));
      return;
    }

    clearFieldError(fileType);
    const localPreviewUrl = URL.createObjectURL(file);
    setUploadedFiles((prev) => ({
      ...prev,
      [fileType]: { ...prev[fileType], previewUrl: localPreviewUrl, mimeType: file.type },
    }));

    setUploadError("");
    try {
      const result = await fileService.uploadFile(memberId, fileType, file);
      setUploadedFiles((prev) => ({
        ...prev,
        [fileType]: {
          ...prev[fileType],
          fileName: result?.fileName || file.name,
          fileUrl: result?.fileUrl || "",
        },
      }));
    } catch (error) {
      setUploadError(error?.message || "Failed to upload file.");
    }

    if (fileType === "aadhaar") {
      (async () => {
        try {
          const ocrResult = await aadhaarService.extractAadhaarMetadata(file, { phoneNumber });
          if (ocrResult) {
            const mapped = mapAadhaarMetadataToForm(ocrResult);
            if (mapped.aadhaarNumber) {
              setAadhaarNumber(mapped.aadhaarNumber);
              clearFieldError("aadhaarNumber");
            }
            if (mapped.name) {
              setName(mapped.name);
              clearFieldError("name");
            }
            if (mapped.gender) {
              setGender(mapped.gender);
              clearFieldError("gender");
            }
            if (mapped.dateOfBirth) {
              const parsedDob = dayjs(mapped.dateOfBirth, "DD/MM/YYYY");
              if (parsedDob.isValid()) {
                setDateOfBirth(parsedDob);
                setAge(String(dayjs().diff(parsedDob, "year")));
                clearFieldError("dateOfBirth");
              }
            }
            if (mapped.relationName) {
              setRelationName(mapped.relationName);
              clearFieldError("relationName");
            }
            if (mapped.relationPrefix) {
              setRelationPrefix(mapped.relationPrefix);
              clearFieldError("relationPrefix");
            }
            if (mapped.address || mapped.doorNo || mapped.landmark || mapped.pincode) {
              setStreetValues((prev) => ({
                ...prev,
                doorNo: mapped.doorNo || prev.doorNo,
                landmark: mapped.landmark || prev.landmark,
                address: mapped.address || prev.address,
                pincode: mapped.pincode || prev.pincode,
                city: mapped.city || prev.city,
              }));
              if (mapped.doorNo) clearFieldError("doorNo");
              if (mapped.landmark) clearFieldError("landmark");
              if (mapped.address) clearFieldError("address");
              if (mapped.pincode) clearFieldError("pincode");
              if (mapped.city) clearFieldError("city");
            }
            if (mapped.district || mapped.state) {
              setRegionValues((prev) => ({
                ...prev,
                district: mapped.district || prev.district,
                state: mapped.state || prev.state,
                country: mapped.country || prev.country || "India",
              }));
              if (mapped.district) clearFieldError("district");
              if (mapped.state) clearFieldError("state");
            }
          }
        } catch (ocrErr) {
          console.warn("Auto-OCR on Aadhaar file select failed:", ocrErr);
        }
      })();
    }
  };

  const handleOtherDocumentSave = async (docType, file) => {
    if (!memberId) {
      setUploadError("Please wait for the member setup to finish before uploading files.");
      return;
    }

    if (!file || file.size === 0) {
      setUploadError("Selected file is empty or corrupted.");
      return;
    }

    const sizeInMb = file.size / 1024 / 1024;
    if (sizeInMb > 5) {
      setFormErrors((prev) => ({
        ...prev,
        [docType]: { isError: true, message: "File size exceeds 5MB limit" },
      }));
      return;
    }

    clearFieldError(docType);
    const localPreviewUrl = URL.createObjectURL(file);
    setOtherDocuments((prev) => ({
      ...prev,
      [docType]: { ...prev[docType], previewUrl: localPreviewUrl, mimeType: file.type },
    }));

    setUploadError("");
    try {
      const result = await fileService.uploadFile(memberId, `other_${docType.toLowerCase()}`, file);
      setOtherDocuments((prev) => ({
        ...prev,
        [docType]: {
          ...prev[docType],
          fileName: result?.fileName || file.name,
          fileUrl: result?.fileUrl || "",
        },
      }));
    } catch (error) {
      setUploadError(error?.message || "Failed to upload file.");
    }
  };

  const handleFileDelete = (fileType) => {
    setUploadedFiles((prev) => {
      const next = { ...prev };
      delete next[fileType];
      return next;
    });
  };

  const handleOtherDocumentDelete = (docType) => {
    setOtherDocuments((prev) => {
      const next = { ...prev };
      delete next[docType];
      return next;
    });
    clearFieldError(docType);
  };

  const handleUploadError = (fieldKey, message) => {
    if (fieldKey) {
      setFormErrors((prev) => ({
        ...prev,
        [fieldKey]: { isError: true, message: message || "File size exceeds 5MB limit" },
      }));
    }
  };

  const collectFormErrors = () => {
    const errors = {};

    // 1. Aadhaar
    const cleanAadhaar = aadhaarNumber.replace(/\D/g, "");
    if (!cleanAadhaar) {
      errors.aadhaarNumber = { isError: true, message: "" };
    } else if (cleanAadhaar.startsWith("1")) {
      errors.aadhaarNumber = { isError: true, message: "Aadhaar card number should not start with 1" };
    } else if (cleanAadhaar.length !== 12) {
      errors.aadhaarNumber = { isError: true, message: "Aadhaar card number must be 12 digits" };
    }

    if (!uploadedFiles.aadhaar?.previewUrl && !uploadedFiles.aadhaar?.fileUrl) {
      errors.aadhaarFile = { isError: true, message: "" };
    }

    if (!uploadedFiles.profilePhoto?.previewUrl && !uploadedFiles.profilePhoto?.fileUrl) {
      errors.profilePhoto = { isError: true, message: "" };
    }
    if (!uploadedFiles.signature?.previewUrl && !uploadedFiles.signature?.fileUrl) {
      errors.signature = { isError: true, message: "" };
    }

    // 2. Personal Identity
    if (!title) {
      errors.title = { isError: true, message: "" };
    }
    if (!name.trim()) {
      errors.name = { isError: true, message: "" };
    }
    if (!relationPrefix) {
      errors.relationPrefix = { isError: true, message: "" };
    }
    if (!relationName.trim()) {
      errors.relationName = { isError: true, message: "" };
    }

    // 3. Verification Details
    if (!gender) {
      errors.gender = { isError: true, message: "" };
    }
    if (!createdBranch) {
      errors.createdBranch = { isError: true, message: "" };
    }
    if (!dateOfBirth || !dateOfBirth.isValid()) {
      errors.dateOfBirth = { isError: true, message: "" };
    } else if (dateOfBirth.isAfter(dayjs(), "day")) {
      errors.dateOfBirth = { isError: true, message: "Date of Birth cannot be in the future" };
    } else if (ageNumber < 18) {
      errors.dateOfBirth = { isError: true, message: "Employee must be at least 18 years old" };
    }

    if (panNumber.trim() && !isPanValid) {
      errors.panNumber = { isError: true, message: "Invalid PAN format (e.g. ABCDE1234F)" };
    }

    // 4. Occupation & Income
    if (!occupation) {
      errors.occupation = { isError: true, message: "" };
    }
    if (!isAnnualIncomeValid) {
      errors.annualIncome = { isError: true, message: "" };
    }
    if (email.trim() && !isEmailValid) {
      errors.email = { isError: true, message: "Please enter a valid email address" };
    }
    if (altDigits.length > 0) {
      if (altDigits.length < 10) {
        errors.altPhoneNumber = { isError: true, message: "Alternate phone number must be 10 digits" };
      } else if (altDigits === primaryDigits) {
        errors.altPhoneNumber = { isError: true, message: "Alternate phone cannot be same as primary mobile" };
      }
    }

    // 5. Permanent Address Street
    if (!streetValues.doorNo?.trim()) {
      errors.doorNo = { isError: true, message: "" };
    }
    if (!streetValues.landmark?.trim()) {
      errors.landmark = { isError: true, message: "" };
    }
    if (!streetValues.address?.trim()) {
      errors.address = { isError: true, message: "" };
    }
    if (!streetValues.pincode?.trim()) {
      errors.pincode = { isError: true, message: "" };
    } else if (streetValues.pincode.trim().length !== 6) {
      errors.pincode = { isError: true, message: "Pincode must be 6 digits" };
    } else if (pincodeError) {
      errors.pincode = { isError: true, message: pincodeError };
    }
    if (!streetValues.city?.trim()) {
      errors.city = { isError: true, message: "" };
    }

    // Permanent Address Region
    if (!regionValues.district?.trim()) {
      errors.district = { isError: true, message: "" };
    }
    if (!regionValues.state?.trim()) {
      errors.state = { isError: true, message: "" };
    }
    if (!regionValues.country?.trim()) {
      errors.country = { isError: true, message: "" };
    }

    // Additional addresses (e.g. Office address)
    additionalAddresses.forEach((entry) => {
      const prefix = entry.type;
      if (!entry.street?.doorNo?.trim()) {
        errors[`${prefix}_doorNo`] = { isError: true, message: "" };
      }
      if (!entry.street?.landmark?.trim()) {
        errors[`${prefix}_landmark`] = { isError: true, message: "" };
      }
      if (!entry.street?.address?.trim()) {
        errors[`${prefix}_address`] = { isError: true, message: "" };
      }
      if (!entry.street?.pincode?.trim()) {
        errors[`${prefix}_pincode`] = { isError: true, message: "" };
      } else if (entry.street.pincode.trim().length !== 6) {
        errors[`${prefix}_pincode`] = { isError: true, message: "Pincode must be 6 digits" };
      }
      if (!entry.street?.city?.trim()) {
        errors[`${prefix}_city`] = { isError: true, message: "" };
      }
      if (!entry.region?.district?.trim()) {
        errors[`${prefix}_district`] = { isError: true, message: "" };
      }
      if (!entry.region?.state?.trim()) {
        errors[`${prefix}_state`] = { isError: true, message: "" };
      }
      if (!entry.region?.country?.trim()) {
        errors[`${prefix}_country`] = { isError: true, message: "" };
      }
    });

    // 6. Employment Details (fields required differ by occupation)
    if (occupation === "Employee") {
      if (!positionValues.type) {
        errors.type = { isError: true, message: "" };
      }
      if (!positionValues.department?.trim()) {
        errors.department = { isError: true, message: "" };
      }
      if (!positionValues.designation?.trim()) {
        errors.designation = { isError: true, message: "" };
      }
      if (!String(positionValues.ctc || "").trim() || ctcNumber <= 0) {
        errors.ctc = { isError: true, message: "" };
      }
      if (!String(netSalary || "").trim() || netSalaryNumber <= 0) {
        errors.netSalary = { isError: true, message: "" };
      } else if (ctcNumber > 0 && netSalaryNumber > ctcNumber) {
        errors.netSalary = { isError: true, message: "Net salary cannot exceed CTC" };
      }
    } else if (occupation === "Business") {
      if (!businessValues.firm?.trim()) {
        errors.firm = { isError: true, message: "" };
      }
      if (!businessValues.nature?.trim()) {
        errors.nature = { isError: true, message: "" };
      }
      if (!String(businessValues.turnOver || "").trim()) {
        errors.turnOver = { isError: true, message: "" };
      }
    } else if (occupation === "Other") {
      if (!otherValues.description?.trim()) {
        errors.description = { isError: true, message: "" };
      }
      if (!otherValues.nature?.trim()) {
        errors.nature = { isError: true, message: "" };
      }
      if (!String(otherValues.turnOver || "").trim()) {
        errors.turnOver = { isError: true, message: "" };
      }
    }

    return errors;
  };

  const buildIndividualMemberAccount = () => ({
    type: "Primary",
    salutation: title,
    name,
    altPhoneNumber: altPhoneNumber ? [altPhoneNumber] : [],
    relation: relationPrefix,
    relationName,
    email,
    gender: gender || "",
    dob: dateOfBirth.toISOString(),
    age: age ? Number(age) : null,
    baseBranch: createdBranch,
    address: [
      {
        type: "Permanent",
        doorNo: streetValues.doorNo,
        address: streetValues.address,
        landmark: streetValues.landmark,
        city: streetValues.city,
        pincode: streetValues.pincode,
        district: regionValues.district,
        state: regionValues.state,
        country: regionValues.country,
      },
      ...additionalAddresses.map((entry) => ({
        type: entry.type,
        doorNo: entry.street.doorNo,
        address: entry.street.address,
        landmark: entry.street.landmark,
        city: entry.street.city,
        pincode: entry.street.pincode,
        district: entry.region.district,
        state: entry.region.state,
        country: entry.region.country,
      })),
    ],
    occupation: {
      type: occupation || "Employee",
      annualIncome: annualIncome ? Number(annualIncome) : 0,
      ...(occupation === "Business"
        ? {
            businessDetails: {
              firm: businessValues.firm,
              nature: businessValues.nature,
              turnOver: businessValues.turnOver ? Number(businessValues.turnOver) : 0,
              gstNumber: businessValues.gstNumber || "",
              document: uploadedFiles.businessDocument?.fileUrl
                ? [
                    {
                      type: businessValues.documentType || "BUSINESS_DOCUMENT",
                      number: "NA",
                      location: uploadedFiles.businessDocument.fileUrl,
                    },
                  ]
                : [],
            },
          }
        : occupation === "Other"
        ? {
            otherDetails: {
              occupation: otherValues.description,
              nature: otherValues.nature,
              turnOver: otherValues.turnOver ? Number(otherValues.turnOver) : 0,
              document: uploadedFiles.otherOccupationDocument?.fileUrl
                ? [
                    {
                      type: otherValues.documentType || "OTHER_OCCUPATION_DOCUMENT",
                      number: "NA",
                      location: uploadedFiles.otherOccupationDocument.fileUrl,
                    },
                  ]
                : [],
            },
          }
        : {
            employeeDetails: {
              type: positionValues.type || "",
              compOrDept: positionValues.department,
              designation: positionValues.designation,
              ctc: positionValues.ctc ? Number(positionValues.ctc) : 0,
              netSalary: netSalary ? Number(netSalary) : 0,
            },
          }),
    },
    document: [
      aadhaarNumber && (uploadedFiles.aadhaar || aadhaarPhoto)
        ? {
            type: "AADHAR",
            number: aadhaarNumber,
            location: uploadedFiles.aadhaar?.fileUrl || uploadedFiles.aadhaar?.previewUrl || aadhaarPhoto,
          }
        : null,
      panNumber
        ? { type: "PAN", number: panNumber, location: uploadedFiles.pan?.fileUrl || "" }
        : null,
      uploadedFiles.profilePhoto?.fileUrl
        ? { type: "PHOTO", number: "NA", location: uploadedFiles.profilePhoto.fileUrl }
        : null,
      uploadedFiles.signature?.fileUrl
        ? { type: "SIGNATURE", number: "NA", location: uploadedFiles.signature.fileUrl }
        : null,
      ...Object.entries(otherDocuments).map(([docType, doc]) => ({
        type: docType,
        number: "NA",
        location: doc.fileUrl || "",
      })),
    ].filter(Boolean),
  });

  const persistMember = async () => {
    const digits = toTenDigitPhone(phoneNumber);
    const individualMemberAccount = buildIndividualMemberAccount();

    if (existingMemberId) {
      await memberService.updateMember(existingMemberId, {
        id: existingMemberId,
        phoneNumber: digits,
        type: "Individual",
        memberAccount: memberAccount || {
          phoneNumber: digits,
          isPrimary: true,
          accType: "INDIVIDUAL",
        },
        individualMemberAccount,
      });
      return existingMemberId;
    }

    const createResult = await memberService.createMember({
      id: memberId,
      phoneNumber: digits,
      type: "Individual",
      memberAccount: memberAccount || {
        phoneNumber: digits,
        isPrimary: true,
        accType: "INDIVIDUAL",
      },
      individualMemberAccount,
    });
    return createResult.memberId || memberId;
  };

  const handleSaveMemberOnly = async () => {
    if (aadhaarLinkError) {
      setSaveError(aadhaarLinkError);
      return;
    }
    if (onboardingError) {
      setSaveError(onboardingError);
      return;
    }

    const errors = collectFormErrors();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSaveError("");
    setSaving(true);

    try {
      await persistMember();
      navigate(ROUTES.employeeList, { state: { showSuccessToast: true } });
    } catch (error) {
      setSaveError(error?.message || "Failed to save member.");
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (aadhaarLinkError) {
      setSaveError(aadhaarLinkError);
      return;
    }
    if (onboardingError) {
      setSaveError(onboardingError);
      return;
    }

    const errors = collectFormErrors();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSaveError("");
    setSaving(true);

    try {
      const digits = toTenDigitPhone(phoneNumber);
      const resolvedMemberId = await persistMember();

      let generatedEmployeeId = resumeEmployeeCode;
      if (!resumeEmployeeDbId) {
        const employeeIdPrefix = EMPLOYEE_ID_PREFIX[employmentType] || "KCEM";
        const topEmployeeId = await employeeService.getTopEmployeeId(employeeIdPrefix);
        generatedEmployeeId = incrementEmployeeId(topEmployeeId, employeeIdPrefix);
      }

      const personalInfoSnapshot = {
        title,
        name,
        relationPrefix,
        relationName,
        gender: gender || "",
        aadhaarNumber,
        panNumber,
        dateOfBirth: dateOfBirth ? dateOfBirth.toISOString() : null,
        age,
        createdBranch,
        occupation,
        annualIncome,
        email,
        altPhoneNumber,
        streetValues,
        regionValues,
        additionalAddresses,
        positionValues,
        netSalary,
        businessValues,
        otherValues,
        uploadedFiles,
        otherDocuments,
      };

      navigate(ROUTES.employeeWorkAssignment, {
        state: {
          from: fromPath,
          employeeDbId: resumeEmployeeDbId ?? null,
          employeeCode: generatedEmployeeId,
          memberId: resolvedMemberId,
          employeeName: name,
          employeePhoneNumber: digits,
          employeeDepartment: positionValues.department || "",
          employeeDesignation: positionValues.designation || "",
          personalInfoSnapshot,
          showSuccessToast: true,
        },
      });
    } catch (error) {
      setSaveError(error?.message || "Failed to save employee.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box
      component="main"
      sx={{
        width: "100%",
        maxWidth: "100%",
        px: { xs: 2, md: 3 },
        pt: 2,
        bgcolor: "grey.100",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Card
        elevation={0}
        sx={{
          width: "100%",
          mb: 2,
          bgcolor: "background.paper",
        }}
      >
        <CardHeader
          className="personal-info-header"
          title={sectionTitle("Personal information")}
          action={<MemberTypeToggle />}
          sx={{ textAlign: "left", "& .MuiCardHeader-action": { mr: 0 } }}
        />
        <Divider sx={{ mx: 2 }} />
        <CardContent sx={{ px: 3, py: 2, mt: "6px" }}>
          {onboardingError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {onboardingError}
            </Alert>
          ) : null}
          {saveError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {saveError}
            </Alert>
          ) : null}
          {uploadError ? (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setUploadError("")}>
              {uploadError}
            </Alert>
          ) : null}
          <Box sx={entryGridSx}>
            <PersonalIdentityContactSection
              phoneNumber={phoneNumber}
              ocr={ocr}
              aadhaarNumber={aadhaarNumber}
              onAadhaarNumberChange={(val) => {
                setAadhaarNumber(val);
                clearFieldError("aadhaarNumber");
              }}
              aadhaarError={aadhaarLinkError || formErrors.aadhaarNumber}
              title={title}
              onTitleChange={(val) => {
                setTitle(val);
                clearFieldError("title");
              }}
              titleError={formErrors.title}
              name={name}
              onNameChange={(val) => {
                setName(val);
                clearFieldError("name");
              }}
              nameError={formErrors.name}
              relationPrefix={relationPrefix}
              onRelationPrefixChange={(val) => {
                setRelationPrefix(val);
                clearFieldError("relationPrefix");
              }}
              relationPrefixError={formErrors.relationPrefix}
              relationName={relationName}
              onRelationNameChange={(val) => {
                setRelationName(val);
                clearFieldError("relationName");
              }}
              relationNameError={formErrors.relationName}
              onAadhaarFileSelect={(file) => {
                handleFileSelect("aadhaar", file);
                clearFieldError("aadhaarFile");
              }}
              onAadhaarFileDelete={() => {
                handleFileDelete("aadhaar");
                clearFieldError("aadhaarFile");
              }}
              onUploadError={(err) => handleUploadError("aadhaarFile", err)}
              aadhaarFileError={formErrors.aadhaarFile}
              aadhaarFileName={uploadedFiles.aadhaar?.fileName}
              aadhaarPreviewUrl={uploadedFiles.aadhaar?.previewUrl || uploadedFiles.aadhaar?.fileUrl}
              aadhaarMimeType={uploadedFiles.aadhaar?.mimeType}
            />
            <PersonalVerificationDetailsSection
              ocr={ocr}
              gender={gender}
              onGenderChange={(val) => {
                setGender(val);
                clearFieldError("gender");
              }}
              genderError={formErrors.gender}
              dateOfBirth={dateOfBirth}
              onDateOfBirthChange={handleDateOfBirthChange}
              dobError={formErrors.dateOfBirth}
              age={age}
              onAgeChange={setAge}
              panNumber={panNumber}
              onPanNumberChange={(val) => {
                setPanNumber(val);
                clearFieldError("panNumber");
              }}
              panError={formErrors.panNumber}
              branchOptions={branchOptions}
              createdBranch={createdBranch}
              onCreatedBranchChange={(val) => {
                setCreatedBranch(val);
                clearFieldError("createdBranch");
              }}
              createdBranchError={formErrors.createdBranch}
              onPanFileSelect={(file) => {
                handleFileSelect("pan", file);
                clearFieldError("panFile");
              }}
              onPanFileDelete={() => {
                handleFileDelete("pan");
                clearFieldError("panFile");
              }}
              onUploadError={(err) => handleUploadError("panFile", err)}
              panFileError={formErrors.panFile}
              panFileName={uploadedFiles.pan?.fileName}
              panPreviewUrl={uploadedFiles.pan?.previewUrl || uploadedFiles.pan?.fileUrl}
              panMimeType={uploadedFiles.pan?.mimeType}
            />
            <PersonalOccupationIncomeSection
              occupation={occupation}
              onOccupationChange={(val) => {
                setOccupation(val);
                clearFieldError("occupation");
              }}
              occupationError={formErrors.occupation}
              annualIncome={annualIncome}
              onAnnualIncomeChange={(val) => {
                setAnnualIncome(val);
                clearFieldError("annualIncome");
              }}
              annualIncomeError={formErrors.annualIncome}
              email={email}
              onEmailChange={(val) => {
                setEmail(val);
                clearFieldError("email");
              }}
              emailError={formErrors.email}
              altPhoneNumber={altPhoneNumber}
              onAltPhoneNumberChange={(val) => {
                setAltPhoneNumber(val);
                clearFieldError("altPhoneNumber");
              }}
              altPhoneError={formErrors.altPhoneNumber}
            />
            <PersonalDocumentUploadsSection
              uploadedFiles={uploadedFiles}
              onFileSelect={handleFileSelect}
              onFileDelete={(fieldKey) => {
                handleFileDelete(fieldKey);
                clearFieldError(fieldKey);
              }}
              onUploadError={handleUploadError}
              otherDocuments={otherDocuments}
              onOtherDocumentSave={handleOtherDocumentSave}
              onOtherDocumentDelete={handleOtherDocumentDelete}
              errors={formErrors}
            />
          </Box>
        </CardContent>

        <CardHeader
          title={sectionTitle("Address")}
          action={
            <PersonalAdditionalDocumentSection
              selectedTypes={additionalAddresses.map((entry) => entry.type)}
              onSelectType={handleAddAddressType}
            />
          }
          sx={{ textAlign: "left", "& .MuiCardHeader-action": { mr: 0 } }}
        />
        <Divider sx={{ mx: 2 }} />
        <CardHeader
          title={
            <Typography
              variant="h5"
              component="span"
              sx={{
                fontWeight: 400,
                color: "#45464E",
                fontSize: 16,
                textAlign: "left",
              }}
            >
              Permanent address
            </Typography>
          }
          sx={{ textAlign: "left" }}
        />
        <CardContent sx={{ px: 3, py: 0, pb: 2 }}>
          <Box sx={entryGridSx}>
            <PermanentAddressStreetSection
              ocr={ocr}
              values={streetValues}
              onFieldChange={handleStreetFieldChange}
              errors={formErrors}
            />
            <PermanentAddressRegionSection
              values={regionValues}
              onFieldChange={handleRegionFieldChange}
              errors={formErrors}
            />
          </Box>
        </CardContent>

        {additionalAddresses.map((entry) => (
          <Box key={entry.type}>
            <CardHeader
              title={
                <Typography
                  variant="h5"
                  component="span"
                  sx={{
                    fontWeight: 400,
                    color: "#45464E",
                    fontSize: 16,
                    textAlign: "left",
                  }}
                >
                  {entry.type} address
                </Typography>
              }
              action={
                <Button
                  variant="outlined"
                  startIcon={<DeleteOutlineIcon />}
                  onClick={() => handleRemoveAddressType(entry.type)}
                  sx={{ textTransform: "none", fontWeight: 400 }}
                >
                  Delete
                </Button>
              }
              sx={{ textAlign: "left" }}
            />
            <CardContent sx={{ px: 3, py: 0, pb: 2 }}>
              <Box sx={entryGridSx}>
                <PermanentAddressStreetSection
                  values={entry.street}
                  onFieldChange={(key, value) => handleAdditionalStreetFieldChange(entry.type, key, value)}
                  errors={{
                    doorNo: formErrors[`${entry.type}_doorNo`],
                    landmark: formErrors[`${entry.type}_landmark`],
                    address: formErrors[`${entry.type}_address`],
                    pincode: formErrors[`${entry.type}_pincode`],
                    city: formErrors[`${entry.type}_city`],
                  }}
                />
                <PermanentAddressRegionSection
                  values={entry.region}
                  onFieldChange={(key, value) => handleAdditionalRegionFieldChange(entry.type, key, value)}
                  errors={{
                    district: formErrors[`${entry.type}_district`],
                    state: formErrors[`${entry.type}_state`],
                    country: formErrors[`${entry.type}_country`],
                  }}
                />
              </Box>
            </CardContent>
          </Box>
        ))}

        {Boolean(occupation) && (
          <>
            <CardHeader
              title={sectionTitle(employmentSectionTitle)}
              sx={{ textAlign: "left" }}
            />
            <Divider sx={{ mx: 2 }} />
            <CardContent sx={{ px: 3, py: 2 }}>
              <Box sx={entryGridSx}>
                {occupation === "Employee" && (
                  <>
                    <EmploymentPositionSection
                      values={positionValues}
                      onFieldChange={handlePositionFieldChange}
                      errors={formErrors}
                    />
                    <Box sx={fieldCellSx}>
                      <TextField
                        fullWidth
                        label="Net Salary"
                        variant="outlined"
                        autoComplete="off"
                        value={netSalary}
                        onChange={(event) => {
                          setNetSalary(event.target.value.replace(/\D/g, ""));
                          clearFieldError("netSalary");
                        }}
                        error={Boolean(formErrors.netSalary?.isError)}
                        helperText={formErrors.netSalary?.message || undefined}
                        inputProps={{ "data-id": "net-salary-input", autoComplete: "off", inputMode: "numeric" }}
                        sx={entryFieldSx}
                      />
                    </Box>
                  </>
                )}
                {occupation === "Business" && (
                  <>
                    <EmploymentBusinessSection
                      values={businessValues}
                      onFieldChange={handleBusinessFieldChange}
                      errors={formErrors}
                    />
                    <Box sx={fieldCellSx}>
                      <UploadField
                        title="Business document (optional)"
                        fileName={uploadedFiles.businessDocument?.fileName}
                        previewUrl={uploadedFiles.businessDocument?.previewUrl || uploadedFiles.businessDocument?.fileUrl}
                        mimeType={uploadedFiles.businessDocument?.mimeType}
                        accept="image/*,.pdf,.doc,.docx"
                        onFileSelect={(file) => handleFileSelect("businessDocument", file)}
                        onFileDelete={() => handleFileDelete("businessDocument")}
                        onUploadError={(err) => handleUploadError("businessDocument", err)}
                        error={formErrors.businessDocument}
                      />
                    </Box>
                  </>
                )}
                {occupation === "Other" && (
                  <>
                    <EmploymentOtherSection
                      values={otherValues}
                      onFieldChange={handleOtherFieldChange}
                      errors={formErrors}
                    />
                    <Box sx={fieldCellSx}>
                      <UploadField
                        title="Supporting document (optional)"
                        fileName={uploadedFiles.otherOccupationDocument?.fileName}
                        previewUrl={
                          uploadedFiles.otherOccupationDocument?.previewUrl ||
                          uploadedFiles.otherOccupationDocument?.fileUrl
                        }
                        mimeType={uploadedFiles.otherOccupationDocument?.mimeType}
                        accept="image/*,.pdf,.doc,.docx"
                        onFileSelect={(file) => handleFileSelect("otherOccupationDocument", file)}
                        onFileDelete={() => handleFileDelete("otherOccupationDocument")}
                        onUploadError={(err) => handleUploadError("otherOccupationDocument", err)}
                        error={formErrors.otherOccupationDocument}
                      />
                    </Box>
                  </>
                )}
              </Box>
            </CardContent>
          </>
        )}

        <CardActions sx={{ px: 1, justifyContent: "flex-end" }}>
          <EmploymentCompensationSection
            onCancel={handleBack}
            onSaveMember={handleSaveMemberOnly}
            onSave={handleSave}
            saving={saving}
            saveDisabled={Boolean(aadhaarLinkError) || Boolean(onboardingError)}
          />
        </CardActions>
      </Card>
    </Box>
  );
};

export default PersonalInfo;

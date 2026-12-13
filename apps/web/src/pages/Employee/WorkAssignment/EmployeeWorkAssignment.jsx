import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Alert,
  Backdrop,
  Box,
  Button,
  Divider,
  Grid,
  Paper,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloseOutlined from "@mui/icons-material/CloseOutlined";
import SaveIcon from "@mui/icons-material/Save";
import { ConfirmationModal } from "../../../components/shared/ConfirmationModal";
import { pageBreadcrumbBackHandler } from "../../../components/shared/PageBreadcrumb/pageBreadcrumbBackHandler";
import { ToastMessage } from "../../../components/shared/ToastMessage";
import { branchService } from "../../../services/branch/branchService";
import { employeeService } from "../../../services/employee/employeeService";
import { ROUTES } from "../../../utils/constants";
import dayjs from "dayjs";
import EmployeeInformationFieldsSection from "./EmployeeInformationFieldsSection";
import ExecutionForSection from "./ExecutionForSection";
import {
  EMPLOYEE_VIEW_CARD_SHADOW,
  EMPLOYEE_VIEW_DIVIDER_COLOR,
  PersonalInfoRecapSection,
} from "./PersonalInfoRecapSection";
import SupervisorForSection from "./SupervisorForSection";
import WorkingLocationSection from "./WorkingLocationSection";

const SUCCESS_TOAST = {
  title: "Saved Successfully",
  body: "Your changes have been saved successfully",
};

const toNumberOrNull = (value) => (value === "" || value == null ? null : Number(value));

const hasAnyValue = (block) => Object.values(block).some((value) => String(value ?? "").trim() !== "");

export const EmployeeWorkAssignment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from || ROUTES.employeeList;
  const employeeDbId = location.state?.employeeDbId ?? null;
  const employeeCode = location.state?.employeeCode || "";
  const memberId = location.state?.memberId || "";
  const employeeName = location.state?.employeeName || "";
  const employeePhoneNumber = location.state?.employeePhoneNumber || "";
  const employeeDepartment = location.state?.employeeDepartment || "";
  const employeeDesignation = location.state?.employeeDesignation || "";
  const personalInfoSnapshot = location.state?.personalInfoSnapshot || null;
  const editEmployeeSnapshot = location.state?.editEmployeeSnapshot || null;
  const isEditMode = Boolean(employeeDbId);

  const [employeeType, setEmployeeType] = useState(editEmployeeSnapshot?.employeeType || "Full time");
  const [branchOptions, setBranchOptions] = useState([]);
  const [departmentsData, setDepartmentsData] = useState([]);
  const [workingLocation, setWorkingLocation] = useState(
    editEmployeeSnapshot?.workingLocation || { branch: "", route: "" },
  );
  const [employeeInfoValues, setEmployeeInfoValues] = useState({
    employeeId: employeeCode || "",
    emailId:
      editEmployeeSnapshot?.employeeInfo?.emailId ??
      (personalInfoSnapshot?.email || "").replace(/@mykcpl\.com$/, ""),
    department: editEmployeeSnapshot?.employeeInfo?.department || "",
    subDepartment: editEmployeeSnapshot?.employeeInfo?.subDepartment || "",
    designation: editEmployeeSnapshot?.employeeInfo?.designation || "",
    designationLevel: editEmployeeSnapshot?.employeeInfo?.designationLevel || "",
    joiningDate: editEmployeeSnapshot?.employeeInfo?.joiningDate || dayjs().format("YYYY-MM-DD"),
    bankName: editEmployeeSnapshot?.employeeInfo?.bankName || "",
    bankAccNo: editEmployeeSnapshot?.employeeInfo?.bankAccNo || "",
    ifsc: editEmployeeSnapshot?.employeeInfo?.ifsc || "",
    providentFundNo: editEmployeeSnapshot?.employeeInfo?.providentFundNo || "",
    grade: editEmployeeSnapshot?.employeeInfo?.grade || "",
    esicIp: editEmployeeSnapshot?.employeeInfo?.esicIp || "",
  });
  const [executions, setExecutions] = useState(
    editEmployeeSnapshot?.executions?.length ? editEmployeeSnapshot.executions : [{}],
  );
  const [supervisions, setSupervisions] = useState(
    editEmployeeSnapshot?.supervisions?.length ? editEmployeeSnapshot.supervisions : [{}],
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [formErrors, setFormErrors] = useState({
    employeeInfo: {},
    workingLocation: {},
    executions: [],
    supervisions: [],
  });

  const [localEmployeeCode, setLocalEmployeeCode] = useState(employeeCode);
  const [localSnapshot, setLocalSnapshot] = useState(personalInfoSnapshot);
  const [localEmployeeName, setLocalEmployeeName] = useState(employeeName);
  const [successToast, setSuccessToast] = useState(null);
  const [isBackConfirmOpen, setIsBackConfirmOpen] = useState(false);

  useEffect(() => {
    if (!location.state?.showSuccessToast) {
      return;
    }

    setSuccessToast(SUCCESS_TOAST);

    const { showSuccessToast, ...restState } = location.state;
    navigate(location.pathname, {
      replace: true,
      state: restState,
    });
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    if (!successToast) {
      return undefined;
    }

    const timer = setTimeout(() => setSuccessToast(null), 5000);
    return () => clearTimeout(timer);
  }, [successToast]);

  const performBackNavigation = useCallback(() => {
    if (isEditMode) {
      navigate(fromPath);
      return;
    }
    if (personalInfoSnapshot) {
      navigate(ROUTES.employmentEntry, { state: location.state });
      return;
    }
    navigate(fromPath);
  }, [isEditMode, fromPath, location.state, navigate, personalInfoSnapshot]);

  const handleBack = useCallback(() => {
    setIsBackConfirmOpen(true);
  }, []);

  const handleCancel = useCallback(() => {
    navigate(fromPath);
  }, [fromPath, navigate]);

  useEffect(() => {
    pageBreadcrumbBackHandler.set(handleBack);
    return () => pageBreadcrumbBackHandler.clear();
  }, [handleBack]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const branches = await branchService.getZoneBranchList();
        if (!cancelled) setBranchOptions(branches);
      } catch {
        // Ignore
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { departmentService } = await import("../../../services/department/departmentService");
        const data = await departmentService.getDepartments();
        if (!cancelled) setDepartmentsData(data);
      } catch {
        // Ignore
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (employeeCode || !memberId) return;
    let cancelled = false;
    (async () => {
      try {
        const employmentType = location.state?.employmentType || "";
        const employeeIdPrefix = employmentType === "Full Time" ? "KCEM" : employmentType === "Part Time" ? "KCEP" : employmentType === "Agent" ? "KCAD" : "KCEM";
        const topEmployeeId = await employeeService.getTopEmployeeId(employeeIdPrefix);
        
        const match = String(topEmployeeId ?? "").match(/(\d+)$/);
        let generatedEmployeeId = `${employeeIdPrefix}0001`;
        if (match) {
          const numericPart = match[1];
          const nextNumber = String(Number(numericPart) + 1).padStart(numericPart.length, "0");
          generatedEmployeeId = `${employeeIdPrefix}${nextNumber}`;
        }
        
        if (!cancelled) {
          setLocalEmployeeCode(generatedEmployeeId);
          setEmployeeInfoValues((prev) => ({ ...prev, employeeId: generatedEmployeeId }));
        }
      } catch (error) {
        // Ignore
      }
    })();
    return () => { cancelled = true; };
  }, [employeeCode, memberId, location.state?.employmentType]);

  useEffect(() => {
    if (personalInfoSnapshot || !memberId) return;
    let cancelled = false;
    (async () => {
      try {
        const { memberService } = await import("../../../services/member/memberService");
        const result = await memberService.getMemberFullDetails(memberId);
        if (cancelled || !result) return;

        const individual = result.individualMemberAccount || {};
        const occ = individual.occupation || {};
        const emp = occ.employeeDetails || {};
        const biz = occ.businessDetails || {};
        const oth = occ.otherDetails || {};
        
        const docs = individual.document || [];
        // Fix: Backend uses "AADHAR" (one A)
        const aadhaarDoc = docs.find(d => d.type === "AADHAR" || d.type === "AADHAAR");
        const panDoc = docs.find(d => d.type === "PAN");
        const photoDoc = docs.find(d => d.type === "PHOTO");
        const signatureDoc = docs.find(d => d.type === "SIGNATURE");
        
        const addrs = individual.address || [];
        const resAddr = addrs.find(a => String(a.type).toUpperCase() === "PERMANENT") || addrs[0] || {};
        const otherAddrs = addrs.filter(a => a !== resAddr && a.type).map(a => ({
          type: a.type,
          street: { doorNo: a.doorNo || "", landmark: a.landmark || "", address: a.address || "", pincode: a.pincode != null ? String(a.pincode) : "", city: a.city || "" },
          region: { district: a.district || "", state: a.state || "", country: a.country || "" },
        }));

        // Calculate age
        const dob = individual.dob ? new Date(individual.dob) : null;
        let age = "";
        if (dob && !Number.isNaN(dob.getTime())) {
          const today = new Date();
          let calcAge = today.getFullYear() - dob.getFullYear();
          const m = today.getMonth() - dob.getMonth();
          if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
            calcAge--;
          }
          age = calcAge;
        }
        
        const snapshot = {
          title: individual.salutation || "Mr",
          name: individual.name || "",
          relationPrefix: individual.relation || "S/o",
          relationName: individual.relationName || "",
          gender: individual.gender || "Male",
          aadhaarNumber: aadhaarDoc?.number || "",
          panNumber: panDoc?.number || "",
          dateOfBirth: individual.dob || null,
          age: age,
          createdBranch: individual.baseBranch || "",
          occupation: occ.type || "",
          annualIncome: occ.annualIncome || "",
          email: individual.email || "",
          altPhoneNumber: Array.isArray(individual.altPhoneNumber) ? (individual.altPhoneNumber[0] || "") : (individual.altPhoneNumber || ""),
          uploadedFiles: {
            aadhaar: aadhaarDoc ? { fileUrl: aadhaarDoc.location || aadhaarDoc.fileUrl } : null,
            pan: panDoc ? { fileUrl: panDoc.location || panDoc.fileUrl } : null,
            profilePhoto: photoDoc ? { fileUrl: photoDoc.location || photoDoc.fileUrl } : null,
            signature: signatureDoc ? { fileUrl: signatureDoc.location || signatureDoc.fileUrl } : null,
          },
          otherDocuments: docs
            .filter((d) => !["AADHAR", "AADHAAR", "PAN", "PHOTO", "SIGNATURE"].includes(d.type))
            .reduce((acc, d) => {
              if (d.type) {
                acc[d.type] = { fileUrl: d.location || d.fileUrl, fileName: d.type };
              }
              return acc;
            }, {}),
          streetValues: {
            doorNo: resAddr.doorNo || "",
            landmark: resAddr.landmark || "",
            address: resAddr.address || "",
            pincode: resAddr.pincode != null ? String(resAddr.pincode) : "",
            city: resAddr.city || "",
          },
          regionValues: {
            district: resAddr.district || "",
            state: resAddr.state || "",
            country: resAddr.country || "India",
          },
          additionalAddresses: otherAddrs,
          positionValues: {
            type: emp.type || "",
            department: emp.compOrDept || "",
            designation: emp.designation || "",
            ctc: emp.ctc || "",
          },
          netSalary: emp.netSalary || "",
          businessValues: {
            firm: biz.firm || "",
            nature: biz.nature || "",
            turnOver: biz.turnOver || "",
            gstNumber: biz.gstNumber || "",
            documentType: (biz.document || [])[0]?.type || "",
          },
          otherValues: {
            description: oth.occupation || "",
            nature: oth.nature || "",
            turnOver: oth.turnOver || "",
            documentType: (oth.document || [])[0]?.type || "",
          },
        };

        if (!cancelled) {
          setLocalSnapshot(snapshot);
          setLocalEmployeeName(snapshot.name);
          // In edit mode employeeInfoValues.emailId already holds the employee's own
          // work email — don't clobber it with the member's personal email.
          if (!isEditMode) {
            setEmployeeInfoValues(prev => ({
              ...prev,
              emailId: (snapshot.email || "").replace(/@mykcpl\.com$/, ""),
            }));
          }
        }
      } catch (error) {
        // Ignore
      }
    })();
    return () => { cancelled = true; };
  }, [personalInfoSnapshot, memberId, isEditMode]);

  const handleEmployeeInfoFieldChange = (key, value) => {
    setEmployeeInfoValues((prev) => ({ ...prev, [key]: value }));

    setFormErrors((prev) => ({
      ...prev,
      employeeInfo: {
        ...prev.employeeInfo,
        [key]: undefined,
      },
    }));
  };

  const handleWorkingLocationFieldChange = (key, value) => {
    setWorkingLocation((prev) => ({ ...prev, [key]: value }));
    setFormErrors((prev) => ({
      ...prev,
      workingLocation: { ...prev.workingLocation, [key]: undefined },
    }));
  };

  const handleExecutionFieldChange = (index, key, value) => {
    setExecutions((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [key]: value };
      return next;
    });
    setFormErrors((prev) => {
      const nextExecs = [...(prev.executions || [])];
      if (nextExecs[index]) {
        nextExecs[index] = { ...nextExecs[index], [key]: undefined };
      }
      return { ...prev, executions: nextExecs };
    });
  };

  const handleAddExecution = () => {
    setExecutions((prev) => [...prev, {}]);
  };

  const handleRemoveExecution = (index) => {
    setExecutions((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  };

  const handleSupervisionFieldChange = (index, key, value) => {
    setSupervisions((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [key]: value };
      return next;
    });
    setFormErrors((prev) => {
      const nextSups = [...(prev.supervisions || [])];
      if (nextSups[index]) {
        nextSups[index] = { ...nextSups[index], [key]: undefined };
      }
      return { ...prev, supervisions: nextSups };
    });
  };

  const handleAddSupervision = () => {
    setSupervisions((prev) => [...prev, {}]);
  };

  const handleRemoveSupervision = (index) => {
    setSupervisions((prev) => {
      if (prev.length <= 1) {
        return [{}];
      }
      return prev.filter((_, i) => i !== index);
    });
    setFormErrors((prev) => {
      const currentErrors = prev.supervisions || [];
      if (currentErrors.length <= 1) {
        return { ...prev, supervisions: [] };
      }
      return {
        ...prev,
        supervisions: currentErrors.filter((_, i) => i !== index),
      };
    });
  };

  const isFormValid = useMemo(() => {
    // 0. Check live format errors
    if (formErrors.employeeInfo?.emailId?.isError || (typeof formErrors.employeeInfo?.emailId === "string" && formErrors.employeeInfo.emailId)) return false;
    if (formErrors.employeeInfo?.ifsc?.isError || (typeof formErrors.employeeInfo?.ifsc === "string" && formErrors.employeeInfo.ifsc)) return false;
    if (formErrors.employeeInfo?.bankAccNo?.isError || (typeof formErrors.employeeInfo?.bankAccNo === "string" && formErrors.employeeInfo.bankAccNo)) return false;
    if (formErrors.employeeInfo?.esicIp?.isError || (typeof formErrors.employeeInfo?.esicIp === "string" && formErrors.employeeInfo.esicIp)) return false;

    // 1. Employee Information required fields
    if (!String(employeeInfoValues.employeeId ?? "").trim()) return false;
    if (!String(employeeInfoValues.department ?? "").trim()) return false;
    if (!String(employeeInfoValues.subDepartment ?? "").trim()) return false;
    if (!String(employeeInfoValues.designation ?? "").trim()) return false;
    if (!String(employeeInfoValues.joiningDate ?? "").trim()) return false;

    if (!employeeInfoValues.emailId) return false;
    {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const testEmail = employeeInfoValues.emailId.endsWith("@mykcpl.com")
        ? employeeInfoValues.emailId
        : `${employeeInfoValues.emailId}@mykcpl.com`;
      if (!emailRegex.test(testEmail)) return false;
    }
    if (!employeeInfoValues.ifsc) return false;
    {
      const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
      if (!ifscRegex.test(employeeInfoValues.ifsc)) return false;
    }
    if (!employeeInfoValues.bankAccNo || !/^\d{9,18}$/.test(employeeInfoValues.bankAccNo)) {
      return false;
    }
    if (!employeeInfoValues.esicIp || !/^\d{10}$/.test(employeeInfoValues.esicIp)) {
      return false;
    }
    if (!String(employeeInfoValues.providentFundNo ?? "").trim()) return false;
    if (!String(employeeInfoValues.grade ?? "").trim()) return false;
    if (!String(employeeInfoValues.bankName ?? "").trim()) return false;
    if (!String(employeeInfoValues.designationLevel ?? "").trim()) return false;

    // 2. Working Location required fields
    if (!String(workingLocation.branch ?? "").trim()) return false;
    if (!String(workingLocation.route ?? "").trim()) return false;

    // 3. Execution for required fields
    if (!executions || executions.length === 0) return false;
    const allExecutionsValid = executions.every(
      (block) =>
        Boolean(String(block.department ?? "").trim()) &&
        Boolean(String(block.subDepartment ?? "").trim()) &&
        Boolean(String(block.branchName ?? "").trim()) &&
        Boolean(String(block.hierarchyRouteCode ?? "").trim())
    );
    if (!allExecutionsValid) return false;

    // 4. Supervision for is optional — no mandatory check needed

    return true;
  }, [employeeInfoValues, workingLocation, executions, formErrors.employeeInfo]);

  const validateForm = () => {
    const infoErrors = {};
    const locationErrors = {};
    const executionErrors = [];
    const supervisionErrors = [];
    let isValid = true;

    // 1. Employee Information Validations: empty -> { isError: true, message: "" }
    if (!employeeInfoValues.employeeId) {
      infoErrors.employeeId = { isError: true, message: "" };
      isValid = false;
    }
    if (!employeeInfoValues.department) {
      infoErrors.department = { isError: true, message: "" };
      isValid = false;
    }
    if (!employeeInfoValues.subDepartment) {
      infoErrors.subDepartment = { isError: true, message: "" };
      isValid = false;
    }
    if (!employeeInfoValues.designation) {
      infoErrors.designation = { isError: true, message: "" };
      isValid = false;
    }
    if (!employeeInfoValues.joiningDate) {
      infoErrors.joiningDate = { isError: true, message: "" };
      isValid = false;
    }

    // Misfilled / format errors -> { isError: true, message: "..." }
    if (!employeeInfoValues.emailId) {
      infoErrors.emailId = { isError: true, message: "" };
      isValid = false;
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const testEmail = employeeInfoValues.emailId.endsWith("@mykcpl.com")
        ? employeeInfoValues.emailId
        : `${employeeInfoValues.emailId}@mykcpl.com`;
      if (!emailRegex.test(testEmail)) {
        infoErrors.emailId = { isError: true, message: "Invalid email format" };
        isValid = false;
      }
    }
    if (!employeeInfoValues.ifsc) {
      infoErrors.ifsc = { isError: true, message: "" };
      isValid = false;
    } else {
      const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
      if (!ifscRegex.test(employeeInfoValues.ifsc)) {
        infoErrors.ifsc = { isError: true, message: "Invalid IFSC Code format" };
        isValid = false;
      }
    }
    if (!employeeInfoValues.bankAccNo) {
      infoErrors.bankAccNo = { isError: true, message: "" };
      isValid = false;
    } else if (!/^\d{9,18}$/.test(employeeInfoValues.bankAccNo)) {
      infoErrors.bankAccNo = { isError: true, message: "Bank account must be 9-18 digits" };
      isValid = false;
    }
    if (!employeeInfoValues.esicIp) {
      infoErrors.esicIp = { isError: true, message: "" };
      isValid = false;
    } else if (!/^\d{10}$/.test(employeeInfoValues.esicIp)) {
      infoErrors.esicIp = { isError: true, message: "ESIC IP must be a 10-digit number" };
      isValid = false;
    }
    if (!employeeInfoValues.providentFundNo) {
      infoErrors.providentFundNo = { isError: true, message: "" };
      isValid = false;
    }
    if (!employeeInfoValues.grade) {
      infoErrors.grade = { isError: true, message: "" };
      isValid = false;
    }
    if (!employeeInfoValues.bankName) {
      infoErrors.bankName = { isError: true, message: "" };
      isValid = false;
    }
    if (!employeeInfoValues.designationLevel) {
      infoErrors.designationLevel = { isError: true, message: "" };
      isValid = false;
    }

    // 2. Working Location Validations: empty -> { isError: true, message: "" }
    if (!workingLocation.branch) {
      locationErrors.branch = { isError: true, message: "" };
      isValid = false;
    }
    if (!workingLocation.route) {
      locationErrors.route = { isError: true, message: "" };
      isValid = false;
    }

    // 3. Execution for Validations: empty -> { isError: true, message: "" }
    executions.forEach((block, index) => {
      const rowErr = {};
      if (!block.department) {
        rowErr.department = { isError: true, message: "" };
        isValid = false;
      }
      if (!block.subDepartment) {
        rowErr.subDepartment = { isError: true, message: "" };
        isValid = false;
      }
      if (!block.branchName) {
        rowErr.branchName = { isError: true, message: "" };
        isValid = false;
      }
      if (!block.hierarchyRouteCode) {
        rowErr.hierarchyRouteCode = { isError: true, message: "" };
        isValid = false;
      }
      executionErrors[index] = rowErr;
    });

    // 4. Supervision for (Optional) — only validate partially filled rows
    supervisions.forEach((block, index) => {
      if (hasAnyValue(block)) {
        const rowErr = {};
        if (!block.department) rowErr.department = { isError: true, message: "" };
        if (!block.subDepartment) rowErr.subDepartment = { isError: true, message: "" };
        if (!block.hierarchyLevel) rowErr.hierarchyLevel = { isError: true, message: "" };
        if (!block.hierarchyValue) rowErr.hierarchyValue = { isError: true, message: "" };
        if (Object.keys(rowErr).length > 0) {
          supervisionErrors[index] = rowErr;
          isValid = false;
        }
      }
    });

    setFormErrors({
      employeeInfo: infoErrors,
      workingLocation: locationErrors,
      executions: executionErrors,
      supervisions: supervisionErrors,
    });

    return isValid;
  };

  const handleSave = async () => {
    if (!employeeDbId && !memberId) {
      setSaveError("Missing employee reference — please complete Employment Entry first.");
      return;
    }

    if (!validateForm()) {
      return;
    }

    setSaveError("");
    setSaving(true);

    try {
      const selectedBranch = branchOptions.find((branch) => branch.name === workingLocation.branch);

      const executionPayload = executions
        .filter(hasAnyValue)
        .map((block) => {
          const branch = branchOptions.find((option) => option.name === block.branchName);
          return {
            department: block.department || null,
            subDepartment: block.subDepartment || null,
            branchName: block.branchName || null,
            branchId: branch?.id ?? null,
            hierarchyRouteCode: block.hierarchyRouteCode || null,
            exeMinimumTarget: toNumberOrNull(block.exeMinimumTarget ?? block.minimumTarget),
          };
        });

      const supervisionPayload = supervisions.filter(hasAnyValue).map((block) => ({
        department: block.department || null,
        subDepartment: block.subDepartment || null,
        hierarchyLevel: block.hierarchyLevel || null,
        hierarchyValue: block.hierarchyValue || null,
        minimumTarget: toNumberOrNull(block.minimumTarget),
      }));

      const formattedEmail = employeeInfoValues.emailId 
        ? employeeInfoValues.emailId.replace(/@mykcpl\.com$/, "")
        : null;

      const originalEmail = editEmployeeSnapshot?.employeeInfo?.emailId ??
        (personalInfoSnapshot?.email || "").replace(/@mykcpl\.com$/, "");

      if (formattedEmail && formattedEmail !== originalEmail) {
        try {
          const emailExists = await employeeService.checkEmailExists(formattedEmail, employeeDbId);
          if (emailExists) {
            setFormErrors(prev => ({
              ...prev,
              employeeInfo: {
                ...prev.employeeInfo,
                emailId: "Email ID already exists. Please use a different email address."
              }
            }));
            setSaveError("Please fix the validation errors before saving.");
            setSaving(false);
            return;
          }
        } catch (e) {
          console.error("Error checking email uniqueness", e);
        }
      }

      const payload = {
        id: employeeDbId || undefined,
        employeeId: employeeInfoValues.employeeId || localEmployeeCode || undefined,
        memberId: memberId || undefined,
        emailId: formattedEmail,
        department: employeeInfoValues.department || null,
        subDepartment: employeeInfoValues.subDepartment || null,
        designation: employeeInfoValues.designation || null,
        designationLevel: employeeInfoValues.designationLevel || null,
        joiningDate: employeeInfoValues.joiningDate || null,
        bankName: employeeInfoValues.bankName || null,
        bankAccNo: employeeInfoValues.bankAccNo || null,
        ifsc: employeeInfoValues.ifsc || null,
        providentFundNo: employeeInfoValues.providentFundNo || null,
        grade: employeeInfoValues.grade || null,
        esicIp: employeeInfoValues.esicIp || null,
        workingBranchId: selectedBranch?.id ?? null,
        workingBranchName: workingLocation.branch || null,
        hierarchyRoute: workingLocation.route || null,
        executions: executionPayload,
        supervisions: supervisionPayload,
      };

      if (isEditMode) {
        await employeeService.updateEmployee(payload);
      } else {
        await employeeService.createEmployee(payload);
      }

      setSuccessToast(SUCCESS_TOAST);
      setTimeout(() => {
        navigate(fromPath);
      }, 1500);
    } catch (error) {
      setSaveError(error?.message || "Failed to save employee information.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box component="main" sx={{ width: "100%", bgcolor: "grey.100" }}>
      <Box sx={{ px: { xs: 2, md: 3 }, py: 3 }}>
        <Stack spacing={2.75}>
          <PersonalInfoRecapSection snapshot={localSnapshot} phoneNumber={employeePhoneNumber} />

          {/* Card 2: Employee Information */}
          <Paper
            elevation={0}
            sx={{
              borderRadius: "8px",
              boxShadow: EMPLOYEE_VIEW_CARD_SHADOW,
              bgcolor: "#ffffff",
              overflow: "hidden",
            }}
          >
            {/* Header with Member Type Toggle */}
            <Box
              sx={{
                px: 3,
                py: 1.75,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 600,
                  fontSize: 16,
                  color: "#222B45",
                  textAlign: "left",
                }}
              >
                Employee information
              </Typography>
              <ToggleButtonGroup
                value={employeeType}
                exclusive
                size="small"
                onChange={(e, newType) => {
                  if (newType) setEmployeeType(newType);
                }}
                sx={{
                  height: 32,
                  border: "1px solid #d0d5dd",
                  borderRadius: "6px",
                  overflow: "hidden",
                  "& .MuiToggleButtonGroup-grouped": {
                    border: "none",
                    borderRadius: 0,
                    borderRight: "1px solid #d0d5dd",
                    textTransform: "none",
                    fontSize: "13px",
                    fontWeight: 600,
                    px: 1.75,
                    py: 0.5,
                    color: "#344054",
                    "&:last-of-type": {
                      borderRight: "none",
                    },
                    "&.Mui-selected": {
                      bgcolor: "rgb(255, 74, 0)",
                      color: "#ffffff",
                      "&:hover": {
                        bgcolor: "rgb(255, 74, 0)",
                      },
                    },
                  },
                }}
              >
                <ToggleButton value="Full time">Full time</ToggleButton>
                <ToggleButton value="Part time">Part time</ToggleButton>
                <ToggleButton value="Agent">Agent</ToggleButton>
              </ToggleButtonGroup>
            </Box>
            <Divider sx={{ borderColor: EMPLOYEE_VIEW_DIVIDER_COLOR }} />

            {/* Employee Information Fields */}
            <Box sx={{ px: 3, py: 2.5 }}>
              {saveError ? <Alert severity="error" sx={{ mb: 2.5 }}>{saveError}</Alert> : null}
              <Box
                sx={{
                  display: "grid",
                  width: "100%",
                  gridTemplateColumns: {
                    xs: "1fr",
                    sm: "repeat(2, minmax(0, 1fr))",
                    md: "repeat(4, minmax(0, 1fr))",
                  },
                  columnGap: 2,
                  rowGap: "22px",
                }}
              >
                <EmployeeInformationFieldsSection
                  values={employeeInfoValues}
                  onFieldChange={handleEmployeeInfoFieldChange}
                  departmentsData={departmentsData}
                  employeeCode={localEmployeeCode}
                  errors={formErrors.employeeInfo}
                />
              </Box>
            </Box>

            {/* Working Location */}
            <Box sx={{ px: 3, py: 1.75 }}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 600,
                  fontSize: 16,
                  color: "#222B45",
                  textAlign: "left",
                }}
              >
                Working Location
              </Typography>
            </Box>
            <Divider sx={{ borderColor: EMPLOYEE_VIEW_DIVIDER_COLOR }} />
            <Box sx={{ px: 3, py: 2.5 }}>
              <Box
                sx={{
                  display: "grid",
                  width: "100%",
                  gridTemplateColumns: {
                    xs: "1fr",
                    sm: "repeat(2, minmax(0, 1fr))",
                    md: "repeat(4, minmax(0, 1fr))",
                  },
                  columnGap: 2,
                  rowGap: "22px",
                }}
              >
                <WorkingLocationSection
                  branchOptions={branchOptions}
                  value={workingLocation}
                  onFieldChange={handleWorkingLocationFieldChange}
                  errors={formErrors.workingLocation}
                />
              </Box>
            </Box>

            {/* Execution for */}
            <Box
              sx={{
                px: 3,
                py: 1.75,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 600,
                  fontSize: 16,
                  color: "#222B45",
                  textAlign: "left",
                }}
              >
                Execution for
              </Typography>
              <Button
                variant="outlined"
                endIcon={<AddIcon />}
                onClick={handleAddExecution}
                sx={{
                  color: "#072e77",
                  borderColor: "#072e77",
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: "4px",
                  fontSize: "13px",
                  height: 32,
                  "&:hover": { borderColor: "#072e77", bgcolor: "rgba(7, 46, 119, 0.04)" },
                }}
              >
                Add Execution
              </Button>
            </Box>
            <Divider sx={{ borderColor: EMPLOYEE_VIEW_DIVIDER_COLOR }} />
            <Box sx={{ px: 3, py: 2.5 }}>
              <ExecutionForSection
                values={executions}
                onFieldChange={handleExecutionFieldChange}
                onRemove={handleRemoveExecution}
                branchOptions={branchOptions}
                departmentsData={departmentsData}
                errors={formErrors.executions}
              />
            </Box>

            {/* Supervisor for (hidden when Agent is selected) */}
            {employeeType !== "Agent" ? (
              <>
                <Box
                  sx={{
                    px: 3,
                    py: 1.75,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 600,
                      fontSize: 16,
                      color: "#222B45",
                      textAlign: "left",
                    }}
                  >
                    Supervisor for
                  </Typography>
                  <Button
                    variant="outlined"
                    endIcon={<AddIcon />}
                    onClick={handleAddSupervision}
                    sx={{
                      color: "#072e77",
                      borderColor: "#072e77",
                      textTransform: "none",
                      fontWeight: 600,
                      borderRadius: "4px",
                      fontSize: "13px",
                      height: 32,
                      "&:hover": { borderColor: "#072e77", bgcolor: "rgba(7, 46, 119, 0.04)" },
                    }}
                  >
                    Add supervision
                  </Button>
                </Box>
                <Divider sx={{ borderColor: EMPLOYEE_VIEW_DIVIDER_COLOR }} />
                <Box sx={{ px: 3, py: 2.5 }}>
                  <SupervisorForSection
                    values={supervisions}
                    onFieldChange={handleSupervisionFieldChange}
                    onRemove={handleRemoveSupervision}
                    departmentsData={departmentsData}
                    errors={formErrors.supervisions}
                  />
                </Box>
              </>
            ) : null}

            {/* Bottom Actions Bar */}
            <Divider sx={{ borderColor: EMPLOYEE_VIEW_DIVIDER_COLOR }} />
            <Box
              sx={{
                px: 3,
                py: 2,
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
              }}
            >
              <Stack direction="row" spacing={2} alignItems="center">
                <Button
                  variant="outlined"
                  type="button"
                  endIcon={<CloseOutlined />}
                  onClick={handleCancel}
                  sx={{
                    textTransform: "none",
                    fontWeight: 600,
                    color: "#072e77",
                    borderColor: "#072e77",
                    borderRadius: "4px",
                    px: 3,
                    height: 38,
                    "&:hover": {
                      borderColor: "#072e77",
                      backgroundColor: "rgba(7, 46, 119, 0.04)",
                    },
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  type="button"
                  disabled={saving}
                  endIcon={<SaveIcon />}
                  onClick={handleSave}
                  sx={{
                    textTransform: "none",
                    fontWeight: 600,
                    bgcolor: "brand.main",
                    color: "#ffffff",
                    borderRadius: "4px",
                    px: 3,
                    height: 38,
                    "&:hover": { bgcolor: "brand.main" },
                  }}
                >
                  {saving ? "Saving..." : "Save"}
                </Button>
              </Stack>
            </Box>
          </Paper>
        </Stack>
      </Box>
      {successToast ? (
        <Backdrop open sx={{ zIndex: (theme) => theme.zIndex.modal }}>
          <ToastMessage
            messageTitle={successToast.title}
            messageBody={successToast.body}
          />
        </Backdrop>
      ) : null}
      <ConfirmationModal
        open={isBackConfirmOpen}
        title="Are you sure you want to leave this page?"
        message={
          isEditMode
            ? "Any unsaved changes to employee information will be lost."
            : "Any unsaved employee information will be lost. You can update the member information on the previous screen."
        }
        confirmLabel="Leave"
        cancelLabel="Stay"
        onClose={() => setIsBackConfirmOpen(false)}
        onConfirm={() => {
          setIsBackConfirmOpen(false);
          performBackNavigation();
        }}
      />
    </Box>
  );
};

export default EmployeeWorkAssignment;

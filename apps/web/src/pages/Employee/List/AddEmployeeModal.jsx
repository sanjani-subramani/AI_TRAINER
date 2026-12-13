import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Cancel from "@mui/icons-material/Cancel";
import Close from "@mui/icons-material/Close";
import Save from "@mui/icons-material/Save";
import {
  Alert,
  Box,
  Button,
  Divider,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { ConfirmationModal } from "../../../components/shared/ConfirmationModal";
import { Modal } from "../../../components/ui/Modal";
import SelectAadhaarTypeSection from "../Creation/SelectAadhaarTypeSection";
import { employeeService } from "../../../services/employee/employeeService";
import { memberService } from "../../../services/member/memberService";
import { ROUTES } from "../../../utils/constants";

const NEW_MEMBER_VALUE = "new";
const EMPLOYEE_EXISTS_MESSAGE = "Employee already exists.";

const outlinedButtonSx = {
  textTransform: "none",
  minHeight: 40,
  px: 2,
};

const getCurrentEditableEmployee = (employeeInfoList) => {
  if (!employeeInfoList?.length) {
    return [];
  }

  return employeeInfoList.reduce((max, current) => {
    const maxId = Number.parseInt(String(max?.employeeId ?? "").slice(4), 10) || 0;
    const currentId = Number.parseInt(String(current?.employeeId ?? "").slice(4), 10) || 0;
    return currentId > maxId ? current : max;
  });
};

const getEmployeeStatus = (employee) =>
  String(employee?.employeeStatus || employee?.status || "").toUpperCase();

const canProceedWithEmployee = (employeesData, membersWithEmployeeRole) =>
  (employeesData.length === 0 && membersWithEmployeeRole.length === 0)
  || getEmployeeStatus(employeesData) === "DEACTIVATE";

export const AddEmployeeModal = ({ open, employmentType, onClose }) => {
  const navigate = useNavigate();
  const [mobileNumber, setMobileNumber] = useState("");
  const [members, setMembers] = useState([]);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [membersWithEmployeeRole, setMembersWithEmployeeRole] = useState([]);
  const [mobileError, setMobileError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
  const [isAadhaarModalOpen, setIsAadhaarModalOpen] = useState(false);
  const [newEmployeeMobile, setNewEmployeeMobile] = useState("");

  const resetForm = () => {
    setMobileNumber("");
    setMembers([]);
    setSelectedMemberId("");
    setMembersWithEmployeeRole([]);
    setMobileError("");
    setErrorMessage("");
  };

  const handleClose = () => {
    resetForm();
    setIsCancelConfirmOpen(false);
    onClose?.();
  };

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    if (mobileNumber.length !== 10) {
      setMembers([]);
      setMembersWithEmployeeRole([]);
      return undefined;
    }

    let cancelled = false;

    const searchMembers = async () => {
      setErrorMessage("");
      try {
        const results = await memberService.searchByPhoneNumber(mobileNumber);
        if (cancelled) {
          return;
        }

        setMembers(results);
        const empRoleMembers = results.filter((member) => 
          member.memberPosition && String(member.memberPosition).toUpperCase().includes("E")
        );
        setMembersWithEmployeeRole(empRoleMembers);

        if (empRoleMembers.length > 0) {
          setErrorMessage(EMPLOYEE_EXISTS_MESSAGE);
        }
      } catch (error) {
        if (cancelled) {
          return;
        }

        setMembers([]);
        setMembersWithEmployeeRole([]);
        setErrorMessage(error?.message || "Failed to search members.");
      }
    };

    searchMembers();

    return () => {
      cancelled = true;
    };
  }, [open, mobileNumber]);

  const isNewEmployee = selectedMemberId === NEW_MEMBER_VALUE;
  const selectedMember = members.find((member) => member.memberId === selectedMemberId);

  const handleMobileChange = (event) => {
    const nextValue = event.target.value.replace(/\D/g, "").slice(0, 10);
    setMobileNumber(nextValue);
    setMobileError("");
    setErrorMessage("");
  };

  const handleMemberSelection = (event) => {
    setSelectedMemberId(event.target.value);
    setErrorMessage("");
  };

  const employmentEntryState = {
    from: ROUTES.employeeList,
    employmentType,
    phoneNumber: newEmployeeMobile || mobileNumber,
    mobileNumber: newEmployeeMobile || mobileNumber,
  };

  const openNewEmployeeAadhaar = (phone) => {
    setNewEmployeeMobile(phone);
    setIsAadhaarModalOpen(true);
    resetForm();
    onClose?.();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (mobileNumber.length !== 10) {
      setMobileError("Must be exactly 10 digits");
      return;
    }

    if (!selectedMemberId) {
      return;
    }

    try {
      const employees = await employeeService.getEmployeesByMemberId(selectedMemberId);
      const activeEmployees = employees.filter((employee) => getEmployeeStatus(employee) === "ACTIVE");
      const employeesData = getCurrentEditableEmployee(
        activeEmployees.length === 0 ? employees : activeEmployees,
      );

      if (!canProceedWithEmployee(employeesData, membersWithEmployeeRole)) {
        setErrorMessage(EMPLOYEE_EXISTS_MESSAGE);
        return;
      }

      if (isNewEmployee) {
        openNewEmployeeAadhaar(mobileNumber);
        return;
      }

      navigate(ROUTES.employeeWorkAssignment, {
        state: {
          ...employmentEntryState,
          memberId: selectedMember.memberId,
          memberName: selectedMember.name,
          employeeName: selectedMember.name,
          employeePhoneNumber: mobileNumber,
          isNewEmployee: false,
        },
      });
      handleClose();
    } catch (error) {
      setErrorMessage(error?.message || "Failed to validate employee.");
    }
  };

  const handleSkipAadhaar = () => {
    setIsAadhaarModalOpen(false);
    navigate(ROUTES.employmentEntry, {
      state: {
        ...employmentEntryState,
        isNewEmployee: true,
      },
    });
  };

  const handleAadhaarVerified = ({ aadhaarType, ocrMetadata, aadhaarPhoto, aadhaarFileName } = {}) => {
    setIsAadhaarModalOpen(false);
    navigate(ROUTES.employmentEntry, {
      state: {
        ...employmentEntryState,
        isNewEmployee: true,
        aadhaarType,
        ocrMetadata,
        aadhaarPhoto,
        aadhaarFileName,
      },
    });
  };

  return (
    <>
      <Modal
        open={open}
        onClose={handleClose}
        maxWidth={false}
        PaperProps={{ sx: { borderRadius: 3, width: 700 } }}
      >
        <Box component="form" onSubmit={handleSubmit} sx={{ p: 3, minHeight: 260 }}>
          <Stack spacing={3} sx={{ height: "100%" }} justifyContent="space-between">
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Add Employees
              </Typography>
              <IconButton aria-label="Close" type="button" onClick={handleClose}>
                <Close />
              </IconButton>
            </Stack>
            <Divider />
            {errorMessage ? <Alert severity="error">{errorMessage}</Alert> : null}
            <Stack direction="row" spacing={2} flexWrap="wrap" alignItems="flex-start">
              <TextField
                label="Mobile Number"
                value={mobileNumber}
                onChange={handleMobileChange}
                error={Boolean(mobileError)}
                helperText={mobileError}
                inputProps={{
                  inputMode: "numeric",
                  maxLength: 10,
                  "data-testid": "add-employee-mobile-number",
                }}
                sx={{
                  width: 240,
                  "& .MuiOutlinedInput-root": {
                    boxShadow: "0px 2px 6px 0px rgba(0,0,0,0.2)",
                    borderRadius: "4px",
                  },
                }}
              />
              <TextField
                select
                label="Name"
                value={selectedMemberId}
                onChange={handleMemberSelection}
                InputLabelProps={selectedMemberId ? { shrink: true } : undefined}
                inputProps={{ "data-testid": "add-employee-name" }}
                sx={{
                  width: 240,
                  "& .MuiOutlinedInput-root": {
                    boxShadow: "0px 2px 6px 0px rgba(0,0,0,0.2)",
                    borderRadius: "4px",
                  },
                }}
              >
                <MenuItem value={NEW_MEMBER_VALUE}>Add New Employee</MenuItem>
                {members.map((member) => (
                  <MenuItem key={member.memberId} value={member.memberId}>
                    {member.name}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Button
                variant="outlined"
                type="button"
                endIcon={<Cancel />}
                onClick={() => setIsCancelConfirmOpen(true)}
                sx={{
                  ...outlinedButtonSx,
                  color: "#072e77",
                  borderColor: "#072e77",
                  "&:hover": { borderColor: "#072e77", backgroundColor: "rgba(7, 46, 119, 0.04)" },
                }}
              >
                Cancel
              </Button>
              <Button
                variant="outlined"
                type="submit"
                endIcon={<Save />}
                sx={{
                  ...outlinedButtonSx,
                  color: "#072e77",
                  borderColor: "#072e77",
                  "&:hover": { borderColor: "#072e77", backgroundColor: "rgba(7, 46, 119, 0.04)" },
                }}
              >
                {isNewEmployee ? "Add New Employee" : "Next"}
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Modal>
      <ConfirmationModal
        open={isCancelConfirmOpen}
        title="Are you sure you want to leave this page?"
        message=""
        confirmLabel="No"
        cancelLabel="Yes"
        onClose={() => {
          setIsCancelConfirmOpen(false);
          handleClose();
        }}
        onConfirm={() => setIsCancelConfirmOpen(false)}
      />
      <SelectAadhaarTypeSection
        open={isAadhaarModalOpen}
        phoneNumber={newEmployeeMobile}
        onClose={() => setIsAadhaarModalOpen(false)}
        onSkip={handleSkipAadhaar}
        onVerified={handleAadhaarVerified}
      />
    </>
  );
};

export default AddEmployeeModal;

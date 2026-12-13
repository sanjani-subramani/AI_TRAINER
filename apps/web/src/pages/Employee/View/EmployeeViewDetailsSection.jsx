import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Grid, Stack, Tooltip, Typography } from "@mui/material";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";
import {
  EMPLOYEE_EDIT_DENIED_TOOLTIP,
  EmployeeViewDetailItem,
  EmployeeViewEditIconButton,
  EmployeeViewSectionCard,
} from "./EmployeeViewSectionCard";
import { ChangeEmployeeStatusModal } from "../List/ChangeEmployeeStatusModal";
import { ConfirmationModal } from "../../../components/shared/ConfirmationModal";
import { ROUTES } from "../../../utils/constants";
import { hasPermission } from "../../../utils/permissionUtils";

const EMPLOYEE_INFO_FIELDS = [
  { label: "Employee ID", key: "employeeId" },
  { label: "Email ID", key: "emailId" },
  { label: "Department", key: "department" },
  { label: "Sub department", key: "subDepartment" },
  { label: "Designation", key: "designation" },
  { label: "Level", key: "level" },
  { label: "Joining date", key: "joiningDate" },
  { label: "Status", key: "status" },
  { label: "Roles & permissions", key: "rolesPermissions" },
  { label: "Bank name", key: "bankName" },
  { label: "Bank account no", key: "bankAccNo" },
  { label: "IFSC", key: "ifsc" },
  { label: "Provident fund no", key: "providentFundNo" },
  { label: "Grade", key: "grade" },
  { label: "ESIC IP", key: "esicIp" },
];

const WORKING_LOCATION_FIELDS = [
  { label: "Working at branch", key: "branch" },
  { label: "Working at route", key: "route" },
];

const EXECUTION_FIELDS = [
  { label: "Department", key: "department" },
  { label: "Sub department", key: "subDepartment" },
  { label: "Execution at branch", key: "branchName" },
  { label: "Execution at route", key: "hierarchyRouteCode" },
  { label: "Minimum target", key: "exeMinimumTarget" },
];

const SUPERVISION_FIELDS = [
  { label: "Department", key: "department" },
  { label: "Sub department", key: "subDepartment" },
  { label: "Hierarchy level", key: "hierarchyLevel" },
  { label: "Hierarchy value", key: "hierarchyValue" },
  { label: "Minimum target", key: "minimumTarget" },
];

const ORDINALS = ["1st", "2nd", "3rd"];
const ordinalLabel = (index) => ORDINALS[index] ?? `${index + 1}th`;

const formatEmail = (emailId) => {
  if (!emailId) {
    return "";
  }
  return emailId.includes("@") ? emailId : `${emailId}@mykcpl.com`;
};

const resolveFieldValue = (field, source) => {
  const value = source?.[field.key];
  return field.key === "emailId" ? formatEmail(value) : value;
};

const resolveFields = (fields, source) =>
  fields
    .map((field) => ({ ...field, value: resolveFieldValue(field, source) }))
    .filter((field) => field.value);

const FieldGrid = ({ fields, source }) => {
  const resolved = resolveFields(fields, source);
  if (resolved.length === 0) {
    return null;
  }

  return (
    <Grid container rowSpacing={2} columnSpacing={2}>
      {resolved.map((field) => (
        <Grid item xs={12} sm={6} md={3} key={field.key}>
          <EmployeeViewDetailItem label={field.label} value={field.value} />
        </Grid>
      ))}
    </Grid>
  );
};

const deriveEmployeeType = (employeeId) => {
  const code = String(employeeId || "").toUpperCase();
  if (code.startsWith("KCEP")) {
    return "Part time";
  }
  if (code.startsWith("KCAD")) {
    return "Agent";
  }
  return "Full time";
};

export const EmployeeViewDetailsSection = ({
  employee,
  employeeName = "",
  employeePhoneNumber = "",
  onStatusChanged = null,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [isEditConfirmOpen, setIsEditConfirmOpen] = useState(false);

  // Actions are shown when available for this employee, but only enabled with the matching permission.
  const isEditable = Boolean(employee?.id);
  const canEdit = isEditable && hasPermission("employee-edit");
  const isStatusChangeable = typeof onStatusChanged === "function";
  const canChangeStatus = isStatusChangeable && hasPermission("employee-delete");
  const isDeactivated = String(employee?.status || "").toUpperCase() === "DEACTIVATE";

  const infoFields = resolveFields(EMPLOYEE_INFO_FIELDS, employee);
  const workingFields = resolveFields(WORKING_LOCATION_FIELDS, employee);
  const executions = employee?.executions ?? [];
  const supervisions = employee?.supervisions ?? [];

  const handleEditClick = () => {
    setIsEditConfirmOpen(true);
  };

  const handleConfirmEdit = () => {
    setIsEditConfirmOpen(false);
    navigate(ROUTES.employeeWorkAssignment, {
      state: {
        from: location.pathname,
        employeeDbId: employee?.id,
        employeeCode: employee?.employeeId,
        memberId: employee?.memberId,
        employeeName,
        employeePhoneNumber,
        editEmployeeSnapshot: {
          employeeType: deriveEmployeeType(employee?.employeeId),
          employeeInfo: {
            emailId: employee?.rawEmailId,
            department: employee?.department,
            subDepartment: employee?.subDepartment,
            designation: employee?.designation,
            designationLevel: employee?.level,
            joiningDate: employee?.rawJoiningDate,
            bankName: employee?.bankName,
            bankAccNo: employee?.bankAccNo,
            ifsc: employee?.ifsc,
            providentFundNo: employee?.providentFundNo,
            grade: employee?.grade,
            esicIp: employee?.esicIp,
          },
          workingLocation: { branch: employee?.branch || "", route: employee?.route || "" },
          executions,
          supervisions,
        },
      },
    });
  };

  const infoCardAction =
    isEditable || isStatusChangeable ? (
      <Stack direction="row" spacing={1} alignItems="center">
        {isStatusChangeable ? (
          <Tooltip title={!canChangeStatus ? "You do not have permission to change employee status" : ""}>
            <span>
              <Button
                variant="outlined"
                size="small"
                disabled={isDeactivated || !canChangeStatus}
                endIcon={<PowerSettingsNewIcon fontSize="small" />}
                onClick={() => setIsStatusModalOpen(true)}
                sx={{
                  textTransform: "none",
                  fontSize: 12,
                  fontWeight: 600,
                  height: 26,
                  borderRadius: "5px",
                  color: "#072e77",
                  borderColor: "#072e77",
                  "&:hover": { borderColor: "#072e77", backgroundColor: "rgba(7, 46, 119, 0.04)" },
                }}
              >
                Deactivate
              </Button>
            </span>
          </Tooltip>
        ) : null}
        {isEditable ? (
          <EmployeeViewEditIconButton
            disabled={!canEdit}
            aria-label="Edit employee information"
            onClick={handleEditClick}
          />
        ) : null}
      </Stack>
    ) : null;

  return (
    <Stack spacing={2.75}>
      <EmployeeViewSectionCard title="Employee information" action={infoCardAction}>
        {infoFields.length > 0 ? (
          <FieldGrid fields={EMPLOYEE_INFO_FIELDS} source={employee} />
        ) : (
          <Typography variant="body2" color="text.secondary">
            No employee details available.
          </Typography>
        )}
      </EmployeeViewSectionCard>

      {workingFields.length > 0 ? (
        <EmployeeViewSectionCard title="Working location">
          <FieldGrid fields={WORKING_LOCATION_FIELDS} source={employee} />
        </EmployeeViewSectionCard>
      ) : null}

      {executions.length > 0 ? (
        <EmployeeViewSectionCard title="Execution for">
          <Stack spacing={2.5}>
            {executions.map((execution, index) => (
              <Stack key={`execution-${index}`} spacing={1.5}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  {`${ordinalLabel(index)} Execution`}
                </Typography>
                <FieldGrid fields={EXECUTION_FIELDS} source={execution} />
              </Stack>
            ))}
          </Stack>
        </EmployeeViewSectionCard>
      ) : null}

      {supervisions.length > 0 ? (
        <EmployeeViewSectionCard title="Supervision for">
          <Stack spacing={2.5}>
            {supervisions.map((supervision, index) => (
              <Stack key={`supervision-${index}`} spacing={1.5}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  {`${ordinalLabel(index)} Supervision`}
                </Typography>
                <FieldGrid fields={SUPERVISION_FIELDS} source={supervision} />
              </Stack>
            ))}
          </Stack>
        </EmployeeViewSectionCard>
      ) : null}

      {canChangeStatus ? (
        <ChangeEmployeeStatusModal
          open={isStatusModalOpen}
          onClose={() => setIsStatusModalOpen(false)}
          employee={{
            id: employee?.id,
            status: employee?.status,
            employeeId: employee?.employeeId,
            employeeName,
          }}
          onSuccess={onStatusChanged}
        />
      ) : null}

      <ConfirmationModal
        open={isEditConfirmOpen}
        title="Are you sure you want to edit employee information?"
        message="You will be taken to the Employee Information screen to make changes."
        confirmLabel="Continue"
        cancelLabel="Cancel"
        onClose={() => setIsEditConfirmOpen(false)}
        onConfirm={handleConfirmEdit}
      />
    </Stack>
  );
};

export default EmployeeViewDetailsSection;

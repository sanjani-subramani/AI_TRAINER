import {
  Box,
  MenuItem,
  TextField,
} from "@mui/material";
import { entryFieldSx, fieldCellSx } from "./entryFieldStyles";

const OCCUPATION_OPTIONS = [
  { value: "Employee", label: "Employee" },
  { value: "Business", label: "Business" },
  { value: "Other", label: "Other" }
];

const normalizeError = (err) => {
  if (!err) return { isError: false, message: undefined };
  if (typeof err === "object") return { isError: Boolean(err.isError), message: err.message || undefined };
  return { isError: true, message: err };
};

export const PersonalOccupationIncomeSection = ({
  occupation: occupationProp,
  onOccupationChange,
  occupationError = null,
  annualIncome: annualIncomeProp,
  onAnnualIncomeChange,
  annualIncomeError = null,
  email: emailProp,
  onEmailChange,
  emailError = "",
  altPhoneNumber: altPhoneNumberProp,
  onAltPhoneNumberChange,
  altPhoneError = "",
}) => {
  const isOccupationControlled = typeof onOccupationChange === "function";
  const resolvedOccupation = isOccupationControlled
    ? occupationProp ?? ""
    : occupationProp ?? "";
  const isAnnualIncomeControlled = typeof onAnnualIncomeChange === "function";
  const isEmailControlled = typeof onEmailChange === "function";
  const isAltPhoneControlled = typeof onAltPhoneNumberChange === "function";

  return (
    <>
      <Box sx={fieldCellSx}>
        <TextField
          select
          fullWidth
          label="Occupation"
          error={normalizeError(occupationError).isError}
          helperText={normalizeError(occupationError).message}
          {...(isOccupationControlled
            ? { value: resolvedOccupation, onChange: (event) => onOccupationChange(event.target.value) }
            : { defaultValue: resolvedOccupation })}
          sx={entryFieldSx}
          inputProps={{ "data-id": "occupation-select" }}
        >
          {OCCUPATION_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      <Box sx={fieldCellSx}>
        <TextField
          fullWidth
          label="Annual income"
          inputProps={{ inputMode: "numeric" }}
          error={normalizeError(annualIncomeError).isError}
          helperText={normalizeError(annualIncomeError).message}
          {...(isAnnualIncomeControlled
            ? {
                value: annualIncomeProp ?? "",
                onChange: (event) => onAnnualIncomeChange(event.target.value.replace(/\D/g, "")),
              }
            : {})}
          sx={entryFieldSx}
        />
      </Box>
      <Box sx={fieldCellSx}>
        <TextField
          fullWidth
          type="email"
          label="Email-id (optional)"
          {...(isEmailControlled
            ? { value: emailProp ?? "", onChange: (event) => onEmailChange(event.target.value) }
            : {})}
          error={normalizeError(emailError).isError}
          helperText={normalizeError(emailError).message}
          sx={entryFieldSx}
        />
      </Box>
      <Box sx={fieldCellSx}>
        <TextField
          fullWidth
          type="tel"
          label="Alternate phone number (optional)"
          error={normalizeError(altPhoneError).isError}
          helperText={normalizeError(altPhoneError).message}
          inputProps={{ maxLength: 10, inputMode: "numeric" }}
          {...(isAltPhoneControlled
            ? {
                value: altPhoneNumberProp ?? "",
                onChange: (event) =>
                  onAltPhoneNumberChange(event.target.value.replace(/\D/g, "").slice(0, 10)),
              }
            : {})}
          sx={entryFieldSx}
        />
      </Box>
    </>
  );
};

export default PersonalOccupationIncomeSection;

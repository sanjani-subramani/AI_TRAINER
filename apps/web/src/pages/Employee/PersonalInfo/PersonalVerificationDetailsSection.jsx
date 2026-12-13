import FileUploadIcon from "@mui/icons-material/FileUpload";
import {
  Box,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { entryFieldSx, fieldCellSx, iconUploadButtonSx } from "./entryFieldStyles";
import UploadFileButton from "./UploadFileButton";

const GENDER_OPTIONS = ["Male", "Female", "Other"];

const normalizeError = (err) => {
  if (!err) return { isError: false, message: undefined };
  if (typeof err === "object") return { isError: Boolean(err.isError), message: err.message || undefined };
  return { isError: true, message: err };
};

export const PersonalVerificationDetailsSection = ({
  ocr = {},
  gender: genderProp,
  onGenderChange,
  genderError = null,
  dateOfBirth: dateOfBirthProp,
  onDateOfBirthChange,
  dobError = "",
  age: ageProp,
  onAgeChange,
  panNumber: panNumberProp,
  onPanNumberChange,
  panError = "",
  branchOptions = [],
  createdBranch: createdBranchProp,
  onCreatedBranchChange,
  createdBranchError = null,
  onPanFileSelect,
  onPanFileDelete,
  onUploadError,
  panFileError = null,
  panFileName = "",
  panPreviewUrl = "",
  panMimeType = "",
}) => {
  const isGenderControlled = typeof onGenderChange === "function";
  const resolvedGender = isGenderControlled
    ? genderProp ?? ""
    : genderProp ?? ocr.gender ?? "";
  const isDobControlled = typeof onDateOfBirthChange === "function";
  const isAgeControlled = typeof onAgeChange === "function";
  const resolvedAge = isAgeControlled ? ageProp ?? "" : ocr.age || "";
  const isPanControlled = typeof onPanNumberChange === "function";
  const resolvedPanNumber = isPanControlled ? panNumberProp ?? "" : "";
  const isCreatedBranchControlled = typeof onCreatedBranchChange === "function";
  const resolvedCreatedBranch = isCreatedBranchControlled ? createdBranchProp ?? "" : "";

  return (
    <>
      <Box sx={fieldCellSx}>
        <TextField
          select
          fullWidth
          label="Gender"
          error={normalizeError(genderError).isError}
          helperText={normalizeError(genderError).message}
          {...(isGenderControlled
            ? { value: resolvedGender, onChange: (event) => onGenderChange(event.target.value) }
            : { defaultValue: resolvedGender })}
          sx={entryFieldSx}
          inputProps={{ "data-id": "gender-select" }}
        >
          {GENDER_OPTIONS.map((option) => (
            <MenuItem key={option} value={option}>
              {option}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      <Box sx={{ ...fieldCellSx, display: "flex" }}>
        <Box sx={{ flex: 9, minWidth: 0, maxWidth: 320, mr: "10px" }}>
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DatePicker
              label="Date of Birth"
              format="DD/MM/YYYY"
              disableFuture
              {...(isDobControlled
                ? { value: dateOfBirthProp ?? null, onChange: (newValue) => onDateOfBirthChange(newValue) }
                : {})}
              slotProps={{
                textField: {
                  fullWidth: true,
                  required: true,
                  error: normalizeError(dobError).isError,
                  helperText: normalizeError(dobError).message,
                  sx: entryFieldSx,
                },
              }}
            />
          </LocalizationProvider>
        </Box>
        <Box sx={{ flex: 3, minWidth: 0 }}>
          <TextField
            fullWidth
            type="number"
            label="Age"
            {...(isAgeControlled
              ? { value: resolvedAge, onChange: (event) => onAgeChange(event.target.value) }
              : { defaultValue: resolvedAge })}
            InputLabelProps={resolvedAge ? { shrink: true } : undefined}
            sx={entryFieldSx}
          />
        </Box>
      </Box>
      <Box sx={fieldCellSx}>
        <TextField
          select
          fullWidth
          label="Created branch"
          error={normalizeError(createdBranchError).isError}
          helperText={normalizeError(createdBranchError).message}
          {...(isCreatedBranchControlled
            ? { value: resolvedCreatedBranch, onChange: (event) => onCreatedBranchChange(event.target.value) }
            : { value: "" })}
          SelectProps={{
            MenuProps: {
              PaperProps: {
                sx: {
                  maxHeight: 260,
                },
              },
            },
          }}
          sx={entryFieldSx}
        >
          {branchOptions.map((branch) => (
            <MenuItem key={branch.id} value={branch.name}>
              {branch.name}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      <Box sx={{ ...fieldCellSx, display: "flex", alignItems: "flex-start" }}>
        <Box sx={{ flex: "1 1 auto", minWidth: 0, maxWidth: 320, mr: "10px" }}>
          <TextField
            fullWidth
            label="Pan number (optional)"
            {...(isPanControlled
              ? {
                  value: resolvedPanNumber,
                  onChange: (event) =>
                    onPanNumberChange(
                      event.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, "")
                        .slice(0, 10),
                    ),
                }
              : {})}
            error={normalizeError(panError).isError}
            helperText={normalizeError(panError).message}
            inputProps={{ maxLength: 10 }}
            sx={entryFieldSx}
          />
        </Box>
        <Box sx={{ flex: "0 0 auto", display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          <UploadFileButton
            aria-label={panFileName ? `PAN file uploaded: ${panFileName}` : "Upload"}
            title={panFileName || undefined}
            onFileSelect={onPanFileSelect}
            onFileDelete={onPanFileDelete}
            onError={onUploadError}
            fileName={panFileName}
            previewUrl={panPreviewUrl}
            mimeType={panMimeType}
            iconError={normalizeError(panFileError).isError}
            sx={iconUploadButtonSx}
          >
            <FileUploadIcon />
          </UploadFileButton>
          {normalizeError(panFileError).message ? (
            <Typography
              variant="caption"
              sx={{
                color: "error.main",
                fontWeight: 600,
                fontSize: "11px",
                lineHeight: 1.2,
                mt: 0.5,
                textAlign: "right",
              }}
            >
              {normalizeError(panFileError).message}
            </Typography>
          ) : null}
        </Box>
      </Box>
    </>
  );
};

export default PersonalVerificationDetailsSection;

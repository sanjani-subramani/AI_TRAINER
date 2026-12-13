import { Box, MenuItem, TextField } from "@mui/material";
import { entryFieldSx, fieldCellSx } from "./entryFieldStyles";

const employmentTypeOptions = [
  { value: "Private", label: "Private" },
  { value: "Government", label: "Government" },
  { value: "Other", label: "Other" }
];

const ALPHA_SPACE_REGEX = /^[a-zA-Z\s]+$/;

const blockNonAlphaSpaceKey = (event) => {
  if (event.key.length === 1 && !ALPHA_SPACE_REGEX.test(event.key)) {
    event.preventDefault();
  }
};

const textFields = [
  { key: "department", label: "Department or company name", alphaOnly: true },
  { key: "designation", label: "Designation", alphaOnly: true },
  { key: "ctc", label: "Ctc", numericOnly: true },
];

const normalizeError = (err) => {
  if (!err) return { isError: false, message: undefined };
  if (typeof err === "object") return { isError: Boolean(err.isError), message: err.message || undefined };
  return { isError: true, message: err };
};

const EmploymentPositionSection = ({ values = {}, onFieldChange, errors = {} }) => {
  const isControlled = typeof onFieldChange === "function";
  const typeErr = normalizeError(errors.type);

  return (
    <>
      <Box sx={fieldCellSx}>
        <TextField
          select
          fullWidth
          label="Type of employment"
          error={typeErr.isError}
          helperText={typeErr.message}
          {...(isControlled
            ? {
                value: values.type ?? "",
                onChange: (event) => onFieldChange("type", event.target.value),
              }
            : { value: "" })}
          sx={entryFieldSx}
        >
          {employmentTypeOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      {textFields.map((field) => {
        const fieldErr = normalizeError(errors[field.key]);

        return (
          <Box key={field.label} sx={fieldCellSx}>
            <TextField
              fullWidth
              variant="outlined"
              label={field.label}
              error={fieldErr.isError}
              helperText={fieldErr.message}
              {...(field.alphaOnly ? { onKeyDown: blockNonAlphaSpaceKey } : {})}
              inputProps={field.numericOnly ? { inputMode: "numeric" } : undefined}
              {...(isControlled
                ? {
                    value: values[field.key] ?? "",
                    onChange: (event) =>
                      onFieldChange(
                        field.key,
                        field.numericOnly ? event.target.value.replace(/\D/g, "") : event.target.value,
                      ),
                  }
                : {})}
              sx={entryFieldSx}
            />
          </Box>
        );
      })}
    </>
  );
};

export default EmploymentPositionSection;

import { Box, MenuItem, TextField } from "@mui/material";
import { entryFieldSx, fieldCellSx } from "./entryFieldStyles";

export const BUSINESS_DOCUMENT_TYPE_OPTIONS = [
  { value: "Establishment certificate", label: "Establishment certificate" },
  { value: "Licence certificate", label: "Licence certificate" },
  { value: "GST certificate", label: "GST certificate" },
  { value: "IT returns", label: "IT returns" },
];

const textFields = [
  { key: "firm", label: "Firm Name" },
  { key: "nature", label: "Nature of business" },
  { key: "turnOver", label: "Annual turnover", numericOnly: true },
  { key: "gstNumber", label: "GST number (optional)" },
];

const normalizeError = (err) => {
  if (!err) return { isError: false, message: undefined };
  if (typeof err === "object") return { isError: Boolean(err.isError), message: err.message || undefined };
  return { isError: true, message: err };
};

const EmploymentBusinessSection = ({ values = {}, onFieldChange, errors = {} }) => {
  const isControlled = typeof onFieldChange === "function";
  const documentTypeErr = normalizeError(errors.documentType);

  return (
    <>
      {textFields.map((field) => {
        const fieldErr = normalizeError(errors[field.key]);

        return (
          <Box key={field.key} sx={fieldCellSx}>
            <TextField
              fullWidth
              variant="outlined"
              label={field.label}
              error={fieldErr.isError}
              helperText={fieldErr.message}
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
      <Box sx={fieldCellSx}>
        <TextField
          select
          fullWidth
          label="Document type (optional)"
          error={documentTypeErr.isError}
          helperText={documentTypeErr.message}
          {...(isControlled
            ? {
                value: values.documentType ?? "",
                onChange: (event) => onFieldChange("documentType", event.target.value),
              }
            : { value: "" })}
          sx={entryFieldSx}
        >
          {BUSINESS_DOCUMENT_TYPE_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      </Box>
    </>
  );
};

export default EmploymentBusinessSection;

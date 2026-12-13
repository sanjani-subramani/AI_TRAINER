import { Box, TextField } from "@mui/material";
import { entryFieldSx, fieldCellSx } from "./entryFieldStyles";

const fields = [
  { key: "district", label: "District" },
  { key: "state", label: "State" },
  { key: "country", label: "Country" },
];

const ALPHA_SPACE_REGEX = /^[a-zA-Z\s]+$/;

const blockNonAlphaSpaceKey = (event) => {
  if (event.key.length === 1 && !ALPHA_SPACE_REGEX.test(event.key)) {
    event.preventDefault();
  }
};

const normalizeError = (err) => {
  if (!err) return { isError: false, message: undefined };
  if (typeof err === "object") return { isError: Boolean(err.isError), message: err.message || undefined };
  return { isError: true, message: err };
};

const PermanentAddressRegionSection = ({ values = {}, onFieldChange, errors = {} }) => {
  const isControlled = typeof onFieldChange === "function";

  return (
    <>
      {fields.map((field) => {
        const errObj = normalizeError(errors[field.key]);

        return (
          <Box key={field.label} sx={fieldCellSx}>
            <TextField
              fullWidth
              variant="outlined"
              label={field.label}
              onKeyDown={blockNonAlphaSpaceKey}
              error={errObj.isError}
              helperText={errObj.message}
              {...(isControlled
                ? {
                    value: values[field.key] ?? "",
                    onChange: (event) => onFieldChange(field.key, event.target.value),
                    InputLabelProps: values[field.key] ? { shrink: true } : undefined,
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

export default PermanentAddressRegionSection;

import { Box, TextField } from "@mui/material";
import { entryFieldSx, fieldCellSx } from "./entryFieldStyles";

const fields = [
  { key: "doorNo", label: "Res.Door No." },
  { key: "landmark", label: "Land mark" },
  { key: "address", label: "Street" },
  { key: "pincode", label: "Pin code" },
  { key: "city", label: "City", alphaOnly: true },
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

export const PermanentAddressStreetSection = ({ ocr = {}, values = {}, onFieldChange, errors = {} }) => {
  const isControlled = typeof onFieldChange === "function";

  return (
    <>
      {fields.map((field) => {
        const ocrDefault = ocr[field.key] || "";
        const resolvedValue = isControlled ? values[field.key] ?? "" : ocrDefault;
        const errObj = normalizeError(errors[field.key]);

        return (
          <Box key={field.label} sx={fieldCellSx}>
            <TextField
              fullWidth
              variant="outlined"
              label={field.label}
              autoComplete="off"
              {...(field.alphaOnly ? { onKeyDown: blockNonAlphaSpaceKey } : {})}
              error={errObj.isError}
              helperText={errObj.message}
              {...(isControlled
                ? {
                    value: resolvedValue,
                    onChange: (event) =>
                      onFieldChange(
                        field.key,
                        field.key === "pincode"
                          ? event.target.value.replace(/\D/g, "").slice(0, 6)
                          : event.target.value,
                      ),
                  }
                : { defaultValue: resolvedValue })}
              InputLabelProps={resolvedValue ? { shrink: true } : undefined}
              inputProps={field.key === "pincode" ? { autoComplete: "off", inputMode: "numeric", maxLength: 6 } : undefined}
              sx={entryFieldSx}
            />
          </Box>
        );
      })}
    </>
  );
};

export default PermanentAddressStreetSection;

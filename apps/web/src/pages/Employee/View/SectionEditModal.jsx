import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Close from "@mui/icons-material/Close";
import Save from "@mui/icons-material/Save";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs from "dayjs";
import { Modal } from "../../../components/ui/Modal";

const standardBtnSx = {
  textTransform: "none",
  minHeight: 46,
  px: 2.5,
  borderRadius: "5px",
  fontWeight: 600,
  color: "#072e77",
  borderColor: "#072e77",
  bgcolor: "#ffffff",
  "&:hover": { borderColor: "#072e77", backgroundColor: "rgba(7, 46, 119, 0.04)" },
};

export const SectionEditModal = ({ open, title, fields, initialValues, onClose, onSave }) => {
  const [values, setValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!open) {
      return;
    }
    const next = {};
    fields.forEach((field) => {
      const initial = initialValues?.[field.key] ?? "";
      // Stored values can differ in case from the option values (e.g. "MALE" vs "Male").
      const matchedOption =
        field.type === "select"
          ? (field.options || []).find(
              (option) => String(option.value).toLowerCase() === String(initial).trim().toLowerCase()
            )
          : null;
      next[field.key] = matchedOption ? matchedOption.value : initial;
    });
    setValues(next);
    setError("");
    setFieldErrors({});
  }, [open, fields, initialValues]);

  const handleChange = (key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleClose = () => {
    if (saving) return;
    onClose?.();
  };

  const handleSave = async () => {
    const nextErrors = {};
    fields.forEach((field) => {
      const rawVal = values[field.key];
      const val = typeof rawVal === "string" ? rawVal.trim() : rawVal != null ? String(rawVal).trim() : "";
      if (field.required && !val) {
        nextErrors[field.key] = `${field.label} is required`;
      } else if (field.key === "pincode" && field.required && val.length !== 6) {
        nextErrors[field.key] = "Pin code must be 6 digits";
      } else if (field.exactLength && val && val.length !== field.exactLength) {
        nextErrors[field.key] = `${field.label} must be ${field.exactLength} digits`;
      }
    });

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onSave(values);
      onClose?.();
    } catch (saveError) {
      setError(saveError?.message || "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={handleClose} maxWidth={false} PaperProps={{ sx: { borderRadius: "10px", width: 840 } }}>
      <Box sx={{ p: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography sx={{ fontSize: 20, fontWeight: 600, lineHeight: "28px" }}>{title}</Typography>
          <IconButton aria-label="Close" onClick={handleClose} disabled={saving} sx={{ color: "#A7A7A7" }}>
            <Close />
          </IconButton>
        </Stack>
        <Divider sx={{ my: 2 }} />
        {error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : null}
        <Grid container rowSpacing={3} columnSpacing={2}>
          {fields.map((field) => (
            <Grid item xs={12} sm={6} md={field.md || 3} key={field.key}>
              {field.type === "select" ? (
                <TextField
                  select
                  fullWidth
                  label={field.label}
                  value={values[field.key] ?? ""}
                  onChange={(event) => handleChange(field.key, event.target.value)}
                  disabled={saving}
                  error={Boolean(fieldErrors[field.key])}
                  helperText={fieldErrors[field.key]}
                >
                  {(field.options || []).map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
              ) : field.type === "date" ? (
                <LocalizationProvider dateAdapter={AdapterDayjs}>
                  <DatePicker
                    label={field.label}
                    format="DD/MM/YYYY"
                    value={values[field.key] && dayjs(values[field.key]).isValid() ? dayjs(values[field.key]) : null}
                    onChange={(newValue) =>
                      handleChange(field.key, newValue && newValue.isValid() ? newValue.toISOString() : "")
                    }
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        disabled: saving,
                        error: Boolean(fieldErrors[field.key]),
                        helperText: fieldErrors[field.key],
                      },
                    }}
                  />
                </LocalizationProvider>
              ) : (
                <TextField
                  fullWidth
                  label={field.label}
                  InputLabelProps={{ shrink: true }}
                  value={values[field.key] ?? ""}
                  onChange={(event) =>
                    handleChange(
                      field.key,
                      field.numeric ? event.target.value.replace(/\D/g, "") : event.target.value,
                    )
                  }
                  disabled={saving}
                  inputProps={
                    field.numeric
                      ? {
                          inputMode: "numeric",
                          maxLength: field.key === "pincode" ? 6 : field.exactLength,
                        }
                      : undefined
                  }
                  error={Boolean(fieldErrors[field.key])}
                  helperText={fieldErrors[field.key]}
                />
              )}
            </Grid>
          ))}
        </Grid>
        <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ mt: 3 }}>
          <Button variant="outlined" endIcon={<Close />} onClick={handleClose} disabled={saving} sx={standardBtnSx}>
            Cancel
          </Button>
          <Button variant="outlined" endIcon={<Save />} onClick={handleSave} disabled={saving} sx={standardBtnSx}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </Stack>
      </Box>
    </Modal>
  );
};

export default SectionEditModal;

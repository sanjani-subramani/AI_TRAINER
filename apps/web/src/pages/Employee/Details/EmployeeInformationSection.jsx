import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import {
  Box,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  TextField,
} from "@mui/material";

const fields = [
  {
    type: "readonly",
    label: "Employee ID",
    value: "123456",
    action: "edit",
  },
  {
    type: "email",
    label: "Email ID",
    value: "text",
    suffix: "@mykcpl.com",
  },
  {
    type: "select",
    label: "Department (Main)",
    value: "Sales",
    options: ["Sales"],
  },
  {
    type: "select",
    label: "Department (Sub)",
    value: "Direct sales",
    options: ["Direct sales"],
  },
];

const sharedTextFieldProps = {
  fullWidth: true,
  size: "small",
  variant: "outlined",
  InputLabelProps: { shrink: true },
  sx: {
    "& .MuiOutlinedInput-root": {
      height: 56,
      borderRadius: 1,
      backgroundColor: "common.white",
      fontSize: 14,
      "& input": {
        py: 0,
      },
    },
    "& .MuiInputLabel-root": {
      fontSize: 12,
    },
  },
};

const EmployeeInformationSection = () => {
  return (
    <Box component="section" width="100%">
      <Box sx={{ width: "100%" }}>
        <Grid container spacing={2.5}>
          {fields.map((field) => (
            <Grid key={field.label} size={{ xs: 12, sm: 6, md: 3 }}>
              {field.type === "readonly" ? (
                <TextField
                  {...sharedTextFieldProps}
                  label={field.label}
                  value={field.value}
                  slotProps={{
                    input: {
                      readOnly: true,
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            edge="end"
                            size="small"
                            aria-label="edit employee id"
                          >
                            <EditOutlinedIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              ) : null}

              {field.type === "email" ? (
                <TextField
                  {...sharedTextFieldProps}
                  label={field.label}
                  value={field.value}
                  placeholder="text"
                  slotProps={{
                    htmlInput: {
                      "aria-label": field.label,
                    },
                    input: {
                      endAdornment: (
                        <InputAdornment
                          position="end"
                          sx={{ color: "text.secondary", fontSize: 14 }}
                        >
                          {field.suffix}
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              ) : null}

              {field.type === "select" ? (
                <TextField
                  {...sharedTextFieldProps}
                  select
                  label={field.label}
                  value={field.value}
                  slotProps={{
                    select: {
                      IconComponent: KeyboardArrowDownIcon,
                      displayEmpty: false,
                      inputProps: {
                        "aria-label": field.label,
                      },
                    },
                  }}
                >
                  {field.options.map((option) => (
                    <MenuItem key={option} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </TextField>
              ) : null}
            </Grid>
          ))}
        </Grid>
      </Box>
    </Box>
  );
};

export default EmployeeInformationSection;

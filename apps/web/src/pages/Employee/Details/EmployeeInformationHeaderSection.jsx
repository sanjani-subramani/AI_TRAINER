import {
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
} from "@mui/material";

const fields = [
  {
    type: "select",
    label: "Designation",
    value: "Manager",
    options: ["Manager"],
  },
  {
    type: "text",
    label: "Level",
    value: "Level 3",
    readOnly: true,
  },
  {
    type: "date",
    label: "Joining Date",
    value: "06/00/2017",
    readOnly: true,
  },
];

const outlinedFieldSx = {
  "& .MuiOutlinedInput-root": {
    height: 56,
    borderRadius: 1,
    backgroundColor: "common.white",
  },
  "& .MuiInputLabel-root": {
    backgroundColor: "common.white",
    px: 0.5,
  },
};

const EmployeeInformationHeaderSection = () => {
  return (
    <Box component="section" width="100%">
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={{ xs: 2, md: 0 }}
        useFlexGap
        divider={
          <Box
            aria-hidden="true"
            sx={{
              display: { xs: "none", md: "block" },
              width: "1px",
              alignSelf: "stretch",
              backgroundColor: "divider",
            }}
          />
        }
      >
        {fields.map((field) => (
          <Box key={field.label} flex={1} minWidth={0}>
            {field.type === "select" ? (
              <FormControl fullWidth variant="outlined" sx={outlinedFieldSx}>
                <InputLabel>{field.label}</InputLabel>
                <Select
                  label={field.label}
                  value={field.value}
                  displayEmpty
                  inputProps={{ "aria-label": field.label }}
                >
                  {field.options.map((option) => (
                    <MenuItem key={option} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            ) : (
              <TextField
                fullWidth
                variant="outlined"
                label={field.label}
                value={field.value}
                InputProps={{ readOnly: field.readOnly }}
                sx={outlinedFieldSx}
              />
            )}
          </Box>
        ))}
      </Stack>
    </Box>
  );
};

export default EmployeeInformationHeaderSection;

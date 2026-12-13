import {
  Box,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
} from "@mui/material";

const supervisorFields = [
  {
    label: "Department (Main)",
    value: "Sales",
  },
  {
    label: "Department (Sub)",
    value: "Direct sales",
  },
  {
    label: "Execution at branch",
    value: "Corporate office",
  },
  {
    label: "Execution at Route",
    value: "Corporate office-R1",
  },
];

const SupervisorSection = () => {
  return (
    <Box component="section" width="100%">
      <Grid container spacing={2.5}>
        {supervisorFields.map((field) => (
          <Grid key={field.label} size={{ xs: 12, sm: 6, md: 3 }}>
            <FormControl fullWidth variant="outlined" size="small">
              <InputLabel>{field.label}</InputLabel>
              <Select value={field.value} label={field.label} displayEmpty>
                <MenuItem value={field.value}>{field.value}</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default SupervisorSection;

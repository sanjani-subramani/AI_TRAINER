import {
  Box,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
} from "@mui/material";

const fields = [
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
    value: "Corporate office R1",
  },
];

const OutlinedSelectField = ({ label, value }) => (
  <FormControl fullWidth size="small" variant="outlined">
    <InputLabel>{label}</InputLabel>
    <Select label={label} value={value} displayEmpty readOnly>
      <MenuItem value={value}>{value}</MenuItem>
    </Select>
  </FormControl>
);

const SecondExecutionSection = () => {
  return (
    <Box component="section" width="100%">
      <Grid container spacing={2.5}>
        {fields.map((field) => (
          <Grid key={field.label} size={{ xs: 12, sm: 6, md: 3 }}>
            <OutlinedSelectField label={field.label} value={field.value} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default SecondExecutionSection;

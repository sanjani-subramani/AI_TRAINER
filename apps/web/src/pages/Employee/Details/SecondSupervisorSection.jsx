import { FormControl, Grid, InputLabel, MenuItem, Select } from "@mui/material";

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
    label: "Hierarchy level",
    value: "Subzone",
  },
  {
    label: "Subzone",
    value: "A1",
  },
];

const SelectField = ({ label, value }) => (
  <FormControl fullWidth size="small" variant="outlined">
    <InputLabel>{label}</InputLabel>
    <Select value={value} label={label} displayEmpty>
      <MenuItem value={value}>{value}</MenuItem>
    </Select>
  </FormControl>
);

const SecondSupervisorSection = () => {
  return (
    <Grid
      container
      spacing={2}
      component="section"
      aria-label="Second supervisor section"
    >
      {fields.map((field) => (
        <Grid key={field.label} size={{ xs: 12, sm: 6, md: 3 }}>
          <SelectField label={field.label} value={field.value} />
        </Grid>
      ))}
    </Grid>
  );
};

export default SecondSupervisorSection;

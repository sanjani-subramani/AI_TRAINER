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
    label: "Hierarchy level",
    value: "Zone",
  },
  {
    label: "Subzone",
    value: "Ka-Zone 1",
  },
];

const SubscriberViewsPermissionSection = () => {
  return (
    <Box component="section" width="100%">
      <Grid container spacing={2.5}>
        {fields.map((field) => (
          <Grid key={field.label} size={{ xs: 12, sm: 6, md: 3 }}>
            <FormControl fullWidth variant="outlined" size="small">
              <InputLabel>{field.label}</InputLabel>
              <Select
                value={field.value}
                label={field.label}
                displayEmpty
                sx={{
                  bgcolor: "common.white",
                  "& .MuiSelect-select": {
                    minHeight: "unset",
                    display: "flex",
                    alignItems: "center",
                  },
                }}
              >
                <MenuItem value={field.value}>{field.value}</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default SubscriberViewsPermissionSection;

import { Grid, Stack, TextField } from "@mui/material";

const fields = [
  { label: "Designation", value: "Manager" },
  { label: "Level", value: "Level 3" },
  { label: "Joining Date", value: "06/00/2017" },
];

const readOnlyFieldSx = {
  "& .MuiInputBase-root": {
    minHeight: 43,
    alignItems: "center",
  },
  "& .MuiInputBase-input": {
    px: 0,
    py: 0,
    color: "#222b45",
  },
};

const labelSx = {
  color: "text.secondary",
};

export default function SubscriberViewsPermissionSection() {
  return (
    <Stack component="section" spacing={1.5} width="100%">
      <Grid container spacing={2.75}>
        {fields.map((field) => (
          <Grid key={field.label} size={{ xs: 12, sm: 4 }}>
            <TextField
              fullWidth
              variant="standard"
              label={field.label}
              value={field.value}
              InputProps={{ readOnly: true, disableUnderline: true }}
              sx={readOnlyFieldSx}
              slotProps={{ inputLabel: { shrink: true, sx: labelSx } }}
            />
          </Grid>
        ))}
      </Grid>
    </Stack>
  );
}

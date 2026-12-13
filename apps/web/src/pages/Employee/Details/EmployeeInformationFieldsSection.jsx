import { Box, Grid, Typography } from "@mui/material";

const fields = [
  { label: "Bank Name", value: "UNION BANK" },
  { label: "Bank Account No", value: "520101224911674" },
  { label: "Ifsc", value: "911674" },
  { label: "Provident Fund No", value: "PYPNY15801910000010038" },
];

const ReadOnlyField = ({ label, value }) => (
  <Box component="section" sx={{ width: "100%" }}>
    <Box
      sx={{
        position: "relative",
        pt: 1,
      }}
    >
      <Typography
        component="span"
        variant="caption"
        sx={{
          position: "absolute",
          top: 0,
          left: 12,
          px: 0.5,
          bgcolor: "background.paper",
          color: "text.secondary",
          lineHeight: 1,
          zIndex: 1,
        }}
      >
        {label}
      </Typography>
      <Box
        sx={{
          minHeight: 56,
          border: 2,
          borderColor: "grey.400",
          borderRadius: 1,
          px: 2,
          display: "flex",
          alignItems: "center",
          bgcolor: "background.paper",
        }}
      >
        <Typography
          variant="body1"
          color="text.primary"
          sx={{
            wordBreak: "break-word",
          }}
        >
          {value}
        </Typography>
      </Box>
    </Box>
  </Box>
);

const EmployeeInformationFieldsSection = () => {
  return (
    <Box component="section" sx={{ width: "100%" }}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        The highlighted section shows a single horizontal row of four read-only
        outlined fields with floating labels: Bank Name, Bank Account No, Ifsc,
        and Provident Fund No. The fields are evenly spaced across the full
        width and appear compact, aligned in one line on desktop.
      </Typography>
      <Grid container spacing={2.5}>
        {fields.map((field) => (
          <Grid key={field.label} size={{ xs: 12, sm: 6, md: 3 }}>
            <ReadOnlyField label={field.label} value={field.value} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default EmployeeInformationFieldsSection;

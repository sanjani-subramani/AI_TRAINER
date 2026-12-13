import { Box, Grid, Typography } from "@mui/material";

const fields = [
  { label: "S/O, D/O Name", value: "Name" },
  { label: "Gender", value: "Male" },
  { label: "Date of Birth", value: "22/01/2022" },
];

export const ProfileTabsSection = () => {
  return (
    <Box component="section" width="100%">
      <Grid container columnSpacing={2.5} rowSpacing={1}>
        {fields.map((field) => (
          <Grid key={field.label} size={{ xs: 12, md: 4 }}>
            <Box component="article">
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", lineHeight: 1.2, mb: 0.25 }}
              >
                {field.label}
              </Typography>
              <Typography
                variant="body1"
                color="text.primary"
                sx={{ lineHeight: 1.4 }}
              >
                {field.value}
              </Typography>
            </Box>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default ProfileTabsSection;

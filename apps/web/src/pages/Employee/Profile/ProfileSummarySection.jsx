import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { Box, Button, Grid, Stack, Typography } from "@mui/material";

const profileFields = [
  { label: "Aadhar number", value: "*****0101A" },
  { label: "Pan number", value: "*****0101A" },
];

const InfoItem = ({ label, value, children, minWidth }) => (
  <Stack spacing={0.5} minWidth={minWidth} flex={1}>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    {children || (
      <Typography variant="body1" color="text.primary">
        {value}
      </Typography>
    )}
  </Stack>
);

const ProfileSummarySection = () => {
  return (
    <Box component="section" width="100%">
      <Grid container columnSpacing={3} rowSpacing={2} alignItems="end">
        <Grid item xs={12} md={4} lg={3}>
          <InfoItem
            label="Phone number"
            minWidth={0}
            children={
              <Stack
                direction="row"
                spacing={2}
                alignItems="center"
                justifyContent="space-between"
                flexWrap="wrap"
              >
                <Typography variant="body1" color="text.primary">
                  +91 9440000000
                </Typography>
                <Button
                  variant="text"
                  size="small"
                  startIcon={
                    <CheckCircleIcon
                      sx={{ color: "success.main", fontSize: 18 }}
                    />
                  }
                  sx={{
                    p: 0,
                    minWidth: "auto",
                    color: "common.white",
                    textTransform: "none",
                    fontWeight: 400,
                    "&:hover": {
                      backgroundColor: "transparent",
                    },
                    "& .MuiButton-startIcon": {
                      mr: 0.75,
                    },
                  }}
                >
                  Unblock
                </Button>
              </Stack>
            }
          />
        </Grid>
        {profileFields.map((field) => (
          <Grid item xs={12} md={4} lg={3} key={field.label}>
            <InfoItem label={field.label} value={field.value} minWidth={0} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default ProfileSummarySection;

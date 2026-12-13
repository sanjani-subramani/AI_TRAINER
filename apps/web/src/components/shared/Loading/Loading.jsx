import { CircularProgress, Stack, Typography } from "@mui/material";

export const Loading = ({ label = "Loading..." }) => {
  return (
    <Stack
      spacing={2}
      alignItems="center"
      justifyContent="center"
      sx={{ minHeight: 240, width: "100%" }}
    >
      <CircularProgress sx={{ color: "brand.main" }} />
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
    </Stack>
  );
};

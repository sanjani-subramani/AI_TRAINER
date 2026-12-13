import { Box, Typography } from "@mui/material";

/**
 * TRAINING CLONE ONLY. Shown on every page so nobody mistakes the practice app for the real CRM.
 */
export const TRAINING_MODE_TEXT = "TRAINING MODE — practice data, not the real CRM";

export const TrainingModeStrip = () => (
  <Box
    role="note"
    aria-label="Training mode"
    data-testid="training-mode-strip"
    sx={{
      width: "100%",
      bgcolor: "#7C2D12",
      color: "#FFFFFF",
      py: 0.5,
      px: 2,
      textAlign: "center",
      position: "relative",
      zIndex: 1300,
    }}
  >
    <Typography component="span" sx={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.4 }}>
      {TRAINING_MODE_TEXT}
    </Typography>
  </Box>
);

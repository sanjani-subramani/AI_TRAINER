import { Box, Button, Typography } from "@mui/material";
import { viewSandbox } from "../../services/trainer/viewSandbox";

/**
 * TRAINING CLONE ONLY. Shown on every page so nobody mistakes the practice app for the real CRM.
 * When a supervisor is looking at a trainee's practice data, the strip says so (read-only).
 */
export const TRAINING_MODE_TEXT = "TRAINING MODE — practice data, not the real CRM";

export const TrainingModeStrip = () => {
  const viewing = viewSandbox.get();
  const stopViewing = () => {
    viewSandbox.clear();
    window.location.reload();
  };
  return (
    <Box
      role="note"
      aria-label="Training mode"
      data-testid="training-mode-strip"
      sx={{
        width: "100%",
        bgcolor: viewing ? "#1E3A8A" : "#7C2D12",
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
      {viewing ? (
        <Typography component="span" sx={{ fontSize: 12, ml: 1.5 }}>
          · Viewing {viewing.userName}&apos;s practice data (read-only)
          <Button size="small" onClick={stopViewing} sx={{ color: "#FFFFFF", ml: 1, py: 0, minHeight: 0, textDecoration: "underline" }}>
            Stop viewing
          </Button>
        </Typography>
      ) : null}
    </Box>
  );
};

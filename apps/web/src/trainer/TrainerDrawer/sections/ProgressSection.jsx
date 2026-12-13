import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from "@mui/material";
import PropTypes from "prop-types";
import { useState } from "react";
import { ReadinessView } from "./ReadinessView";

/** The trainee's own readiness, practice files to download, and "Reset my practice data". */
export const ProgressSection = ({ overview, onDownload, onReset }) => {
  const [confirm, setConfirm] = useState(false);
  return (
    <Box>
      <ReadinessView data={overview?.readiness} />
      <Typography variant="subtitle2" sx={{ mt: 2 }}>Practice files</Typography>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        {(overview?.practiceFiles || []).map((f) => (
          <Button key={f.name} size="small" variant="outlined" onClick={() => onDownload(f.name)}>{f.name}</Button>
        ))}
      </Stack>
      <Typography variant="subtitle2" sx={{ mt: 2 }}>Practice data</Typography>
      <Button size="small" color="warning" variant="outlined" onClick={() => setConfirm(true)} data-testid="reset-sandbox">
        Reset my practice data
      </Button>
      <Dialog open={confirm} onClose={() => setConfirm(false)}>
        <DialogTitle>Reset your practice data?</DialogTitle>
        <DialogContent>
          Your campaigns, leads, members and employees go back to the starting practice data. Your lessons, quiz
          answers and passed tasks are kept.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(false)}>Cancel</Button>
          <Button color="warning" variant="contained" onClick={() => { setConfirm(false); onReset(); }}>Reset</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

ProgressSection.propTypes = {
  overview: PropTypes.object,
  onDownload: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired,
};

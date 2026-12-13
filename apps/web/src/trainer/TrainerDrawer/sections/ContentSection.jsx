import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from "@mui/material";
import PropTypes from "prop-types";
import { useCallback, useEffect, useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";
import { Markdown } from "../../Markdown";

/** Content admin: every lesson, quiz, task, tour and fact file with its draft / approved status.
 * Only admins can approve. Ask the Trainer answers from approved files only. */
export const ContentSection = ({ isAdmin, onError }) => {
  const [items, setItems] = useState([]);
  const [preview, setPreview] = useState(null);

  const load = useCallback(async () => {
    try {
      setItems(await trainerService.content());
    } catch (err) {
      onError(err.message);
    }
  }, [onError]);

  useEffect(() => { load(); }, [load]);

  const setStatus = async (path, status) => {
    try {
      await trainerService.setContentStatus(path, status);
      load();
    } catch (err) {
      onError(err.message);
    }
  };

  const show = async (path) => {
    try {
      setPreview(await trainerService.contentRaw(path));
    } catch (err) {
      onError(err.message);
    }
  };

  const approved = items.filter((i) => i.status === "approved").length;
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {approved}/{items.length} approved. {isAdmin ? "" : "Only an admin can approve."}
      </Typography>
      {items.map((c) => (
        <Stack key={c.path} direction="row" spacing={1} alignItems="center" sx={{ py: 0.5, borderBottom: "1px solid #EEE" }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" noWrap title={c.path}>{c.title || c.path}</Typography>
            <Typography variant="caption" color="text.secondary">{c.kind} · {c.lang} · {c.path}</Typography>
          </Box>
          <Chip size="small" color={c.status === "approved" ? "success" : "warning"} label={c.status} />
          <Button size="small" onClick={() => show(c.path)}>View</Button>
          {isAdmin ? (
            <Button size="small" data-testid={`content-toggle-${c.path}`}
              onClick={() => setStatus(c.path, c.status === "approved" ? "draft" : "approved")}>
              {c.status === "approved" ? "Back to draft" : "Approve"}
            </Button>
          ) : null}
        </Stack>
      ))}
      <Dialog open={Boolean(preview)} onClose={() => setPreview(null)} maxWidth="md" fullWidth>
        <DialogTitle>{preview?.path}</DialogTitle>
        <DialogContent dividers>
          {preview?.path?.endsWith(".md") ? <Markdown text={preview.text} /> : (
            <Box component="pre" sx={{ whiteSpace: "pre-wrap", fontSize: 12, m: 0 }}>{preview?.text}</Box>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setPreview(null)}>Close</Button></DialogActions>
      </Dialog>
    </Box>
  );
};

ContentSection.propTypes = { isAdmin: PropTypes.bool, onError: PropTypes.func.isRequired };

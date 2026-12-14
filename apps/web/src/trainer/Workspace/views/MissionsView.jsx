import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";
import {
  Box, Button, Card, CardActionArea, Dialog, DialogActions, DialogContent, DialogTitle, Grid, LinearProgress, Stack,
  Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useCallback, useEffect, useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";
import { MissionCard, StatusChip } from "../MissionCard";
import { PracticeLabel, StateView } from "../ui";
import { PaymentExercise } from "./PaymentExercise";

/** TRAINING CLONE ONLY: "Do it while I watch": the 10 missions on the real screens, plus the trainer-only payment
 * exercise. Starting a mission docks the coach so the trainee can work in the CRM while it watches. */
export const MissionsView = ({
  practiceRole, openId, onStartMission, onTour, onDownload, onReset, readOnly, onError,
}) => {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(openId || null);
  const [mission, setMission] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const loadList = useCallback(async () => {
    setError("");
    try {
      setList((await trainerService.tasks()).tasks);
    } catch (err) {
      setError(`Could not load the missions: ${err.message}`);
    }
  }, []);
  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => { if (openId) setSelected(openId); }, [openId]);

  const loadMission = useCallback(async (id) => {
    try {
      setMission(await trainerService.mission(id));
    } catch (err) {
      onError(err.message);
    }
  }, [onError]);
  useEffect(() => {
    setMission(null);
    if (selected && selected !== "payment") loadMission(selected);
  }, [selected, loadMission]);

  const act = async (fn) => {
    setBusy(true);
    try {
      return await fn();
    } catch (err) {
      onError(err.message);
      return null;
    } finally {
      setBusy(false);
    }
  };

  const check = (id, answer) => act(async () => {
    const res = await trainerService.checkTask(id, answer);
    await loadMission(id);
    loadList();
    return res;
  });
  const hint = (id) => act(async () => { await trainerService.hint(id); await loadMission(id); });

  if (selected === "payment") return <PaymentExercise onBack={() => setSelected(null)} />;

  if (selected) {
    const idx = (list || []).findIndex((t) => t.id === selected);
    const next = list && idx >= 0 ? list.slice(idx + 1).find((t) => t.status !== "passed") : null;
    return (
      <Stack spacing={1.5}>
        <Box><Button startIcon={<ArrowBackRoundedIcon />} onClick={() => { setSelected(null); loadList(); }}>All missions</Button></Box>
        <StateView loading={!mission} loadingText="Loading the mission…">
          {mission ? (
            <MissionCard mission={mission} practiceRole={practiceRole} busy={busy || readOnly}
              onStart={(m) => onStartMission(m)} onCheck={check} onHint={hint} onTour={onTour}
              onNext={next ? () => setSelected(next.id) : undefined} />
          ) : null}
        </StateView>
        <Typography variant="caption" color="text.secondary">
          When you start, the trainer shrinks to a small coach in the corner. Work on the real screens; the coach
          ticks each step as you do it and tells you what was right or wrong.
        </Typography>
      </Stack>
    );
  }

  const passed = (list || []).filter((t) => t.status === "passed").length;
  return (
    <StateView loading={!list && !error} error={error} onRetry={loadList} loadingText="Loading the missions…">
      {list ? (
        <Stack spacing={2} data-testid="missions">
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>Do it while I watch</Typography>
            <Typography variant="body2" color="text.secondary">
              Real screens, your own practice data. Pick a mission; I'll watch and check every step.
            </Typography>
          </Box>
          <Box>
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="caption" color="text.secondary">{passed} of {list.length} missions passed</Typography>
            </Stack>
            <LinearProgress variant="determinate" value={(100 * passed) / (list.length || 1)} color="success"
              sx={{ height: 8, borderRadius: 4, bgcolor: "grey.200" }} aria-label={`${passed} of ${list.length} missions passed`} />
          </Box>
          <Grid container spacing={1.5}>
            {list.map((t) => (
              <Grid item xs={12} sm={6} key={t.id}>
                <Card variant="outlined" sx={{ borderRadius: 3, height: "100%" }}>
                  <CardActionArea onClick={() => setSelected(t.id)} sx={{ p: 1.5, height: "100%" }}
                    data-testid={`mission-${t.id}`}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                      <Typography variant="caption" color="text.secondary">Mission {t.order}</Typography>
                      <StatusChip status={t.status} />
                    </Stack>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{t.title}</Typography>
                    <Typography variant="caption" color="text.secondary">As {t.practiceRole}</Typography>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
            <Grid item xs={12} sm={6}>
              <Card variant="outlined" sx={{ borderRadius: 3, height: "100%", borderStyle: "dashed" }}>
                <CardActionArea onClick={() => setSelected("payment")} sx={{ p: 1.5, height: "100%" }}
                  data-testid="mission-payment">
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                    <PaymentsRoundedIcon fontSize="small" color="secondary" />
                    <Typography variant="caption" color="text.secondary">Inside the trainer</Typography>
                  </Stack>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>Record a payment</Typography>
                  <Box sx={{ mt: 0.5 }}><PracticeLabel /></Box>
                </CardActionArea>
              </Card>
            </Grid>
          </Grid>
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
            <Button size="small" startIcon={<DownloadRoundedIcon />} onClick={() => onDownload("practice-leads.csv")}>
              Practice lead file
            </Button>
            {!readOnly ? (
              <Button size="small" color="warning" startIcon={<RestartAltRoundedIcon />} onClick={() => setConfirmReset(true)}>
                Reset my practice data
              </Button>
            ) : null}
          </Stack>
          <Dialog open={confirmReset} onClose={() => setConfirmReset(false)}>
            <DialogTitle>Reset your practice data?</DialogTitle>
            <DialogContent>
              <Typography variant="body2">
                Your practice campaigns, leads and calls go back to the start. Your training progress is kept.
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setConfirmReset(false)}>Cancel</Button>
              <Button color="warning" variant="contained" onClick={() => { setConfirmReset(false); onReset(); }}>Reset</Button>
            </DialogActions>
          </Dialog>
        </Stack>
      ) : null}
    </StateView>
  );
};

MissionsView.propTypes = {
  practiceRole: PropTypes.string,
  openId: PropTypes.string,
  onStartMission: PropTypes.func.isRequired,
  onTour: PropTypes.func,
  onDownload: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired,
  readOnly: PropTypes.bool,
  onError: PropTypes.func.isRequired,
};

import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import AssessmentRoundedIcon from "@mui/icons-material/AssessmentRounded";
import HeadsetMicRoundedIcon from "@mui/icons-material/HeadsetMicRounded";
import RecordVoiceOverRoundedIcon from "@mui/icons-material/RecordVoiceOverRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import {
  Box, Button, Card, CardActionArea, CircularProgress, Grid, Paper, Stack, Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useCallback, useEffect, useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";
import { MasteryBars, StateView } from "../ui";

export const FEATURES = [
  { view: "tutor", icon: RecordVoiceOverRoundedIcon, title: "AI Voice Tutor",
    text: "Ask anything about the CRM, calls, collections or auctions. Speak or type." },
  { view: "roleplay", icon: HeadsetMicRoundedIcon, title: "Customer Roleplay",
    text: "Talk to an AI customer, then get a score and better lines to use." },
  { view: "missions", icon: VisibilityRoundedIcon, title: "Do it while I watch",
    text: "Work on the real screens. Your coach checks each step as you go." },
  { view: "assessment", icon: AssessmentRoundedIcon, title: "My training plan",
    text: "Check-up quiz, mastery per topic, lessons and retests for weak areas." },
];

const Ring = ({ value }) => (
  <Box sx={{ position: "relative", display: "inline-flex" }}>
    <CircularProgress variant="determinate" value={100} size={88} thickness={5} sx={{ color: "grey.200" }} />
    <CircularProgress variant="determinate" value={value} size={88} thickness={5} color="success"
      sx={{ position: "absolute", left: 0 }} aria-label={`Overall readiness ${value}%`} />
    <Box sx={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Typography variant="h6" sx={{ fontWeight: 800 }}>{value}%</Typography>
    </Box>
  </Box>
);

Ring.propTypes = { value: PropTypes.number.isRequired };

/** TRAINING CLONE ONLY: AI Trainer home: greeting, one next step, progress, mastery and the four features. */
export const HomeView = ({ onGo, onNext, refreshKey }) => {
  const [home, setHome] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setHome(await trainerService.home());
    } catch (err) {
      setError(`Could not load your training: ${err.message}`);
    }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  return (
    <StateView loading={!home && !error} error={error} onRetry={load} loadingText="Getting your training ready…">
      {home ? (
        <Stack spacing={2.5} data-testid="trainer-home">
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>{home.greeting} 👋</Typography>
            <Typography variant="body2" color="text.secondary">
              Here is your one next step. Everything else can wait.
            </Typography>
          </Box>

          <Paper sx={{ p: 2.5, borderRadius: 3, color: "#fff",
            background: "linear-gradient(120deg, #0b5cab 0%, #1a73c9 60%, #ff6b1a 140%)" }}
            data-testid="next-step">
            <Typography variant="overline" sx={{ opacity: 0.85 }}>Recommended next step</Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.3 }}>{home.next.title}</Typography>
            <Typography variant="body2" sx={{ opacity: 0.9, mb: 1.5 }}>{home.next.why}</Typography>
            {home.next.kind !== "done" ? (
              <Button variant="contained" color="inherit" endIcon={<ArrowForwardRoundedIcon />}
                onClick={() => onNext(home.next)} sx={{ color: "primary.main", fontWeight: 700 }}>
                {home.next.kind === "mission" && home.next.needsRole ? `Start as ${home.next.needsRole}` : "Let's go"}
              </Button>
            ) : null}
          </Paper>

          <Grid container spacing={2}>
            <Grid item xs={12} md={5}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, height: "100%" }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>Your progress</Typography>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Ring value={home.progress.overall} />
                  <Stack spacing={0.5}>
                    <Typography variant="body2"><b>{home.progress.missions.passed}/{home.progress.missions.total}</b> missions passed</Typography>
                    <Typography variant="body2"><b>{home.progress.lessons.done}/{home.progress.lessons.total}</b> lessons read</Typography>
                    <Typography variant="body2"><b>{home.progress.calls.avg || 0}</b> average call score</Typography>
                    <Typography variant="caption" color={home.progress.ready ? "success.main" : "text.secondary"}>
                      {home.progress.ready ? "Signed off" : home.progress.readyForSignoff ? "Ready for sign-off" : "Keep going"}
                    </Typography>
                  </Stack>
                </Stack>
              </Paper>
            </Grid>
            <Grid item xs={12} md={7}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, height: "100%" }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Mastery by topic</Typography>
                  <Button size="small" onClick={() => onGo("assessment")}>See all</Button>
                </Stack>
                {home.mastery.some((t) => t.answered) ? (
                  <MasteryBars topics={[...home.mastery].filter((t) => t.answered).sort((a, b) => a.mastery - b.mastery)} limit={5} />
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Take the 5-minute check-up and your topics will show here.
                  </Typography>
                )}
              </Paper>
            </Grid>
          </Grid>

          <Grid container spacing={2}>
            {FEATURES.map((f) => (
              <Grid item xs={12} sm={6} key={f.view}>
                <Card variant="outlined" sx={{ borderRadius: 3, height: "100%" }}>
                  <CardActionArea onClick={() => onGo(f.view)} sx={{ p: 2, height: "100%" }}
                    data-testid={`feature-${f.view}`}>
                    <Stack direction="row" spacing={1.5} alignItems="flex-start">
                      <Box sx={{ p: 1, borderRadius: 2, bgcolor: "#fff1e8", color: "secondary.main", display: "flex" }}>
                        <f.icon />
                      </Box>
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{f.title}</Typography>
                        <Typography variant="body2" color="text.secondary">{f.text}</Typography>
                      </Box>
                    </Stack>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Stack>
      ) : null}
    </StateView>
  );
};

HomeView.propTypes = { onGo: PropTypes.func.isRequired, onNext: PropTypes.func.isRequired, refreshKey: PropTypes.number };

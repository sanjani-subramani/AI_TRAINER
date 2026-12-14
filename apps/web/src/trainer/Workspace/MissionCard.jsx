import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import LightbulbRoundedIcon from "@mui/icons-material/LightbulbRounded";
import RadioButtonUncheckedRoundedIcon from "@mui/icons-material/RadioButtonUncheckedRounded";
import RemoveCircleOutlineRoundedIcon from "@mui/icons-material/RemoveCircleOutlineRounded";
import {
  Alert, Box, Button, Chip, LinearProgress, List, ListItem, ListItemIcon, ListItemText, Paper, Stack, TextField,
  Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useState } from "react";

const STATUS = {
  not_started: { label: "Not started", color: "default" },
  started: { label: "Started", color: "info" },
  failed: { label: "Not yet", color: "warning" },
  passed: { label: "Passed", color: "success" },
};

export const StatusChip = ({ status }) => {
  const s = STATUS[status] || STATUS.not_started;
  return <Chip size="small" label={s.label} color={s.color} />;
};

StatusChip.propTypes = { status: PropTypes.string };

/** TRAINING CLONE ONLY: one practice mission, done on the real CRM screens and checked against the sandbox. */
export const MissionCard = ({
  mission, practiceRole, compact = false, onStart, onCheck, onHint, onTour, onNext, busy = false,
}) => {
  const [answer, setAnswer] = useState("");
  const [justPassed, setJustPassed] = useState(false);
  const id = mission.id;
  const started = mission.status !== "not_started";
  const needsRole = mission.practiceRole && practiceRole && mission.practiceRole !== practiceRole;

  const check = async () => {
    const res = await onCheck(id, mission.question ? answer : undefined);
    if (res?.passed) setJustPassed(true);
  };

  if (justPassed && mission.status === "passed") {
    return (
      <Paper variant="outlined" data-testid={`task-${id}`} sx={{ p: compact ? 2 : 4, textAlign: "center", borderRadius: 3,
        borderColor: "success.main", bgcolor: "#f1fbf5" }}>
        <EmojiEventsRoundedIcon sx={{ fontSize: compact ? 40 : 64, color: "success.main" }} />
        <Typography variant={compact ? "subtitle1" : "h5"} sx={{ fontWeight: 800 }}>Mission complete!</Typography>
        <Chip size="small" color="success" label="Passed" sx={{ my: 1 }} />
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{mission.message}</Typography>
        {(mission.feedback || []).map((f) => (
          <Typography key={f.text} variant="body2" sx={{ display: "flex", gap: 0.5, justifyContent: "center" }}>
            <CheckCircleRoundedIcon fontSize="small" color="success" /> {f.text}
          </Typography>
        ))}
        <Stack direction="row" spacing={1} justifyContent="center" sx={{ mt: 2 }}>
          <Button onClick={() => setJustPassed(false)}>Review</Button>
          {onNext ? <Button variant="contained" onClick={onNext}>Next mission</Button> : null}
        </Stack>
      </Paper>
    );
  }

  return (
    <Paper variant="outlined" data-testid={`task-${id}`} sx={{ p: compact ? 1.5 : 2.5, borderRadius: 3 }}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
        <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.5 }}>Mission {mission.order}</Typography>
        <StatusChip status={mission.status} />
        {mission.practiceRole ? <Chip size="small" variant="outlined" label={`As ${mission.practiceRole}`} /> : null}
      </Stack>
      <Typography variant={compact ? "subtitle1" : "h6"} sx={{ fontWeight: 700, lineHeight: 1.3 }}>{mission.title}</Typography>
      {!compact ? <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{mission.goal}</Typography> : null}

      <Box sx={{ my: 1.5 }}>
        <Stack direction="row" justifyContent="space-between">
          <Typography variant="caption" color="text.secondary">Progress</Typography>
          <Typography variant="caption" color="text.secondary">{mission.progress || 0}%</Typography>
        </Stack>
        <LinearProgress variant="determinate" value={mission.progress || 0} color="success"
          sx={{ height: 8, borderRadius: 4, bgcolor: "grey.200" }} aria-label={`Mission progress ${mission.progress || 0}%`} />
      </Box>

      <List dense disablePadding aria-label="Mission steps">
        {(mission.steps || []).map((s, i) => (
          <ListItem key={s.text} disableGutters sx={{ py: 0.25 }}>
            <ListItemIcon sx={{ minWidth: 30 }}>
              {s.done ? <CheckCircleRoundedIcon color="success" fontSize="small" titleAccess="Done" />
                : s.done === null ? <RemoveCircleOutlineRoundedIcon color="disabled" fontSize="small" titleAccess="Checked at the end" />
                  : <RadioButtonUncheckedRoundedIcon color="disabled" fontSize="small" titleAccess="To do" />}
            </ListItemIcon>
            <ListItemText primary={`${i + 1}. ${s.text}`}
              primaryTypographyProps={{ variant: "body2", sx: s.done ? { color: "text.secondary" } : { fontWeight: 600 } }} />
          </ListItem>
        ))}
      </List>

      {mission.hints?.length ? (
        <Stack spacing={0.75} sx={{ mt: 1 }}>
          {mission.hints.map((h) => (
            <Alert key={h} icon={<LightbulbRoundedIcon fontSize="small" />} severity="info" sx={{ py: 0 }}>{h}</Alert>
          ))}
        </Stack>
      ) : null}

      {(mission.feedback || []).length > 0 && mission.status !== "passed" ? (
        <Box sx={{ mt: 1 }}>
          {mission.feedback.map((f) => (
            <Typography key={f.text} variant="body2" color={f.ok ? "success.main" : "error.main"}>
              {f.ok ? "✓" : "✗"} {f.text}
            </Typography>
          ))}
        </Box>
      ) : null}
      {mission.status === "passed" ? (
        <Alert severity="success" sx={{ mt: 1 }}>Passed. You can practise it again any time.</Alert>
      ) : null}

      {started && mission.question ? (
        <TextField size="small" fullWidth sx={{ mt: 1.5 }} label={mission.question} value={answer}
          onChange={(e) => setAnswer(e.target.value)} inputProps={{ "data-testid": `task-answer-${id}` }} />
      ) : null}

      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 1.5 }}>
        {!started || !compact ? (
          <Button variant={started ? "outlined" : "contained"} disabled={busy} onClick={() => onStart(mission)}
            data-testid={`task-start-${id}`}>
            {started ? "Restart" : needsRole ? `Start as ${mission.practiceRole}` : "Start mission"}
          </Button>
        ) : null}
        {started ? (
          <Button variant="contained" color="success" disabled={busy || (mission.question && !answer.trim())}
            onClick={check} data-testid={`task-check-${id}`}>
            Check my work
          </Button>
        ) : null}
        {started && mission.hintsUsed < mission.hintCount ? (
          <Button startIcon={<LightbulbRoundedIcon />} disabled={busy} onClick={() => onHint(id)}>
            Hint ({mission.hintsUsed}/{mission.hintCount})
          </Button>
        ) : null}
        {mission.tour && onTour ? <Button disabled={busy} onClick={() => onTour(mission.tour)}>Show me where</Button> : null}
      </Stack>
      {!started && needsRole ? (
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 0.75 }}>
          This switches your practice login to {mission.practiceRole} so you see the screens this mission needs.
        </Typography>
      ) : null}
    </Paper>
  );
};

MissionCard.propTypes = {
  mission: PropTypes.object.isRequired,
  practiceRole: PropTypes.string,
  compact: PropTypes.bool,
  onStart: PropTypes.func.isRequired,
  onCheck: PropTypes.func.isRequired,
  onHint: PropTypes.func.isRequired,
  onTour: PropTypes.func,
  onNext: PropTypes.func,
  busy: PropTypes.bool,
};

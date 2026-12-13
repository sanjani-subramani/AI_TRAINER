import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import { Alert, Box, Button, Chip, Paper, Stack, TextField, Typography } from "@mui/material";
import PropTypes from "prop-types";
import { useState } from "react";

const STATUS = {
  passed: { label: "Passed", color: "success" },
  failed: { label: "Not yet", color: "warning" },
  started: { label: "Started", color: "info" },
  not_started: { label: "Not started", color: "default" },
};

/** One practice task: Start, do it on the real screens, then Check (checked against the trainee's sandbox). */
export const TaskCard = ({ task, practiceRole, onStart, onCheck, onHint, onTour, onPractiseAs }) => {
  const [answer, setAnswer] = useState("");
  const status = STATUS[task.status] || STATUS.not_started;
  const needsRole = task.practiceRole && practiceRole && task.practiceRole !== practiceRole;
  const started = task.status !== "not_started";

  return (
    <Paper variant="outlined" sx={{ p: 1.5, mb: 1.5 }} data-testid={`task-${task.id}`}>
      <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
          {task.order}. {task.title}
        </Typography>
        <Chip
          size="small"
          color={status.color}
          label={status.label}
          icon={task.status === "passed" ? <CheckCircleRoundedIcon /> : undefined}
        />
      </Stack>
      <Typography variant="body2" sx={{ mt: 0.75 }}>{task.goal}</Typography>
      {needsRole ? (
        <Alert severity="info" sx={{ mt: 1, py: 0 }}
          action={<Button size="small" onClick={() => onPractiseAs(task.practiceRole)}>Switch</Button>}>
          Practise as {task.practiceRole} for this task.
        </Alert>
      ) : null}
      {task.question && started ? (
        <TextField
          fullWidth
          size="small"
          sx={{ mt: 1 }}
          label={task.question}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          inputProps={{ "data-testid": `task-answer-${task.id}` }}
        />
      ) : null}
      {task.hints?.length ? (
        <Box component="ul" sx={{ pl: 2.5, my: 1 }}>
          {task.hints.map((h) => (
            <li key={h}><Typography variant="caption">{h}</Typography></li>
          ))}
        </Box>
      ) : null}
      {task.feedback?.length ? (
        <Box sx={{ mt: 1 }}>
          {task.feedback.map((f) => (
            <Typography key={f.text} variant="caption" component="div" color={f.ok ? "success.main" : "error.main"}>
              {f.ok ? "✓" : "✗"} {f.text}
            </Typography>
          ))}
        </Box>
      ) : null}
      <Stack direction="row" spacing={1} sx={{ mt: 1.25 }} flexWrap="wrap" useFlexGap>
        <Button size="small" variant={started ? "outlined" : "contained"} onClick={() => onStart(task.id)}>
          {started ? "Restart" : "Start"}
        </Button>
        <Button
          size="small"
          variant="contained"
          disabled={!started || (task.question && !answer.trim())}
          onClick={() => onCheck(task.id, task.question ? answer.trim() : undefined)}
          data-testid={`task-check-${task.id}`}
        >
          Check my work
        </Button>
        <Button size="small" disabled={!started || task.hintsUsed >= task.hintCount} onClick={() => onHint(task.id)}>
          Hint ({task.hintsUsed}/{task.hintCount})
        </Button>
        {task.tour ? <Button size="small" onClick={() => onTour(task.tour)}>Show me</Button> : null}
      </Stack>
    </Paper>
  );
};

TaskCard.propTypes = {
  task: PropTypes.object.isRequired,
  practiceRole: PropTypes.string,
  onStart: PropTypes.func.isRequired,
  onCheck: PropTypes.func.isRequired,
  onHint: PropTypes.func.isRequired,
  onTour: PropTypes.func.isRequired,
  onPractiseAs: PropTypes.func.isRequired,
};

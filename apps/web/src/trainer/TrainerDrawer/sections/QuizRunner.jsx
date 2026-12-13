import {
  Alert, Box, Button, Chip, FormControlLabel, Paper, Radio, RadioGroup, Stack, ToggleButton, ToggleButtonGroup,
  Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useState } from "react";

/** Runs a quiz or a retest. Every answer carries Sure / Unsure, so confident mistakes can be flagged. */
export const QuizRunner = ({ quiz, mode = "quiz", onSubmit, onDone, onOpenLesson }) => {
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const questions = quiz?.questions || [];
  const complete = questions.length > 0 && questions.every((q) => answers[q.id]?.choice !== undefined
    && answers[q.id]?.confidence);

  const setAnswer = (id, patch) => setAnswers((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  const submit = async () => {
    setBusy(true);
    try {
      setResult(await onSubmit(answers, mode));
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    const byId = Object.fromEntries(questions.map((q) => [q.id, q]));
    return (
      <Box data-testid="quiz-result">
        <Alert severity={result.pct >= 75 ? "success" : "warning"} sx={{ mb: 1.5 }}>
          You scored {result.score}/{result.total} ({result.pct}%).
        </Alert>
        {result.results.map((r) => (
          <Paper key={r.id} variant="outlined" sx={{ p: 1.25, mb: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{byId[r.id]?.q}</Typography>
            <Typography variant="caption" component="div" color={r.correct ? "success.main" : "error.main"}>
              {r.correct ? "Correct" : `Not quite. Right answer: ${byId[r.id]?.options?.[r.answer]}`}
            </Typography>
            {r.flag === "confident_wrong" ? (
              <Chip size="small" color="error" label="You were sure, but wrong" sx={{ mt: 0.5 }} />
            ) : null}
            {r.flag === "lucky_guess" ? (
              <Chip size="small" color="warning" label="Right, but you were unsure" sx={{ mt: 0.5 }} />
            ) : null}
            <Typography variant="caption" component="div" sx={{ mt: 0.5 }}>{r.explain}</Typography>
          </Paper>
        ))}
        {result.remedial?.length ? (
          <Box sx={{ mt: 1 }}>
            <Typography variant="subtitle2">Read again:</Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
              {result.remedial.filter((r) => r.lessonId).map((r) => (
                <Button key={r.topic} size="small" variant="outlined" onClick={() => onOpenLesson(r.lessonId)}>
                  {r.topic}
                </Button>
              ))}
            </Stack>
          </Box>
        ) : null}
        <Button sx={{ mt: 1.5 }} variant="contained" onClick={onDone}>Done</Button>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>{quiz?.title}</Typography>
      {questions.map((q, i) => (
        <Paper key={q.id} variant="outlined" sx={{ p: 1.25, mb: 1.25 }} data-testid={`question-${q.id}`}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {i + 1}. {q.q}
          </Typography>
          {q.risky ? <Chip size="small" color="error" variant="outlined" label="Compliance" sx={{ mt: 0.5 }} /> : null}
          {q.needsConfirmation ? (
            <Chip size="small" color="warning" variant="outlined" label="Needs confirmation" sx={{ mt: 0.5, ml: 0.5 }} />
          ) : null}
          <RadioGroup
            value={answers[q.id]?.choice ?? ""}
            onChange={(e) => setAnswer(q.id, { choice: Number(e.target.value) })}
          >
            {q.options.map((opt, j) => (
              <FormControlLabel
                key={opt}
                value={j}
                control={<Radio size="small" />}
                label={<Typography variant="body2">{opt}</Typography>}
              />
            ))}
          </RadioGroup>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={answers[q.id]?.confidence || null}
            onChange={(_, v) => v && setAnswer(q.id, { confidence: v })}
            aria-label="How sure are you?"
          >
            <ToggleButton value="sure">Sure</ToggleButton>
            <ToggleButton value="unsure">Unsure</ToggleButton>
          </ToggleButtonGroup>
        </Paper>
      ))}
      <Stack direction="row" spacing={1}>
        <Button onClick={onDone}>Cancel</Button>
        <Button variant="contained" disabled={!complete || busy} onClick={submit} data-testid="quiz-submit">
          Submit answers
        </Button>
      </Stack>
      {!complete ? (
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 0.5 }}>
          Answer every question and say if you are Sure or Unsure.
        </Typography>
      ) : null}
    </Box>
  );
};

QuizRunner.propTypes = {
  quiz: PropTypes.object,
  mode: PropTypes.string,
  onSubmit: PropTypes.func.isRequired,
  onDone: PropTypes.func.isRequired,
  onOpenLesson: PropTypes.func.isRequired,
};

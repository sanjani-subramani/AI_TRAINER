import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorRoundedIcon from "@mui/icons-material/ErrorRounded";
import {
  Alert, Box, Button, Chip, LinearProgress, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";
import { PracticeLabel } from "../ui";

/** TRAINING CLONE ONLY: one question at a time, Sure/Unsure, instant feedback (graded by the backend). */
export const QuestionRunner = ({ title, questions, quizId, mode = "quiz", onDone, onError }) => {
  const [i, setI] = useState(0);
  const [choice, setChoice] = useState(null);
  const [confidence, setConfidence] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const q = questions[i];
  const finished = i >= questions.length;

  const check = async () => {
    setBusy(true);
    try {
      const res = await trainerService.submitQuiz(quizId, { [q.id]: { choice, confidence } }, mode);
      const r = res.results[0];
      setFeedback(r);
      setResults((x) => [...x, r]);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    setI((n) => n + 1);
    setChoice(null);
    setConfidence(null);
    setFeedback(null);
  };

  if (finished) {
    const right = results.filter((r) => r.correct).length;
    return (
      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3, textAlign: "center" }} data-testid="runner-done">
        <Typography variant="h5" sx={{ fontWeight: 800 }}>{right} / {results.length} right</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {results.some((r) => r.flag === "confident_wrong")
            ? "Some answers were confident but wrong. Your plan puts those first."
            : "Nice work. Your mastery map is updated."}
        </Typography>
        <Button variant="contained" onClick={() => onDone(results)}>See my plan</Button>
      </Paper>
    );
  }

  return (
    <Stack spacing={2} data-testid="question-runner">
      <Box>
        <Stack direction="row" justifyContent="space-between">
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{title}</Typography>
          <Typography variant="caption" color="text.secondary">Question {i + 1} of {questions.length}</Typography>
        </Stack>
        <LinearProgress variant="determinate" value={(100 * i) / questions.length} sx={{ height: 6, borderRadius: 3, mt: 0.5 }}
          aria-label={`Question ${i + 1} of ${questions.length}`} />
      </Box>
      <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">
        {q.topicLabel ? <Chip size="small" label={q.topicLabel} /> : null}
        {q.risky ? <Chip size="small" color="error" variant="outlined" label="Compliance" /> : null}
        {q.practiceExample ? <PracticeLabel /> : null}
        {q.needsConfirmation && !q.practiceExample ? <Chip size="small" color="warning" variant="outlined" label="Needs confirmation" /> : null}
      </Stack>
      <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.35 }}>{q.q}</Typography>
      <Stack spacing={1} role="radiogroup" aria-label="Answer options">
        {q.options.map((opt, j) => {
          const isRight = feedback && j === feedback.answer;
          const isWrongPick = feedback && j === choice && !feedback.correct;
          return (
            <Button key={opt} role="radio" aria-checked={choice === j}
              variant={choice === j && !feedback ? "contained" : "outlined"}
              disabled={Boolean(feedback) && !isRight && !isWrongPick}
              startIcon={isRight ? <CheckCircleRoundedIcon /> : isWrongPick ? <ErrorRoundedIcon /> : undefined}
              onClick={() => !feedback && setChoice(j)}
              sx={{ justifyContent: "flex-start", textTransform: "none", py: 1, textAlign: "left",
                ...(isRight ? { bgcolor: "#e6f6ee", borderColor: "success.main", color: "#0b6b3f", fontWeight: 700,
                  "&:hover": { bgcolor: "#e6f6ee" } } : {}),
                ...(isWrongPick ? { bgcolor: "#fdecea", borderColor: "error.main", color: "#a4262c", fontWeight: 700,
                  "&:hover": { bgcolor: "#fdecea" } } : {}) }}>
              {opt}
            </Button>
          );
        })}
      </Stack>
      {!feedback ? (
        <Stack direction="row" spacing={1.5} alignItems="center" useFlexGap flexWrap="wrap">
          <Typography variant="body2">How sure are you?</Typography>
          <ToggleButtonGroup size="small" exclusive value={confidence} onChange={(_, v) => v && setConfidence(v)}
            aria-label="How sure are you?">
            <ToggleButton value="sure">Sure</ToggleButton>
            <ToggleButton value="unsure">Unsure</ToggleButton>
          </ToggleButtonGroup>
          <Box sx={{ flex: 1 }} />
          <Button variant="contained" disabled={choice === null || !confidence || busy} onClick={check}
            data-testid="runner-check">
            Check
          </Button>
        </Stack>
      ) : (
        <>
          <Alert severity={feedback.correct ? "success" : "error"}
            icon={feedback.correct ? <CheckCircleRoundedIcon /> : <ErrorRoundedIcon />}>
            <b>{feedback.correct ? "Correct!" : "Not quite."}</b> {feedback.explain}
            {feedback.flag === "confident_wrong" ? <Box sx={{ mt: 0.5 }}>You were sure, so this goes to the top of your plan.</Box> : null}
            {feedback.flag === "lucky_guess" ? <Box sx={{ mt: 0.5 }}>Right, but you were unsure. We'll practise it again.</Box> : null}
          </Alert>
          <Box><Button variant="contained" onClick={next} autoFocus>{i + 1 < questions.length ? "Next question" : "Finish"}</Button></Box>
        </>
      )}
    </Stack>
  );
};

QuestionRunner.propTypes = {
  title: PropTypes.string,
  questions: PropTypes.array.isRequired,
  quizId: PropTypes.string.isRequired,
  mode: PropTypes.string,
  onDone: PropTypes.func.isRequired,
  onError: PropTypes.func.isRequired,
};

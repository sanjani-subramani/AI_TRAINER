import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import {
  Alert, Box, Button, Chip, List, ListItemButton, ListItemText, MenuItem, Paper, Stack, TextField, Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useCallback, useEffect, useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";
import { Markdown } from "../../Markdown";
import { QuizRunner } from "./QuizRunner";

const LANGS = [
  { value: "en", label: "English" },
  { value: "ta", label: "தமிழ் (draft)" },
  { value: "hi", label: "हिन्दी (draft)" },
];

/** Learning path: lessons in order, the quiz, the Remedial Tutor (weak topics + retest) and teach-back. */
export const LearnSection = ({ overview, onChanged, onError, openLessonId }) => {
  const [view, setView] = useState({ kind: "list" });
  const [lang, setLang] = useState("en");
  const [remedial, setRemedial] = useState(null);
  const [teach, setTeach] = useState({ text: "", result: null, busy: false });

  const run = useCallback(async (fn) => {
    try {
      return await fn();
    } catch (err) {
      onError(err.message);
      return null;
    }
  }, [onError]);

  const openLesson = useCallback(async (id, language = lang) => {
    const lesson = await run(() => trainerService.lesson(id, language));
    if (lesson) setView({ kind: "lesson", lesson });
  }, [lang, run]);

  useEffect(() => {
    if (openLessonId) openLesson(openLessonId);
  }, [openLessonId]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadRemedial = async () => {
    const data = await run(() => trainerService.remedial());
    if (data) setRemedial(data.items);
  };

  const startQuiz = async (id) => {
    const quiz = await run(() => trainerService.quiz(id));
    if (quiz) setView({ kind: "quiz", quiz, mode: "quiz" });
  };

  const submitQuiz = async (answers, mode) => {
    const res = await run(() => trainerService.submitQuiz(view.quiz.id === "retest" ? "retest" : view.quiz.id,
      answers, mode));
    onChanged();
    return res;
  };

  const finishLesson = async () => {
    await run(() => trainerService.completeLesson(view.lesson.id));
    onChanged();
    setView({ kind: "list" });
  };

  const sendTeachBack = async () => {
    setTeach((t) => ({ ...t, busy: true }));
    const res = await run(() => trainerService.teachBack(view.lesson.topic, teach.text, lang));
    setTeach((t) => ({ ...t, busy: false, result: res }));
  };

  if (view.kind === "quiz") {
    return (
      <QuizRunner
        quiz={view.quiz}
        mode={view.mode}
        onSubmit={submitQuiz}
        onDone={() => { setView({ kind: "list" }); setRemedial(null); }}
        onOpenLesson={(id) => openLesson(id)}
      />
    );
  }

  if (view.kind === "lesson") {
    const { lesson } = view;
    return (
      <Box data-testid="lesson-view">
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
          <Button size="small" onClick={() => setView({ kind: "list" })}>← All lessons</Button>
          <TextField select size="small" value={lang} sx={{ ml: "auto", minWidth: 130 }}
            onChange={(e) => { setLang(e.target.value); openLesson(lesson.id, e.target.value); }}>
            {LANGS.map((l) => <MenuItem key={l.value} value={l.value}>{l.label}</MenuItem>)}
          </TextField>
        </Stack>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>{lesson.title}</Typography>
        <Stack direction="row" spacing={0.5} sx={{ my: 0.5 }}>
          {lesson.status !== "approved" ? <Chip size="small" color="warning" label="Draft: not yet approved" /> : null}
          {lesson.needs_confirmation ? <Chip size="small" color="warning" label="Needs confirmation" /> : null}
          {lesson.lang !== "en" ? <Chip size="small" label="Machine-assisted draft translation" /> : null}
        </Stack>
        <Markdown text={(lesson.body || "").replace(/^\s*#\s+[^\n]*\n/, "")} />
        <Button variant="contained" sx={{ mt: 1 }} onClick={finishLesson} data-testid="lesson-complete">
          I have read this
        </Button>
        <Paper variant="outlined" sx={{ p: 1.25, mt: 2 }}>
          <Typography variant="subtitle2">Teach it back</Typography>
          <Typography variant="caption" color="text.secondary">
            Explain this lesson in your own words, as if to a new colleague.
          </Typography>
          <TextField fullWidth multiline minRows={3} size="small" sx={{ mt: 1 }} value={teach.text}
            onChange={(e) => setTeach({ text: e.target.value, result: null, busy: false })} />
          <Button size="small" sx={{ mt: 1 }} variant="outlined" disabled={teach.text.trim().length < 20 || teach.busy}
            onClick={sendTeachBack}>
            Check my explanation
          </Button>
          {teach.result ? (
            <Alert severity={teach.result.score >= 70 ? "success" : "info"} sx={{ mt: 1 }}>
              Score {teach.result.score}/100 ({teach.result.engine === "llm" ? "AI" : "keyword check"}).
              {teach.result.feedback ? ` ${teach.result.feedback}` : ""}
              {teach.result.missing?.length ? ` You could add: ${teach.result.missing.join("; ")}.` : ""}
              {teach.result.wrong?.length ? ` Check again: ${teach.result.wrong.join("; ")}.` : ""}
            </Alert>
          ) : null}
        </Paper>
      </Box>
    );
  }

  const lessons = overview?.lessons || [];
  const done = lessons.filter((l) => l.done).length;
  return (
    <Box>
      <Typography variant="subtitle2">Lessons ({done}/{lessons.length} read)</Typography>
      <List dense disablePadding>
        {lessons.map((l) => (
          <ListItemButton key={l.id} onClick={() => openLesson(l.id)} data-testid={`lesson-${l.id}`}>
            <ListItemText
              primary={l.title}
              secondary={`${l.minutes || 3} min${l.needsConfirmation ? " · needs confirmation" : ""}`}
            />
            {l.done ? <CheckCircleRoundedIcon color="success" fontSize="small" /> : null}
          </ListItemButton>
        ))}
      </List>
      <Typography variant="subtitle2" sx={{ mt: 2 }}>Quizzes</Typography>
      {(overview?.quizzes || []).map((z) => (
        <Button key={z.id} variant="outlined" size="small" sx={{ mt: 0.5, mr: 1 }} onClick={() => startQuiz(z.id)}
          data-testid={`quiz-${z.id}`}>
          {z.title} ({z.questions})
        </Button>
      ))}
      <Typography variant="subtitle2" sx={{ mt: 2 }}>Remedial Tutor</Typography>
      <Button size="small" onClick={loadRemedial}>What should I practise next?</Button>
      {remedial ? (
        remedial.length === 0 ? (
          <Alert severity="success" sx={{ mt: 1 }}>No weak topics right now. Well done.</Alert>
        ) : (
          remedial.map((r) => (
            <Paper key={r.topic} variant="outlined" sx={{ p: 1.25, mt: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {r.topic} {r.risky ? <Chip size="small" color="error" label="Compliance" /> : null}
              </Typography>
              <Typography variant="caption" component="div">{r.reason}</Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 0.75 }}>
                {r.lessonId ? <Button size="small" onClick={() => openLesson(r.lessonId)}>Read the lesson</Button> : null}
                {r.questions?.length ? (
                  <Button size="small" variant="outlined"
                    onClick={() => setView({ kind: "quiz", mode: "retest",
                      quiz: { id: "retest", title: `Retest: ${r.topic}`, questions: r.questions } })}>
                    Retest ({r.questions.length})
                  </Button>
                ) : null}
              </Stack>
            </Paper>
          ))
        )
      ) : null}
    </Box>
  );
};

LearnSection.propTypes = {
  overview: PropTypes.object,
  onChanged: PropTypes.func.isRequired,
  onError: PropTypes.func.isRequired,
  openLessonId: PropTypes.string,
};

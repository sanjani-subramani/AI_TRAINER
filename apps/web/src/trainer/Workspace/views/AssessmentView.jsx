import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import {
  Alert, Box, Button, Chip, Grid, Paper, Stack, Tab, Tabs, Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useCallback, useEffect, useState } from "react";
import { trainerService } from "../../../services/trainer/trainerService";
import { Markdown } from "../../Markdown";
import { MasteryBars, PracticeLabel, StateView } from "../ui";
import { QuestionRunner } from "./QuestionRunner";
import { ReportView } from "./ReportView";

/** One lesson, then "Mark as read" and a 2-question retest of its topic. */
export const LessonView = ({ lessonId, onBack, onRetest, onError }) => {
  const [lesson, setLesson] = useState(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      setLesson(await trainerService.lesson(lessonId));
    } catch (err) {
      setError(`Could not open the lesson: ${err.message}`);
    }
  }, [lessonId]);
  useEffect(() => { load(); }, [load]);

  const finish = async () => {
    try {
      await trainerService.completeLesson(lessonId);
      setDone(true);
    } catch (err) {
      onError(err.message);
    }
  };

  return (
    <Stack spacing={1.5}>
      <Box><Button startIcon={<ArrowBackRoundedIcon />} onClick={onBack}>Back to my plan</Button></Box>
      <StateView loading={!lesson && !error} error={error} onRetry={load} loadingText="Opening the lesson…">
        {lesson ? (
          <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }} data-testid="lesson">
            <Stack direction="row" spacing={1} sx={{ mb: 1 }} useFlexGap flexWrap="wrap">
              {lesson.minutes ? <Chip size="small" label={`${lesson.minutes} min`} /> : null}
              {lesson.practice_example ? <PracticeLabel /> : null}
              {lesson.status !== "approved" && !lesson.practice_example ? (
                <Chip size="small" variant="outlined" label="Draft: waiting for admin approval" />
              ) : null}
            </Stack>
            <Markdown text={lesson.body} />
            <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
              <Button variant={done ? "outlined" : "contained"} onClick={finish} disabled={done}>
                {done ? "Marked as read" : "Mark as read"}
              </Button>
              {lesson.topic ? (
                <Button variant={done ? "contained" : "outlined"} startIcon={<ReplayRoundedIcon />}
                  onClick={() => onRetest(lesson.topic)}>
                  Retest this topic
                </Button>
              ) : null}
            </Stack>
          </Paper>
        ) : null}
      </StateView>
    </Stack>
  );
};

LessonView.propTypes = {
  lessonId: PropTypes.string.isRequired, onBack: PropTypes.func.isRequired, onRetest: PropTypes.func.isRequired,
  onError: PropTypes.func.isRequired,
};

/** TRAINING CLONE ONLY: personalised training: diagnostic, mastery per topic, weak areas with lesson + retest, and
 * the progress report. Mastery is computed by fixed rules from the trainee's own answers. */
export const AssessmentView = ({ openLesson, openTopicRetest, startDiagnostic, onError }) => {
  const [tab, setTab] = useState("plan");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [runner, setRunner] = useState(null); // {title, questions, quizId, mode}
  const [lessonId, setLessonId] = useState(openLesson || null);

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await trainerService.assessment());
    } catch (err) {
      setError(`Could not load your plan: ${err.message}`);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (openLesson) setLessonId(openLesson); }, [openLesson]);

  const diagnostic = useCallback(async () => {
    try {
      const d = await trainerService.diagnostic();
      setLessonId(null);
      setRunner({ title: "Check-up: one question per topic", questions: d.questions, quizId: "diagnostic", mode: "quiz" });
    } catch (err) {
      onError(err.message);
    }
  }, [onError]);

  const retest = useCallback(async (topic) => {
    try {
      const r = await trainerService.retest([topic]);
      setLessonId(null);
      if (!r.questions.length) {
        onError("No retest questions for this topic yet.");
        return;
      }
      setRunner({ title: r.title, questions: r.questions, quizId: "retest", mode: "retest" });
    } catch (err) {
      onError(err.message);
    }
  }, [onError]);

  useEffect(() => { if (startDiagnostic) diagnostic(); }, [startDiagnostic, diagnostic]);
  useEffect(() => { if (openTopicRetest) retest(openTopicRetest); }, [openTopicRetest, retest]);

  if (runner) {
    return (
      <QuestionRunner {...runner} onError={onError} onDone={() => { setRunner(null); setTab("plan"); load(); }} />
    );
  }
  if (lessonId) {
    return <LessonView lessonId={lessonId} onBack={() => { setLessonId(null); load(); }} onRetest={retest} onError={onError} />;
  }

  return (
    <Stack spacing={2} data-testid="assessment">
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>My training plan</Typography>
        <Typography variant="body2" color="text.secondary">
          Your mastery per topic, your weak areas first, and a lesson plus a quick retest for each.
        </Typography>
      </Box>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} aria-label="Plan or report">
        <Tab value="plan" label="Plan" />
        <Tab value="report" label="Progress report" />
      </Tabs>
      {tab === "report" ? <ReportView onError={onError} /> : (
        <StateView loading={!data && !error} error={error} onRetry={load} loadingText="Working out your plan…">
          {data ? (
            <Stack spacing={2}>
              {data.answered === 0 ? (
                <Paper sx={{ p: 3, borderRadius: 3, textAlign: "center", bgcolor: "#f3f8fd" }} variant="outlined">
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>Start with a 5-minute check-up</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    One question per topic. Say if you are sure. We use it to build your plan.
                  </Typography>
                  <Button variant="contained" size="large" onClick={diagnostic} data-testid="start-diagnostic">Start check-up</Button>
                </Paper>
              ) : (
                <Stack direction="row" spacing={1}>
                  <Button variant="outlined" onClick={diagnostic}>Retake the check-up</Button>
                </Stack>
              )}
              {data.weak.length ? (
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Work on these first</Typography>
                  <Grid container spacing={1.5}>
                    {data.weak.map((w) => (
                      <Grid item xs={12} md={6} key={w.topic}>
                        <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 3, borderLeft: 4,
                          borderLeftColor: w.risky ? "error.main" : "warning.main" }} data-testid={`weak-${w.topic}`}>
                          <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
                            <Typography variant="subtitle2" sx={{ fontWeight: 700, flex: 1 }}>{w.label}</Typography>
                            <Chip size="small" label={`${w.pct}%`} />
                            {w.practice ? <PracticeLabel /> : null}
                          </Stack>
                          <Typography variant="caption" color={w.risky ? "error.main" : "text.secondary"}>{w.reason}</Typography>
                          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                            {w.lessonId ? (
                              <Button size="small" variant="contained" startIcon={<MenuBookRoundedIcon />}
                                onClick={() => setLessonId(w.lessonId)}>Lesson</Button>
                            ) : null}
                            <Button size="small" variant="outlined" startIcon={<ReplayRoundedIcon />}
                              onClick={() => retest(w.topic)}>Retest</Button>
                          </Stack>
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              ) : data.answered ? <Alert severity="success">No weak areas right now. Well done!</Alert> : null}
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Mastery by topic</Typography>
                <MasteryBars topics={data.topics} />
                <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
                  Mastery = your last 4 answers on the topic. Compliance topics need 90% and no confident mistakes.
                  Practice-example topics never count towards sign-off.
                </Typography>
              </Paper>
            </Stack>
          ) : null}
        </StateView>
      )}
    </Stack>
  );
};

AssessmentView.propTypes = {
  openLesson: PropTypes.string, openTopicRetest: PropTypes.string, startDiagnostic: PropTypes.number,
  onError: PropTypes.func.isRequired,
};

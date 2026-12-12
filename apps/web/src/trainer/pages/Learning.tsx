import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControlLabel,
  LinearProgress,
  Radio,
  RadioGroup,
  Step,
  StepLabel,
  Stepper,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import MicIcon from '@mui/icons-material/Mic';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { errMsg, get, post } from '../../api/client';
import { PageHeader } from '../../components/common';
import { notify } from '../../store/ui';
import Markdown from '../Markdown';
import { speak, stopSpeaking, useSpeechToText } from '../speech';

function DraftBanner({ status }: { status?: string }) {
  const { t } = useTranslation();
  if (status === 'approved') return null;
  return (
    <Alert severity="warning" sx={{ mb: 2 }} data-testid="draft-label">
      {t('common.draft')} — not yet approved by Kodachadri's manager and the supervisor.
    </Alert>
  );
}

function LessonBody({ lesson }: { lesson: any }) {
  const { i18n } = useTranslation();
  const [reading, setReading] = useState(false);
  const plain = lesson.body.replace(/[#*|`>-]/g, ' ');
  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1, gap: 1 }}>
          <Chip size="small" label={`${lesson.minutes ?? 2} min read`} />
          {lesson.risky && <Chip size="small" color="error" label="Risky topic" />}
          {lesson.lang && lesson.lang !== 'en' && <Chip size="small" label={lesson.lang.toUpperCase()} />}
          <Box sx={{ flex: 1 }} />
          <Button
            size="small"
            startIcon={<VolumeUpIcon />}
            onClick={() => {
              if (reading) {
                stopSpeaking();
                setReading(false);
              } else {
                setReading(true);
                speak(plain, lesson.lang ?? i18n.language, { onEnd: () => setReading(false) });
              }
            }}
          >
            {reading ? 'Stop' : 'Read aloud'}
          </Button>
        </Box>
        <Markdown text={lesson.body} />
      </CardContent>
    </Card>
  );
}

export function LessonPage() {
  const { id } = useParams();
  const { i18n } = useTranslation();
  const nav = useNavigate();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['lesson', id, i18n.language], queryFn: () => get(`/trainer/lessons/${id}`, { lang: i18n.language }) });
  if (q.error) return <Alert severity="error">{errMsg(q.error)}</Alert>;
  if (!q.data) return <LinearProgress />;
  const done = async () => {
    await post(`/trainer/lessons/${id}/complete`);
    qc.invalidateQueries({ queryKey: ['trainer-overview'] });
    notify('Lesson marked as done');
    nav('/trainer');
  };
  return (
    <Box sx={{ maxWidth: 860 }}>
      <PageHeader title={q.data.title} crumbs={['AI Trainer', 'Lessons', q.data.title]} />
      <DraftBanner status={q.data.status} />
      <LessonBody lesson={q.data} />
      <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
        <Button variant="contained" color="secondary" onClick={done} data-testid="lesson-done">I have read this</Button>
        {q.data.topic && <Button onClick={() => nav(`/trainer/remedial/${q.data.topic}`)}>Explain it back (teach-back)</Button>}
      </Box>
    </Box>
  );
}

/* ------------------------------------------------------------------ quiz + retest */
function QuizRunner({ quiz, mode, onDone }: { quiz: any; mode: string; onDone?: (r: any) => void }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [ans, setAns] = useState<Record<string, { choice: number | null; confidence: string }>>({});
  const [res, setRes] = useState<any>(null);
  const answered = quiz.questions.filter((q: any) => ans[q.id]?.choice != null).length;
  const set = (id: string, patch: Partial<{ choice: number; confidence: string }>) =>
    setAns((a) => ({ ...a, [id]: { ...(a[id] ?? { choice: null, confidence: 'sure' }), ...patch } }));
  const submit = async () => {
    try {
      const body = { mode, answers: Object.fromEntries(Object.entries(ans).filter(([, v]) => v.choice != null)) };
      const r = await post(`/trainer/quizzes/${quiz.id}/submit`, body);
      setRes(r);
      qc.invalidateQueries({ queryKey: ['trainer-overview'] });
      onDone?.(r);
      setTimeout(() => document.querySelector('[data-testid=quiz-score]')?.scrollIntoView({ block: 'center' }), 50);
    } catch (e) {
      notify(errMsg(e), 'error');
    }
  };
  if (res) {
    return (
      <Box>
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h4" data-testid="quiz-score">{res.score} / {res.total}</Typography>
            <Typography color="text.secondary">{res.pct}% correct</Typography>
            {res.results.some((r: any) => r.flag === 'confident_wrong' && r.risky) && (
              <Alert severity="error" sx={{ mt: 1 }}>
                You were <b>sure</b> but wrong on a risky topic. This is the most important thing to fix before live calls.
              </Alert>
            )}
            {res.remedial.length > 0 ? (
              <Box sx={{ mt: 2 }}>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Remedial Tutor — reteach only these topics:</Typography>
                {res.remedial.map((r: any) => (
                  <Button key={r.topic} variant="contained" color="secondary" sx={{ mr: 1, mb: 1 }} onClick={() => nav(`/trainer/remedial/${r.topic}`)} data-testid={`remedial-${r.topic}`}>
                    Reteach: {r.topic}
                  </Button>
                ))}
              </Box>
            ) : (
              <Alert severity="success" sx={{ mt: 2 }}>All correct and confident — well done.</Alert>
            )}
          </CardContent>
        </Card>
        {res.results.map((r: any, i: number) => {
          const q = quiz.questions.find((x: any) => x.id === r.id);
          return (
            <Card key={r.id} sx={{ mb: 1.5 }}>
              <CardContent>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                  {r.correct ? <CheckCircleIcon color="success" /> : <CancelIcon color="error" />}
                  <Box>
                    <Typography sx={{ fontWeight: 600 }}>{i + 1}. {q?.q}</Typography>
                    <Typography variant="body2">Correct answer: <b>{q?.options[r.answer]}</b></Typography>
                    {!r.correct && <Typography variant="body2" color="error">Your answer: {q?.options[r.your]}</Typography>}
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{r.explain}</Typography>
                    {r.flag === 'confident_wrong' && <Chip size="small" color="error" label="Sure but wrong" sx={{ mt: 0.5 }} />}
                    {r.flag === 'lucky_guess' && <Chip size="small" color="warning" label="Right but unsure — will be rechecked" sx={{ mt: 0.5 }} />}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          );
        })}
        <Button onClick={() => nav('/trainer')}>Back to my training</Button>
      </Box>
    );
  }
  return (
    <Box>
      <DraftBanner status={quiz.status} />
      <LinearProgress variant="determinate" value={(answered * 100) / Math.max(1, quiz.questions.length)} sx={{ mb: 2, height: 8, borderRadius: 4 }} />
      {quiz.questions.map((q: any, i: number) => (
        <Card key={q.id} sx={{ mb: 1.5 }} data-testid={`question-${i}`}>
          <CardContent>
            <Typography sx={{ fontWeight: 600 }}>
              {i + 1}. {q.q} {q.risky && <Chip size="small" color="error" variant="outlined" label="Risky" sx={{ ml: 1 }} />}
            </Typography>
            <RadioGroup value={ans[q.id]?.choice ?? ''} onChange={(e) => set(q.id, { choice: Number(e.target.value) })}>
              {q.options.map((o: string, j: number) => (
                <FormControlLabel key={j} value={j} control={<Radio size="small" />} label={o} />
              ))}
            </RadioGroup>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="body2" color="text.secondary">How sure are you?</Typography>
              <ToggleButtonGroup size="small" exclusive value={ans[q.id]?.confidence ?? 'sure'} onChange={(_, v) => v && set(q.id, { confidence: v })}>
                <ToggleButton value="sure">{t('trainer.sure')}</ToggleButton>
                <ToggleButton value="unsure">{t('trainer.unsure')}</ToggleButton>
              </ToggleButtonGroup>
            </Box>
          </CardContent>
        </Card>
      ))}
      <Button variant="contained" color="secondary" disabled={answered < quiz.questions.length} onClick={submit} data-testid="quiz-submit">
        Submit ({answered}/{quiz.questions.length})
      </Button>
    </Box>
  );
}

export function QuizPage() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const topics = sp.get('topics') ?? '';
  const isRetest = id === 'retest';
  const q = useQuery({
    queryKey: ['quiz', id, topics],
    queryFn: () => (isRetest ? get('/trainer/retest', { topics }) : get(`/trainer/quizzes/${id}`)),
    staleTime: Infinity,
  });
  if (q.error) return <Alert severity="error">{errMsg(q.error)}</Alert>;
  if (!q.data) return <LinearProgress />;
  return (
    <Box sx={{ maxWidth: 860 }}>
      <PageHeader title={q.data.title} crumbs={['AI Trainer', isRetest ? 'Retest' : 'Quiz']} />
      {isRetest && <Alert severity="info" sx={{ mb: 2 }}>New questions on the topics you were retaught.</Alert>}
      <QuizRunner key={id + topics} quiz={q.data} mode={isRetest ? 'retest' : 'quiz'} />
    </Box>
  );
}

/* ------------------------------------------------------------------ Remedial Tutor: reteach -> teach-back -> retest */
export function RemedialPage() {
  const { topic = '' } = useParams();
  const { i18n } = useTranslation();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [text, setText] = useState('');
  const [res, setRes] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const stt = useSpeechToText(i18n.language);
  const ov = useQuery({ queryKey: ['trainer-overview'], queryFn: () => get('/trainer/overview') });
  const lessonId = useMemo(() => ov.data?.lessons.find((l: any) => l.topic === topic)?.id, [ov.data, topic]);
  const lesson = useQuery({
    queryKey: ['lesson', lessonId, i18n.language],
    queryFn: () => get(`/trainer/lessons/${lessonId}`, { lang: i18n.language }),
    enabled: !!lessonId,
  });
  const submitTb = async () => {
    setBusy(true);
    try {
      const r = await post('/trainer/teachback', { topic, text });
      setRes(r);
      if (r.passed) setStep(2);
    } catch (e) {
      notify(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  if (ov.data && !lessonId) return <Alert severity="info">No lesson is available for the topic "{topic}" yet.</Alert>;
  if (!lesson.data) return <LinearProgress />;
  return (
    <Box sx={{ maxWidth: 860 }}>
      <PageHeader title={`Remedial Tutor: ${lesson.data.title}`} crumbs={['AI Trainer', 'Remedial Tutor']} />
      <Stepper activeStep={step} sx={{ mb: 3 }}>
        <Step><StepLabel>Re-learn (under 2 min)</StepLabel></Step>
        <Step><StepLabel>Teach it back</StepLabel></Step>
        <Step><StepLabel>Retest with new questions</StepLabel></Step>
      </Stepper>
      {step === 0 && (
        <>
          <DraftBanner status={lesson.data.status} />
          <LessonBody lesson={lesson.data} />
          <Button variant="contained" color="secondary" sx={{ mt: 2 }} onClick={() => setStep(1)} data-testid="remedial-next">
            I've read it — let me explain
          </Button>
        </>
      )}
      {step === 1 && (
        <Card>
          <CardContent>
            <Typography sx={{ mb: 1 }}>
              Explain <b>{lesson.data.title}</b> in your own words, as if teaching a new colleague. Type it, or press the microphone and say it.
            </Typography>
            <TextField
              multiline
              minRows={5}
              fullWidth
              value={text + (stt.listening && stt.interim ? ` ${stt.interim}` : '')}
              onChange={(e) => setText(e.target.value)}
              placeholder="In my own words…"
              inputProps={{ 'data-testid': 'teachback-text' }}
            />
            <Box sx={{ display: 'flex', gap: 1, mt: 1.5 }}>
              {stt.supported && (
                <Button
                  startIcon={<MicIcon />}
                  color={stt.listening ? 'error' : 'primary'}
                  variant="outlined"
                  onClick={() => (stt.listening ? stt.stop() : stt.start((t) => setText((x) => (x ? x + ' ' : '') + t)))}
                >
                  {stt.listening ? 'Stop' : 'Speak'}
                </Button>
              )}
              <Button variant="contained" color="secondary" onClick={submitTb} disabled={busy || text.trim().length < 10} data-testid="teachback-submit">
                Check my explanation
              </Button>
              <Button onClick={() => setStep(0)}>Read again</Button>
            </Box>
            {res && (
              <Alert severity={res.passed ? 'success' : 'warning'} sx={{ mt: 2 }} data-testid="teachback-result">
                <b>Score {res.score}/100.</b> {res.feedback}
                {res.missing?.length > 0 && <Box sx={{ mt: 0.5 }}>Missing: {res.missing.join(', ')}</Box>}
                {res.engine === 'rules' && <Box sx={{ mt: 0.5, fontSize: 12 }}>(Offline check: key-point coverage. Start Ollama for an AI grader.)</Box>}
              </Alert>
            )}
            {res && !res.passed && (
              <Button sx={{ mt: 1 }} onClick={() => setStep(2)}>Skip to retest anyway</Button>
            )}
          </CardContent>
        </Card>
      )}
      {step === 2 && (
        <Card>
          <CardContent>
            {res?.passed && (
              <Alert severity="success" sx={{ mb: 2 }} data-testid="teachback-result">
                <b>Teach-back score {res.score}/100.</b> {res.feedback}
              </Alert>
            )}
            <Typography sx={{ mb: 2 }}>Good. Now answer a few new questions on <b>{topic}</b> to prove it stuck.</Typography>
            <Button variant="contained" color="secondary" onClick={() => nav(`/trainer/quiz/retest?topics=${encodeURIComponent(topic)}`)} data-testid="start-retest">
              Start retest
            </Button>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}

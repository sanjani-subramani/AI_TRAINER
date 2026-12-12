import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Drawer,
  IconButton,
  LinearProgress,
  List,
  ListItemButton,
  ListItemText,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import MicIcon from '@mui/icons-material/Mic';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import ThumbUpOutlinedIcon from '@mui/icons-material/ThumbUpOutlined';
import ThumbDownOutlinedIcon from '@mui/icons-material/ThumbDownOutlined';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { errMsg, get, post } from '../api/client';
import { labelForPath } from '../menu';
import { notify, useUi } from '../store/ui';
import { useAuth } from '../store/auth';
import { StatusChip } from '../components/common';
import { tokens } from '../theme';
import { useTrainer } from './trainerStore';
import { useSpeechToText } from './speech';
import { useDialer } from '../pages/crm/dialerStore';

const TABS = ['guide', 'tasks', 'learn', 'ask', 'practice'] as const;

function GuidePanel() {
  const { t, i18n } = useTranslation();
  const loc = useLocation();
  const { startTour } = useTrainer();
  const { closeTrainer, openTrainer } = useUi();
  const tours = useQuery({ queryKey: ['tours', loc.pathname, i18n.language], queryFn: () => get('/trainer/tours', { route: loc.pathname, lang: i18n.language }) });
  const shell = useQuery({ queryKey: ['tours', '/dashboard', i18n.language], queryFn: () => get('/trainer/tours', { route: '/dashboard', lang: i18n.language }) });
  const tasks = useQuery({ queryKey: ['trainer-tasks'], queryFn: () => get('/trainer/tasks') });
  const here = (tasks.data ?? []).filter((x: any) => x.route && loc.pathname.startsWith(x.route.split('?')[0]) && x.status !== 'passed');
  const label = labelForPath(loc.pathname, loc.search) || loc.pathname;
  const go = (tour: any) => {
    closeTrainer();
    setTimeout(() => startTour(tour), 300);
  };
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">{t('trainer.onThisScreen')}</Typography>
      <Typography variant="h6" sx={{ mb: 1 }}>{label}</Typography>
      {(tours.data ?? []).map((tour: any) => (
        <Button key={tour.id} fullWidth variant="contained" color="secondary" startIcon={<PlayCircleOutlineIcon />} onClick={() => go(tour)} sx={{ mb: 1 }} data-testid="start-tour">
          {t('trainer.startTour')}: {tour.title}
        </Button>
      ))}
      {tours.data && tours.data.length === 0 && <Alert severity="info" sx={{ mb: 1 }}>{t('trainer.noTour')}</Alert>}
      {(shell.data ?? []).filter(() => loc.pathname !== '/dashboard').map((tour: any) => (
        <Button key={tour.id} fullWidth variant="outlined" onClick={() => go(tour)} sx={{ mb: 1 }}>
          {tour.title}
        </Button>
      ))}
      {here.length > 0 && (
        <>
          <Divider sx={{ my: 2 }} />
          <Typography variant="subtitle1">Practice tasks on this screen</Typography>
          <List dense>
            {here.map((x: any) => (
              <ListItemButton key={x.id} onClick={() => { useTrainer.getState().setActiveTask(x.id); openTrainer('tasks'); }}>
                <ListItemText primary={x.title} secondary={x.goal} />
              </ListItemButton>
            ))}
          </List>
        </>
      )}
    </Box>
  );
}

function TaskCard({ task }: { task: any }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { closeTrainer } = useUi();
  const [hint, setHint] = useState<{ text: string; n: number; more: boolean } | null>(null);
  const [res, setRes] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const start = async () => {
    const r = await post(`/trainer/tasks/${task.id}/start`);
    qc.invalidateQueries({ queryKey: ['trainer-tasks'] });
    if (r.route) nav(r.route);
    closeTrainer();
    notify(`Task started: ${task.title}`, 'info');
  };
  const getHint = async () => {
    const r = await get(`/trainer/tasks/${task.id}/hint`, { n: hint ? hint.n + 1 : 0 });
    setHint({ text: r.hint, n: r.n, more: r.more });
  };
  const check = async () => {
    setBusy(true);
    try {
      const r = await post(`/trainer/tasks/${task.id}/check`);
      setRes(r);
      qc.invalidateQueries({ queryKey: ['trainer-tasks'] });
      qc.invalidateQueries({ queryKey: ['trainer-overview'] });
      if (r.passed) notify(`Task passed: ${task.title}`, 'success');
    } catch (e) {
      notify(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card sx={{ mb: 1.5, borderColor: task.status === 'passed' ? tokens.success : undefined }} data-testid={`task-${task.id}`}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
          <Typography sx={{ fontWeight: 700, mr: 'auto' }}>{task.title}</Typography>
          <StatusChip value={task.status === 'not_started' ? undefined : task.status} />
        </Box>
        <Typography variant="body2" sx={{ mb: 1 }}>{task.goal}</Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button size="small" variant="outlined" onClick={start}>{t('trainer.startTask')}</Button>
          <Button size="small" onClick={getHint} disabled={!!hint && !hint.more}>{t('trainer.hint')}</Button>
          <Button size="small" variant="contained" color="secondary" onClick={check} disabled={busy} data-testid={`check-${task.id}`}>
            {t('trainer.check')}
          </Button>
        </Box>
        {hint && <Alert severity="info" sx={{ mt: 1 }}>{hint.text}</Alert>}
        {res && (
          <Box sx={{ mt: 1 }}>
            {res.results.map((r: any, i: number) => (
              <Box key={i} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', mt: 0.5 }}>
                {r.ok ? <CheckCircleIcon color="success" fontSize="small" /> : <CancelIcon color="error" fontSize="small" />}
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{r.message}</Typography>
                  <Typography variant="caption" color="text.secondary">{r.detail}</Typography>
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

function TasksPanel() {
  const tasks = useQuery({ queryKey: ['trainer-tasks'], queryFn: () => get('/trainer/tasks') });
  const { activeTask } = useTrainer();
  const list: any[] = tasks.data ?? [];
  const passed = list.filter((x) => x.status === 'passed').length;
  const sorted = [...list].sort((a, b) => (a.id === activeTask ? -1 : b.id === activeTask ? 1 : 0));
  return (
    <Box>
      <Typography variant="body2" color="text.secondary">
        You are graded on the result in your practice data, not on clicks. {passed}/{list.length} passed.
      </Typography>
      <LinearProgress variant="determinate" value={list.length ? (passed * 100) / list.length : 0} color="success" sx={{ my: 1.5, height: 8, borderRadius: 4 }} />
      {sorted.map((task) => (
        <TaskCard key={task.id} task={task} />
      ))}
    </Box>
  );
}

function LearnPanel() {
  const nav = useNavigate();
  const { closeTrainer } = useUi();
  const ov = useQuery({ queryKey: ['trainer-overview'], queryFn: () => get('/trainer/overview') });
  const r = ov.data?.readiness;
  const go = (p: string) => {
    nav(p);
    closeTrainer();
  };
  return (
    <Box>
      {r && (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="body2" color="text.secondary">Readiness</Typography>
            <Typography variant="h4">{r.risk_adjusted}%</Typography>
            <LinearProgress variant="determinate" value={r.risk_adjusted} color="secondary" sx={{ height: 8, borderRadius: 4, my: 1 }} />
            <Button size="small" onClick={() => go('/trainer')}>Open my training</Button>
          </CardContent>
        </Card>
      )}
      {r?.weak_topics?.some((w: any) => w.answered > 0) && (
        <>
          <Typography variant="subtitle1">Reteach me</Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
            {r.weak_topics.filter((w: any) => w.answered > 0).map((w: any) => (
              <Chip key={w.topic} label={w.topic + (w.risky && w.confident_wrong ? ' ⚠' : '')} color={w.risky ? 'error' : 'default'} onClick={() => go(`/trainer/remedial/${w.topic}`)} />
            ))}
          </Box>
        </>
      )}
      <Typography variant="subtitle1">Quizzes</Typography>
      <List dense>
        {(ov.data?.quizzes ?? []).map((q: any) => (
          <ListItemButton key={q.id} onClick={() => go(`/trainer/quiz/${q.id}`)}>
            <ListItemText primary={q.title} secondary={`${q.questions} questions`} />
          </ListItemButton>
        ))}
      </List>
      <Typography variant="subtitle1">Lessons (under 2 minutes each)</Typography>
      <List dense>
        {(ov.data?.lessons ?? []).map((l: any) => (
          <ListItemButton key={l.id} onClick={() => go(`/trainer/lesson/${l.id}`)}>
            <ListItemText primary={l.title} secondary={l.done ? 'Done ✓' : `${l.minutes} min`} />
            {l.status === 'draft' && <Chip size="small" label="Draft" variant="outlined" />}
          </ListItemButton>
        ))}
      </List>
    </Box>
  );
}

interface Msg {
  role: 'user' | 'bot';
  text: string;
  sources?: any[];
  answered?: boolean;
  engine?: string;
  logId?: number;
}

export function AskPanel() {
  const { t, i18n } = useTranslation();
  const loc = useLocation();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const stt = useSpeechToText(i18n.language);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs]);
  const send = async (text = q) => {
    if (!text.trim()) return;
    setMsgs((m) => [...m, { role: 'user', text }]);
    setQ('');
    setBusy(true);
    try {
      const r = await post('/trainer/ask', { question: text, route: loc.pathname, language: i18n.language });
      setMsgs((m) => [...m, { role: 'bot', text: r.answer, sources: r.sources, answered: r.answered, engine: r.engine, logId: r.log_id }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: 'bot', text: errMsg(e), answered: false }]);
    } finally {
      setBusy(false);
    }
  };
  const fb = async (id: number, helpful: boolean) => {
    await post(`/trainer/ask/${id}/feedback`, { helpful });
    notify('Thanks for the feedback', 'info');
  };
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ flex: 1, overflow: 'auto', pb: 1 }}>
        {msgs.length === 0 && (
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Answers come only from the training content, with sources. Try:
            </Typography>
            {['What is the installment for 3x30?', 'When does a lead go to Void?', 'Can I promise guaranteed returns?', 'What documents are needed to join?'].map((s) => (
              <Chip key={s} label={s} onClick={() => send(s)} sx={{ m: 0.5 }} variant="outlined" />
            ))}
          </Box>
        )}
        {msgs.map((m, i) => (
          <Box key={i} sx={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', mb: 1 }}>
            <Box sx={{ maxWidth: '88%', p: 1.25, borderRadius: 2, bgcolor: m.role === 'user' ? tokens.primary : '#F3F4F8', color: m.role === 'user' ? '#fff' : 'text.primary' }}>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }} data-testid={m.role === 'bot' ? 'ask-answer' : undefined}>{m.text}</Typography>
              {m.sources && m.sources.length > 0 && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="caption" sx={{ fontWeight: 700 }}>{t('trainer.sources')}:</Typography>
                  {m.sources.map((s: any, j: number) => (
                    <Box key={j} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Typography variant="caption">[{j + 1}] {s.title}</Typography>
                      {s.status === 'draft' && <Chip size="small" label={t('common.draft')} sx={{ height: 16, fontSize: 10 }} />}
                    </Box>
                  ))}
                </Box>
              )}
              {m.role === 'bot' && m.logId && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ mr: 'auto' }}>{m.engine === 'llm' ? 'AI answer' : 'From the lesson text (offline mode)'}</Typography>
                  <IconButton size="small" onClick={() => fb(m.logId!, true)} aria-label="helpful"><ThumbUpOutlinedIcon sx={{ fontSize: 14 }} /></IconButton>
                  <IconButton size="small" onClick={() => fb(m.logId!, false)} aria-label="not helpful"><ThumbDownOutlinedIcon sx={{ fontSize: 14 }} /></IconButton>
                </Box>
              )}
            </Box>
          </Box>
        ))}
        {busy && <CircularProgress size={20} />}
        <div ref={end} />
      </Box>
      <Box sx={{ display: 'flex', gap: 1, pt: 1 }}>
        <TextField
          value={stt.listening ? stt.interim || '…' : q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder={t('trainer.askPlaceholder')}
          fullWidth
          inputProps={{ 'aria-label': 'ask the trainer', 'data-testid': 'ask-input' }}
        />
        {stt.supported && (
          <Tooltip title="Speak your question">
            <IconButton color={stt.listening ? 'error' : 'default'} onClick={() => (stt.listening ? stt.stop() : stt.start((txt) => send(txt)))} aria-label="speak question">
              <MicIcon />
            </IconButton>
          </Tooltip>
        )}
        <IconButton color="secondary" onClick={() => send()} disabled={busy} aria-label={t('trainer.askSend')} data-testid="ask-send">
          <SendIcon />
        </IconButton>
      </Box>
    </Box>
  );
}

function PracticePanel() {
  const nav = useNavigate();
  const loc = useLocation();
  const { closeTrainer } = useUi();
  const { openPractice } = useDialer();
  const sessions = useQuery({ queryKey: ['roleplay-sessions'], queryFn: () => get('/roleplay/sessions') });
  const start = () => {
    closeTrainer();
    if (!loc.pathname.startsWith('/crm')) nav('/crm/my-dashboard');
    setTimeout(() => openPractice(true), 300);
  };
  return (
    <Box>
      <Typography variant="body2" sx={{ mb: 2 }}>
        Practise a full call with an AI customer inside the dialer. Afterwards you fill the real Dispose lead form and get a score with feedback.
      </Typography>
      <Button fullWidth variant="contained" startIcon={<SmartToyOutlinedIcon />} onClick={start} sx={{ bgcolor: '#5B3FD1', mb: 2 }} data-testid="drawer-start-practice">
        Start practice call
      </Button>
      <Typography variant="subtitle1">My practice calls</Typography>
      <List dense>
        {(sessions.data ?? []).map((s: any) => (
          <ListItemButton key={s.id} onClick={() => { nav(`/trainer/roleplay/${s.id}`); closeTrainer(); }}>
            <ListItemText primary={`${s.persona_name} · ${s.language.toUpperCase()}`} secondary={s.total != null ? `Score ${Math.round(s.total)}/100` : s.status} />
          </ListItemButton>
        ))}
        {sessions.data && sessions.data.length === 0 && <Typography variant="body2" color="text.secondary">No practice calls yet.</Typography>}
      </List>
    </Box>
  );
}

export default function TrainerDrawer() {
  const { t } = useTranslation();
  const { trainerOpen, trainerTab, closeTrainer, openTrainer } = useUi();
  const user = useAuth((s) => s.user);
  const idx = Math.max(0, TABS.indexOf(trainerTab as any));
  return (
    <Drawer anchor="right" open={trainerOpen} onClose={closeTrainer} PaperProps={{ sx: { width: { xs: '100%', sm: 440 } } }} data-tour="trainer-drawer">
      <Box sx={{ display: 'flex', alignItems: 'center', px: 2, py: 1.25, bgcolor: tokens.primary, color: '#fff' }}>
        <SmartToyOutlinedIcon sx={{ mr: 1 }} />
        <Box sx={{ mr: 'auto' }}>
          <Typography sx={{ fontWeight: 700 }}>{t('trainer.title')}</Typography>
          <Typography variant="caption">{user?.full_name} · {user?.role_label}</Typography>
        </Box>
        <IconButton color="inherit" onClick={closeTrainer} aria-label="close trainer">
          <CloseIcon />
        </IconButton>
      </Box>
      <Tabs value={idx} onChange={(_, v) => openTrainer(TABS[v])} variant="fullWidth" textColor="secondary" indicatorColor="secondary">
        <Tab label={t('trainer.guide')} />
        <Tab label={t('trainer.tasks')} data-testid="tab-tasks" />
        <Tab label={t('trainer.learn')} />
        <Tab label={t('trainer.ask')} data-testid="tab-ask" />
        <Tab label={t('trainer.practice')} sx={{ minWidth: 0 }} />
      </Tabs>
      <Box sx={{ p: 2, flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
        {idx === 0 && <GuidePanel />}
        {idx === 1 && <TasksPanel />}
        {idx === 2 && <LearnPanel />}
        {idx === 3 && <AskPanel />}
        {idx === 4 && <PracticePanel />}
      </Box>
    </Drawer>
  );
}

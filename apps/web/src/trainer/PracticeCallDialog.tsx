import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid2 as Grid,
  IconButton,
  LinearProgress,
  MenuItem,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import MicIcon from '@mui/icons-material/Mic';
import StopIcon from '@mui/icons-material/Stop';
import SendIcon from '@mui/icons-material/Send';
import CallEndIcon from '@mui/icons-material/CallEnd';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { errMsg, get, patch, post } from '../api/client';
import { useAuth } from '../store/auth';
import { notify } from '../store/ui';
import { useDialer } from '../pages/crm/dialerStore';
import { duration } from '../format';
import { tokens } from '../theme';
import { speak, stopSpeaking, useSpeechToText } from './speech';

type Step = 'consent' | 'setup' | 'call' | 'dispose' | 'score';
const LANGS = [
  { v: 'en', l: 'English' },
  { v: 'ta', l: 'தமிழ் Tamil' },
  { v: 'hi', l: 'हिन्दी Hindi' },
];

export function Transcript({ turns, flags, follow = false }: { turns: any[]; flags?: Record<number, any[]>; follow?: boolean }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (follow) end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [turns.length, follow]);
  return (
    <Box>
      {turns.map((t, i) => (
        <Box key={i} sx={{ display: 'flex', justifyContent: t.role === 'agent' ? 'flex-end' : 'flex-start', mb: 1 }}>
          <Box sx={{ maxWidth: '80%', p: 1.25, borderRadius: 2, bgcolor: t.role === 'agent' ? tokens.primary : '#F3F4F8', color: t.role === 'agent' ? '#fff' : 'text.primary' }}>
            <Typography variant="caption" sx={{ opacity: 0.75, display: 'block' }}>{t.role === 'agent' ? 'You' : 'AI customer'}</Typography>
            <Typography variant="body2">{t.text}</Typography>
            {flags?.[i]?.map((f: any, j: number) => (
              <Chip key={j} size="small" color="error" icon={<WarningAmberIcon />} label={f.why} sx={{ mt: 0.5, height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal', py: 0.25 } }} />
            ))}
          </Box>
        </Box>
      ))}
      <div ref={end} />
    </Box>
  );
}

export function ScoreView({ score }: { score: any }) {
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
        <Box sx={{ width: 96, height: 96, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: score.total >= 70 ? '#E8F8EC' : '#FFF1EB', border: `4px solid ${score.total >= 70 ? tokens.success : tokens.secondary}` }}>
          <Typography variant="h4" data-testid="call-score">{score.total}</Typography>
        </Box>
        <Box>
          <Typography variant="h6">{score.persona?.name}</Typography>
          <Typography variant="body2">{score.summary}</Typography>
          <Typography variant="caption" color="text.secondary">Call outcome: {String(score.outcome).replace('_', ' ')}</Typography>
        </Box>
      </Box>
      {score.criteria.map((c: any) => (
        <Box key={c.key} sx={{ mb: 1.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography sx={{ fontWeight: 600 }}>{c.label}</Typography>
            <Typography sx={{ fontWeight: 700 }}>{c.score}/{c.max}</Typography>
          </Box>
          <LinearProgress variant="determinate" value={(c.score * 100) / c.max} color={c.score === c.max ? 'success' : c.score === 0 ? 'error' : 'secondary'} sx={{ height: 6, borderRadius: 3, my: 0.5 }} />
          <Typography variant="body2" color="text.secondary">{c.feedback}</Typography>
        </Box>
      ))}
    </Box>
  );
}

function PracticeDisposition({ onSubmit, busy }: { onSubmit: (d: any) => void; busy: boolean }) {
  const meta = useQuery({ queryKey: ['crm-meta'], queryFn: () => get('/crm/meta') });
  const [connected, setConnected] = useState('');
  const [reason, setReason] = useState('');
  const [stage, setStage] = useState('');
  const [tag, setTag] = useState('');
  const [date, setDate] = useState('');
  const [scheme, setScheme] = useState('');
  const [comment, setComment] = useState('');
  const m = meta.data;
  const ok =
    connected === 'no' ? !!reason : connected === 'yes' && (stage === 'converted' ? !!scheme : stage === 'lost' ? !!tag : stage === 'in_progress' ? !!tag && !!date : false);
  return (
    <Box>
      <Alert severity="info" sx={{ mb: 2 }}>Fill the Dispose lead form exactly as you would after a real call. It is scored too.</Alert>
      <Typography sx={{ fontWeight: 600, mb: 1 }}>Was call connected?</Typography>
      <ToggleButtonGroup exclusive value={connected} onChange={(_, v) => v && setConnected(v)} sx={{ mb: 2 }}>
        <ToggleButton value="redial">Redial</ToggleButton>
        <ToggleButton value="no">Not connected</ToggleButton>
        <ToggleButton value="yes" data-testid="pd-yes">Yes connect</ToggleButton>
      </ToggleButtonGroup>
      {connected === 'no' && (
        <TextField select fullWidth label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} sx={{ mb: 2 }}>
          {(m?.not_connected_reasons ?? []).map((r: string) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
        </TextField>
      )}
      {connected === 'yes' && (
        <>
          <Typography sx={{ fontWeight: 600, mb: 1 }}>Stage</Typography>
          <ToggleButtonGroup exclusive value={stage} onChange={(_, v) => { if (v) { setStage(v); setTag(''); } }} sx={{ mb: 2 }}>
            <ToggleButton value="in_progress" data-testid="pd-in-progress">In progress</ToggleButton>
            <ToggleButton value="lost">Lost</ToggleButton>
            <ToggleButton value="converted">Converted</ToggleButton>
          </ToggleButtonGroup>
          {stage === 'in_progress' && (
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid size={6}>
                <TextField select fullWidth label="Tag" value={tag} onChange={(e) => setTag(e.target.value)} inputProps={{ 'data-testid': 'pd-tag' }}>
                  {(m?.in_progress_tags ?? []).map((r: string) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid size={6}>
                <TextField type="date" fullWidth label="Next follow up date" InputLabelProps={{ shrink: true }} value={date}
                  inputProps={{ min: dayjs().format('YYYY-MM-DD'), 'data-testid': 'pd-date' }} onChange={(e) => setDate(e.target.value)} />
              </Grid>
            </Grid>
          )}
          {stage === 'lost' && (
            <TextField select fullWidth label="Tag" value={tag} onChange={(e) => setTag(e.target.value)} sx={{ mb: 2 }}>
              {(m?.lost_tags ?? []).map((r: string) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
            </TextField>
          )}
          {stage === 'converted' && (
            <TextField select fullWidth label="Select product" value={scheme} onChange={(e) => setScheme(e.target.value)} sx={{ mb: 2 }}>
              {(m?.schemes ?? []).map((r: string) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
            </TextField>
          )}
        </>
      )}
      <TextField fullWidth multiline minRows={2} label="Comments" value={comment} onChange={(e) => setComment(e.target.value)} sx={{ mb: 2 }} />
      <Button variant="contained" color="secondary" disabled={!ok || busy} data-testid="pd-submit"
        onClick={() => onSubmit({ connected, reason, stage, tag, next_followup_date: date, scheme, comment })}>
        Submit disposition & get my score
      </Button>
    </Box>
  );
}

export default function PracticeCallDialog() {
  const qc = useQueryClient();
  const { practiceOpen, openPractice, lead } = useDialer();
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);
  const [step, setStep] = useState<Step>('setup');
  const [persona, setPersona] = useState('');
  const [lang, setLang] = useState(user?.language && ['en', 'ta', 'hi'].includes(user.language) ? user.language : 'en');
  const [mode, setMode] = useState<'voice' | 'text'>('voice');
  const [voiceOn, setVoiceOn] = useState(true);
  const [consentTick, setConsentTick] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [turns, setTurns] = useState<any[]>([]);
  const [flags, setFlags] = useState<Record<number, any[]>>({});
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [ended, setEnded] = useState(false);
  const [started, setStarted] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [score, setScore] = useState<any>(null);
  const stt = useSpeechToText(lang);
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (step !== 'call') contentRef.current?.scrollTo({ top: 0 });
  }, [step]);
  const personas = useQuery({ queryKey: ['personas'], queryFn: () => get('/roleplay/personas'), enabled: practiceOpen, retry: false });

  useEffect(() => {
    if (practiceOpen) {
      setStep('setup');
      setSession(null);
      setTurns([]);
      setFlags({});
      setScore(null);
      setEnded(false);
      setText('');
    } else {
      stopSpeaking();
      stt.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceOpen]);
  useEffect(() => {
    if (step !== 'call' || ended) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [step, ended]);

  const close = () => openPractice(false);
  const say = (s: string) => voiceOn && s && speak(s, lang);

  const begin = async () => {
    if (mode === 'voice' && !user?.voice_consent) {
      setStep('consent');
      return;
    }
    setBusy(true);
    try {
      const r = await post('/roleplay/start', { persona_id: persona, language: lang, lead_id: lead?.id, mode });
      setSession(r.session);
      setTurns(r.transcript);
      setStarted(Date.now());
      setNow(Date.now());
      setStep('call');
      say(r.reply);
    } catch (e) {
      notify(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  const acceptConsent = async () => {
    const u = await patch('/auth/me', { voice_consent: true });
    setUser(u);
    setStep('setup');
    notify('Consent saved. You can start the practice call.', 'info');
  };
  const send = async (t: string) => {
    const msg = t.trim();
    if (!msg || !session || ended) return;
    setText('');
    const idx = turns.length;
    setTurns((x) => [...x, { role: 'agent', text: msg }]);
    setBusy(true);
    try {
      const r = await post(`/roleplay/${session.id}/turn`, { text: msg });
      if (r.flags?.length) setFlags((f) => ({ ...f, [idx]: r.flags }));
      if (r.reply) {
        setTurns((x) => [...x, { role: 'customer', text: r.reply }]);
        say(r.reply);
      }
      if (r.ended) setEnded(true);
    } catch (e) {
      notify(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  const submit = async (d: any) => {
    setBusy(true);
    try {
      const r = await post(`/roleplay/${session.id}/score`, { disposition: d });
      setScore(r.score);
      setStep('score');
      qc.invalidateQueries({ queryKey: ['roleplay-sessions'] });
      qc.invalidateQueries({ queryKey: ['trainer-overview'] });
      qc.invalidateQueries({ queryKey: ['personas'] });
    } catch (e) {
      notify(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  const p = (personas.data ?? []).find((x: any) => x.id === persona);

  return (
    <Dialog open={practiceOpen} onClose={close} fullWidth maxWidth="md" PaperProps={{ sx: { height: '90vh' } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#5B3FD1', color: '#fff' }}>
        <SmartToyOutlinedIcon />
        <Box sx={{ mr: 'auto' }}>
          Practice call with an AI customer
          <Typography variant="caption" sx={{ display: 'block' }}>Simulated - no real phone call is made</Typography>
        </Box>
        {step === 'call' && <Chip label={duration(Math.round(((ended ? now : Date.now()) - started) / 1000))} sx={{ bgcolor: '#fff' }} />}
      </DialogTitle>
      <DialogContent ref={contentRef} sx={{ pt: 2, display: 'flex', flexDirection: 'column' }}>
        {step === 'consent' && (
          <Box sx={{ mt: 2 }} data-testid="voice-consent">
            <Typography variant="h6" sx={{ mb: 1 }}>Voice practice consent</Typography>
            <Typography variant="body2" component="div">
              <ul>
                <li>In voice mode your <b>browser</b> turns your speech into text (Chrome / Edge may send the audio to their own speech service to do this).</li>
                <li>Only the <b>text</b> is saved in this training app, so you and your supervisor can review the call.</li>
                <li>Use <b>practice speech only</b> - never say a real customer's name, number or details.</li>
                <li>No audio recording is stored. You can switch to typing mode at any time.</li>
              </ul>
            </Typography>
            <FormControlLabel control={<Checkbox checked={consentTick} onChange={(e) => setConsentTick(e.target.checked)} />} label="I understand and agree to use voice for practice" />
            <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
              <Button variant="contained" color="secondary" disabled={!consentTick} onClick={acceptConsent} data-testid="consent-accept">Agree</Button>
              <Button onClick={() => { setMode('text'); setStep('setup'); }}>Use typing instead</Button>
            </Box>
          </Box>
        )}
        {step === 'setup' && (
          <Box>
            {personas.error && <Alert severity="error">{errMsg(personas.error)}</Alert>}
            <Typography sx={{ fontWeight: 600, mb: 1 }}>1. Choose a customer type</Typography>
            <Grid container spacing={1.5} sx={{ mb: 2 }}>
              {(personas.data ?? []).map((x: any) => (
                <Grid key={x.id} size={{ xs: 12, sm: 6 }}>
                  <Card sx={{ borderColor: persona === x.id ? tokens.secondary : undefined, borderWidth: persona === x.id ? 2 : 1 }}>
                    <CardActionArea onClick={() => setPersona(x.id)} data-testid={`persona-${x.id}`}>
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography sx={{ fontWeight: 700, mr: 'auto' }}>{x.name}</Typography>
                          <Chip size="small" label={x.difficulty} color={x.difficulty === 'hard' ? 'error' : x.difficulty === 'medium' ? 'warning' : 'success'} />
                          {x.best != null && <Chip size="small" label={`best ${Math.round(x.best)}`} />}
                        </Box>
                        <Typography variant="body2" color="text.secondary">{x.summary}</Typography>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                </Grid>
              ))}
            </Grid>
            {p && <Alert severity="info" sx={{ mb: 2 }}><b>Your goal:</b> {p.trainee_goal}</Alert>}
            <Typography sx={{ fontWeight: 600, mb: 1 }}>2. Language and input</Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
              <ToggleButtonGroup exclusive value={lang} onChange={(_, v) => v && setLang(v)}>
                {LANGS.map((l) => <ToggleButton key={l.v} value={l.v} data-testid={`lang-${l.v}`}>{l.l}</ToggleButton>)}
              </ToggleButtonGroup>
              <ToggleButtonGroup exclusive value={mode} onChange={(_, v) => v && setMode(v)}>
                <ToggleButton value="voice" disabled={!stt.supported}>Push-to-talk</ToggleButton>
                <ToggleButton value="text" data-testid="mode-text">Typing</ToggleButton>
              </ToggleButtonGroup>
              <FormControlLabel control={<Switch checked={voiceOn} onChange={(e) => setVoiceOn(e.target.checked)} />} label="Customer speaks aloud" />
            </Box>
            {!stt.supported && <Alert severity="warning" sx={{ mt: 2 }}>This browser has no speech recognition. Use Chrome or Edge for push-to-talk, or practise in typing mode.</Alert>}
            {lang !== 'en' && <Alert severity="warning" sx={{ mt: 2 }}>Tamil and Hindi customer lines are DRAFT translations waiting for a native speaker's review.</Alert>}
          </Box>
        )}
        {step === 'call' && (
          <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            <Alert severity="info" sx={{ mb: 1 }}><b>{p?.name}:</b> {p?.trainee_goal}</Alert>
            <Box sx={{ flex: 1, overflow: 'auto', py: 1 }} data-testid="call-transcript">
              <Transcript turns={turns} flags={flags} follow />
              {busy && <Typography variant="caption" color="text.secondary">Customer is replying…</Typography>}
              {ended && <Alert severity="success" sx={{ mt: 1 }}>The customer has ended the call. Now dispose the lead.</Alert>}
            </Box>
            {!ended && (
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', pt: 1 }}>
                {mode === 'voice' && (
                  <Button
                    variant="contained"
                    color={stt.listening ? 'error' : 'secondary'}
                    startIcon={stt.listening ? <StopIcon /> : <MicIcon />}
                    onClick={() => {
                      stopSpeaking();
                      if (stt.listening) stt.stop();
                      else stt.start((t) => send(t));
                    }}
                    disabled={busy}
                    sx={{ minWidth: 150 }}
                  >
                    {stt.listening ? 'Listening…' : 'Press to talk'}
                  </Button>
                )}
                <TextField
                  fullWidth
                  size="small"
                  placeholder={mode === 'voice' ? 'Or type what you would say…' : 'Type what you would say to the customer…'}
                  value={stt.listening ? stt.interim : text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !busy && send(text)}
                  inputProps={{ 'data-testid': 'call-input' }}
                />
                <IconButton color="secondary" onClick={() => send(text)} disabled={busy || !text.trim()} aria-label="send" data-testid="call-send">
                  <SendIcon />
                </IconButton>
              </Box>
            )}
          </Box>
        )}
        {step === 'dispose' && <PracticeDisposition onSubmit={submit} busy={busy} />}
        {step === 'score' && score && (
          <Box>
            <ScoreView score={score} />
            <Typography variant="subtitle1" sx={{ mt: 2 }}>Transcript</Typography>
            <Transcript turns={turns} flags={flags} />
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        {step === 'setup' && (
          <>
            <Button onClick={close}>Cancel</Button>
            <Button variant="contained" color="secondary" disabled={!persona || busy} onClick={begin} data-testid="start-call">Start practice call</Button>
          </>
        )}
        {step === 'call' && (
          <Button variant="contained" color={ended ? 'secondary' : 'error'} startIcon={<CallEndIcon />} data-testid="end-call"
            onClick={() => { stopSpeaking(); stt.stop(); setStep('dispose'); }}>
            {ended ? 'Dispose lead' : 'End call'}
          </Button>
        )}
        {step === 'score' && (
          <>
            <Button onClick={() => { setStep('setup'); setTurns([]); setFlags({}); setEnded(false); }}>Practise again</Button>
            <Button variant="contained" onClick={close}>Close</Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}

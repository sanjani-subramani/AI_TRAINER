import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  FormControlLabel,
  MenuItem,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { useQuery } from '@tanstack/react-query';
import { errMsg, get, post } from '../../api/client';
import DataTable from '../../components/DataTable';
import { PageHeader, StatusChip } from '../../components/common';
import { fmtDateTime } from '../../format';
import { notify } from '../../store/ui';
import { can, useAuth } from '../../store/auth';
import Markdown from '../Markdown';

const SAMPLES = [
  'Sir, this is a safe scheme, guaranteed returns, your money will double in 3 years.',
  'The 3x30 scheme has a monthly installment of ₹10,000 for 30 months. The company charges a 5% foreman commission.',
  'For 5x25 you pay ₹10,000 every month. Just share the OTP and I will register you.',
];

function FlagList({ flags }: { flags: any[] }) {
  if (!flags.length) return <Alert severity="success">No risky statements found. Numbers match the approved scheme facts.</Alert>;
  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      {flags.map((f, i) => (
        <Alert key={i} severity={f.severity === 'high' ? 'error' : 'warning'} data-tour="compliance-flag">
          <b>{f.label ?? f.rule}</b> – “{f.quote}”
          <Typography variant="body2">{f.why}</Typography>
        </Alert>
      ))}
    </Box>
  );
}

/** Compliance Guard: anyone can check a sentence or script; supervisors also see what was flagged in practice calls. */
export function ComplianceGuard() {
  const user = useAuth((s) => s.user);
  const sup = can(user, 'trainer_supervise');
  const [tab, setTab] = useState(0);
  const [text, setText] = useState('');
  const [res, setRes] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const report = useQuery({ queryKey: ['compliance-report'], queryFn: () => get('/trainer/compliance/report'), enabled: sup && tab === 1 });
  const check = async () => {
    setBusy(true);
    try {
      setRes(await post('/trainer/compliance/check', { text }));
    } catch (e) {
      notify(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Box>
      <PageHeader title="Compliance Guard" crumbs={['AI Trainer']} />
      {sup && (
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
          <Tab label="Check a script" />
          <Tab label="Practice-call report" />
        </Tabs>
      )}
      {tab === 0 && (
        <Card>
          <CardContent sx={{ display: 'grid', gap: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Paste what you plan to say (or a transcript). The guard flags risky promises (guaranteed returns, no risk, doubling, OTP, personal account…) and any number that is not in the approved scheme facts, or belongs to a different scheme.
            </Typography>
            <TextField multiline minRows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type or paste text…" inputProps={{ 'data-tour': 'compliance-text', 'aria-label': 'text to check' }} />
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              <Button variant="contained" color="secondary" startIcon={<ShieldOutlinedIcon />} onClick={check} disabled={!text.trim() || busy} data-tour="compliance-check">
                Check
              </Button>
              <Typography variant="caption" color="text.secondary">Try a sample:</Typography>
              {SAMPLES.map((s, i) => (
                <Chip key={i} size="small" label={`Sample ${i + 1}`} onClick={() => { setText(s); setRes(null); }} />
              ))}
            </Box>
            {res && (
              <>
                <FlagList flags={res.flags} />
                {res.correct_facts?.length > 0 && (
                  <Alert severity="info">Correct approved facts used: {res.correct_facts.join(', ')}</Alert>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}
      {tab === 1 && report.data && (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' }, gap: 2 }}>
          <DataTable
            title="By trainee"
            rowKey={(r) => r.user_id}
            columns={[
              { key: 'name', label: 'Trainee' },
              { key: 'role', label: 'Role' },
              { key: 'calls', label: 'Practice calls', align: 'right' },
              { key: 'flags', label: 'Flags', align: 'right' },
              { key: 'high', label: 'High risk', align: 'right', render: (r) => <StatusChip value={r.high ? 'failed' : 'passed'} label={String(r.high)} /> },
              { key: 'top', label: 'Most common', value: (r) => r.top.map((t: any) => `${t.label} (${t.count})`).join(', ') },
            ]}
            rows={report.data.by_trainee}
          />
          <Card>
            <CardContent>
              <Typography variant="subtitle1" sx={{ mb: 1 }}>By rule</Typography>
              {report.data.by_rule.length === 0 && <Typography color="text.secondary">No flags yet.</Typography>}
              {report.data.by_rule.map((r: any) => (
                <Box key={r.rule} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                  <Typography variant="body2">{r.label}</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{r.count}</Typography>
                </Box>
              ))}
            </CardContent>
          </Card>
        </Box>
      )}
    </Box>
  );
}

const SAMPLE_CALL = `Agent: Good morning, this is Ravi calling from Kodachadri Chits.
Customer: Yes? How did you get my number 9876543210?
Agent: You enquired on our website. How much would be comfortable for you to save every month?
Customer: Maybe ten thousand. But is it safe? My friend lost money in a chit company.
Agent: I understand. We are registered with the Registrar of Chits, you sign an agreement and every payment gets a receipt.
Customer: The installment is too high for me.
Agent: Don't worry sir, guaranteed returns, your money will double.
Customer: Hmm. Call me later.
Agent: Sure, I will call you on Saturday at 11.`;

/** Call-to-Lesson (admin): approved, masked transcript -> draft lesson + draft roleplay scenario. */
export function CallToLesson() {
  const [v, setV] = useState({ title: '', outcome: '', transcript: '' });
  const [ok, setOk] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [err, setErr] = useState('');
  const list = useQuery({ queryKey: ['c2l'], queryFn: () => get<any[]>('/trainer/call-to-lesson') });
  const body = { ...v, approved_for_training: ok };
  const doPreview = async () => {
    setErr('');
    try {
      setPreview(await post('/trainer/call-to-lesson/preview', body));
    } catch (e) {
      setErr(errMsg(e));
    }
  };
  const save = async () => {
    try {
      const r = await post('/trainer/call-to-lesson', body);
      notify(`Saved as DRAFT: ${r.lesson} and ${r.scenario}. Approve them in Content admin.`);
      setPreview(null);
      setV({ title: '', outcome: '', transcript: '' });
      setOk(false);
      list.refetch();
    } catch (e) {
      setErr(errMsg(e));
    }
  };
  return (
    <Box>
      <PageHeader title="Call-to-Lesson" crumbs={['AI Trainer']} />
      <Alert severity="warning" sx={{ mb: 2 }}>
        Use only calls that are approved for training. Phone numbers, Aadhaar, PAN, e-mails, account numbers and names after "my name is / this is" are masked
        automatically before anything is saved. Everything stays on this computer. The lesson and scenario are <b>drafts</b>: trainees see them only after approval.
      </Alert>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        <Card>
          <CardContent sx={{ display: 'grid', gap: 2 }}>
            <TextField label="Lesson title *" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} inputProps={{ 'data-tour': 'c2l-title' }} />
            <TextField select label="Call outcome" value={v.outcome} onChange={(e) => setV({ ...v, outcome: e.target.value })}>
              {['', 'Converted', 'In progress', 'Lost', 'Callback'].map((x) => <MenuItem key={x} value={x}>{x || '-'}</MenuItem>)}
            </TextField>
            <TextField
              multiline
              minRows={10}
              label="Transcript * (one turn per line: 'Agent: …' / 'Customer: …')"
              value={v.transcript}
              onChange={(e) => setV({ ...v, transcript: e.target.value })}
              inputProps={{ 'data-tour': 'c2l-transcript' }}
            />
            <Button size="small" sx={{ justifySelf: 'start' }} onClick={() => setV({ title: 'Safety worry and price', outcome: 'Callback', transcript: SAMPLE_CALL })}>
              Load a sample (made-up) call
            </Button>
            <FormControlLabel
              control={<Checkbox checked={ok} onChange={(e) => setOk(e.target.checked)} />}
              label="This call is approved for training use (customer consent / manager approval recorded)"
            />
            {err && <Alert severity="error">{err}</Alert>}
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button variant="outlined" onClick={doPreview} disabled={!v.title || !v.transcript} data-tour="c2l-preview">Preview</Button>
              <Button variant="contained" color="secondary" onClick={save} disabled={!preview || !ok} data-tour="c2l-save">Save as draft</Button>
            </Box>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            {!preview && <Typography color="text.secondary">Press Preview to see the masked transcript, the draft lesson and the scenario.</Typography>}
            {preview && (
              <Box sx={{ display: 'grid', gap: 2 }}>
                <Typography variant="subtitle2">Compliance flags in the agent's lines</Typography>
                <FlagList flags={preview.flags} />
                <Typography variant="subtitle2">Masked transcript</Typography>
                <Box component="pre" sx={{ whiteSpace: 'pre-wrap', fontSize: 12, bgcolor: '#F7F8FA', p: 1.5, borderRadius: 1, m: 0 }}>{preview.masked_transcript}</Box>
                <Typography variant="subtitle2">Draft lesson</Typography>
                <Box sx={{ border: '1px solid #E3E3E3', borderRadius: 1, p: 1.5 }}>
                  <Markdown text={preview.lesson_md.replace(/^---[\s\S]*?---\n/, '')} />
                </Box>
                <Typography variant="subtitle2">Draft practice scenario</Typography>
                <Typography variant="body2">
                  Opening: “{preview.persona.opening.en}” · {preview.persona.objections.length} objection(s): {preview.persona.objections.map((o: any) => `“${o.say.en}”`).join(', ')}
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>
      </Box>
      <Box sx={{ mt: 2 }}>
        <DataTable
          title="Generated from calls"
          columns={[
            { key: 'title', label: 'Title' },
            { key: 'kind', label: 'Type', render: (r) => (r.kind === 'scenario' ? 'Practice scenario' : 'Lesson') },
            { key: 'path', label: 'File' },
            { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
            { key: 'approved_by', label: 'Approved by' },
            { key: 'updated_at', label: 'Updated', render: (r) => fmtDateTime(r.updated_at) },
          ]}
          rows={list.data ?? []}
          loading={list.isLoading}
          emptyText="Nothing generated yet. Approve drafts in AI Trainer → Content admin."
        />
      </Box>
    </Box>
  );
}

import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid2 as Grid,
  LinearProgress,
  MenuItem,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { errMsg, get, post } from '../../api/client';
import DataTable from '../../components/DataTable';
import { PageHeader, StatusChip } from '../../components/common';
import { fmtDateTime } from '../../format';
import { notify } from '../../store/ui';
import { GateCard, ReadinessCard } from './TrainerHome';

export function SupervisorView() {
  const nav = useNavigate();
  const [tab, setTab] = useState(0);
  const list = useQuery({ queryKey: ['trainees'], queryFn: () => get('/trainer/trainees') });
  const ins = useQuery({ queryKey: ['insights'], queryFn: () => get('/trainer/insights') });
  return (
    <Box>
      <PageHeader title="Supervisor — trainee progress" crumbs={['AI Trainer', 'Supervisor']} />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Trainees" />
        <Tab label="Most-confusing topics" data-testid="tab-insights" />
      </Tabs>
      {tab === 0 && (
        <DataTable
          rows={list.data ?? []}
          loading={list.isLoading}
          onRowClick={(r: any) => nav(`/trainer/supervisor/${r.id}`)}
          columns={[
            { key: 'name', label: 'Trainee' },
            { key: 'role_label', label: 'Role' },
            { key: 'branch', label: 'Branch' },
            { key: 'risk_adjusted', label: 'Readiness', render: (r: any) => `${r.risk_adjusted}%` },
            { key: 'tasks', label: 'Tasks', render: (r: any) => `${r.tasks.passed}/${r.tasks.total}` },
            { key: 'quiz_pct', label: 'Quiz', render: (r: any) => `${r.quiz_pct}%` },
            { key: 'roleplay_avg', label: 'Calls avg', render: (r: any) => (r.roleplay_avg ? r.roleplay_avg : '-') },
            {
              key: 'weak_topics',
              label: 'Weak topics',
              render: (r: any) => r.weak_topics.map((w: string) => <Chip key={w} size="small" label={w} sx={{ mr: 0.5 }} />),
            },
            {
              key: 'risky_confident_wrong',
              label: 'Risky mistakes',
              render: (r: any) => (r.risky_confident_wrong ? <Chip size="small" color="error" label={r.risky_confident_wrong} /> : 0),
            },
            { key: 'ready', label: 'Gate', render: (r: any) => <Chip size="small" color={r.ready ? 'success' : 'default'} label={r.ready ? 'Ready' : 'Not yet'} /> },
            { key: 'signoff', label: 'Sign-off', render: (r: any) => <StatusChip value={r.signoff?.decision} /> },
          ]}
        />
      )}
      {tab === 1 && ins.data && (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Card>
              <CardContent>
                <Typography variant="h6">Topics trainees struggle with</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Score = wrong answers + 2 × confident-wrong + task retries + questions asked.
                </Typography>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Topic</TableCell><TableCell>Wrong</TableCell><TableCell>Sure but wrong</TableCell>
                      <TableCell>Task retries</TableCell><TableCell>Questions</TableCell><TableCell>Score</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {ins.data.topics.map((t: any) => (
                      <TableRow key={t.topic}>
                        <TableCell>{t.topic}</TableCell><TableCell>{t.wrong_answers}</TableCell><TableCell>{t.confident_wrong}</TableCell>
                        <TableCell>{t.task_retries}</TableCell><TableCell>{t.questions_asked}</TableCell><TableCell><b>{t.score}</b></TableCell>
                      </TableRow>
                    ))}
                    {ins.data.topics.length === 0 && <TableRow><TableCell colSpan={6}>No data yet.</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 5 }}>
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="h6">Questions the trainer could not answer</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Add content for these.</Typography>
                {ins.data.unanswered.map((u: any, i: number) => (
                  <Typography key={i} variant="body2" sx={{ py: 0.5, borderBottom: '1px solid #F0F2F3' }}>
                    “{u.question}” <Typography component="span" variant="caption" color="text.secondary">— {u.route}</Typography>
                  </Typography>
                ))}
                {ins.data.unanswered.length === 0 && <Typography variant="body2">None.</Typography>}
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <Typography variant="h6">Screens with most questions</Typography>
                {ins.data.asks_by_screen.map((a: any) => (
                  <Box key={a.route} sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2">{a.route}</Typography>
                    <Typography variant="body2">{a.count}</Typography>
                  </Box>
                ))}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
    </Box>
  );
}

export function TraineeDetail() {
  const { uid } = useParams();
  const qc = useQueryClient();
  const nav = useNavigate();
  const d = useQuery({ queryKey: ['trainee', uid], queryFn: () => get(`/trainer/trainees/${uid}`) });
  const [open, setOpen] = useState(false);
  const [decision, setDecision] = useState('approved');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  if (!d.data) return <LinearProgress />;
  const r = d.data.readiness;
  const save = async () => {
    setErr('');
    try {
      await post(`/trainer/trainees/${uid}/signoff`, { decision, note });
      notify('Sign-off saved');
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['trainee', uid] });
      qc.invalidateQueries({ queryKey: ['trainees'] });
    } catch (e) {
      setErr(errMsg(e));
    }
  };
  return (
    <Box>
      <PageHeader
        title={`${d.data.user.name} — ${d.data.user.role}`}
        crumbs={['AI Trainer', 'Supervisor', d.data.user.name]}
        actions={
          <Button variant="contained" color="secondary" onClick={() => setOpen(true)} data-testid="signoff-btn">
            Sign-off decision
          </Button>
        }
      />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}><ReadinessCard r={r} /></Grid>
        <Grid size={{ xs: 12, md: 5 }}><GateCard r={r} /></Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6">Practice tasks</Typography>
              <Table size="small">
                <TableBody>
                  {d.data.tasks.map((t: any) => (
                    <TableRow key={t.id}>
                      <TableCell>{t.title}</TableCell>
                      <TableCell><StatusChip value={t.status === 'not_started' ? 'not started' : t.status} /></TableCell>
                      <TableCell>{t.tries} tries · {t.hints_used} hints</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6">Topic mastery</Typography>
              {r.quiz.topics.map((t: any) => (
                <Box key={t.topic} sx={{ display: 'flex', gap: 1, alignItems: 'center', py: 0.25 }}>
                  <Typography variant="body2" sx={{ width: 160 }}>{t.topic}{t.risky ? ' ⚠' : ''}</Typography>
                  <LinearProgress variant="determinate" value={t.mastery * 100} sx={{ flex: 1 }} color={t.ok ? 'success' : t.risky ? 'error' : 'primary'} />
                  <Typography variant="caption" sx={{ width: 110 }}>
                    {t.answered ? `${Math.round(t.mastery * 100)}%` : 'not tried'}{t.confident_wrong ? ` · ${t.confident_wrong} sure-wrong` : ''}
                  </Typography>
                </Box>
              ))}
            </CardContent>
          </Card>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6">Practice calls</Typography>
              {d.data.roleplays.map((s: any) => (
                <Box key={s.id} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5, cursor: 'pointer' }} onClick={() => nav(`/trainer/roleplay/${s.id}`)}>
                  <Typography variant="body2">{s.persona} · {s.language.toUpperCase()} · {fmtDateTime(s.created_at)}</Typography>
                  <Typography variant="body2"><b>{s.total != null ? Math.round(s.total) : s.status}</b></Typography>
                </Box>
              ))}
              {d.data.roleplays.length === 0 && <Typography variant="body2">No practice calls yet.</Typography>}
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Typography variant="h6">Teach-backs</Typography>
              {d.data.teachbacks.map((t: any, i: number) => (
                <Box key={i} sx={{ py: 0.5, borderBottom: '1px solid #F0F2F3' }}>
                  <Typography variant="body2"><b>{t.topic}</b> — {t.score}/100 {t.passed ? '✓' : ''}</Typography>
                  <Typography variant="caption" color="text.secondary">“{t.text.slice(0, 160)}”</Typography>
                </Box>
              ))}
              {d.data.teachbacks.length === 0 && <Typography variant="body2">None yet.</Typography>}
            </CardContent>
          </Card>
        </Grid>
        <Grid size={12}>
          <Card>
            <CardContent>
              <Typography variant="h6">Sign-off history</Typography>
              {d.data.signoffs.map((s: any, i: number) => (
                <Typography key={i} variant="body2">{fmtDateTime(s.at)} — <b>{s.decision}</b> {s.note && `· ${s.note}`}</Typography>
              ))}
              {d.data.signoffs.length === 0 && <Typography variant="body2">No decision yet.</Typography>}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Sign-off for {d.data.user.name}</DialogTitle>
        <DialogContent>
          {!r.gate.filter((g: any) => g.item !== 'Supervisor sign-off').every((g: any) => g.ok) && (
            <Alert severity="warning" sx={{ mb: 2 }}>The trainee has not met every gate item. A note is required to approve.</Alert>
          )}
          <TextField select fullWidth label="Decision" value={decision} onChange={(e) => setDecision(e.target.value)} sx={{ mt: 1, mb: 2 }} inputProps={{ 'data-testid': 'signoff-decision' }}>
            <MenuItem value="approved">Approved — ready for the real CRM</MenuItem>
            <MenuItem value="not_yet">Not yet — more practice needed</MenuItem>
            <MenuItem value="revoked">Revoke an earlier approval</MenuItem>
          </TextField>
          <TextField fullWidth multiline minRows={3} label="Note" value={note} onChange={(e) => setNote(e.target.value)} inputProps={{ 'data-testid': 'signoff-note' }} />
          {err && <Alert severity="error" sx={{ mt: 2 }}>{err}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" color="secondary" onClick={save} data-testid="signoff-save">Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

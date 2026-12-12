import { Alert, Box, Button, Card, CardContent, Chip, Grid2 as Grid, LinearProgress, List, ListItemButton, ListItemText, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { get } from '../../api/client';
import { PageHeader, StatusChip } from '../../components/common';
import { useUi } from '../../store/ui';
import { useTrainer } from '../trainerStore';
import { tokens } from '../../theme';

export function ReadinessCard({ r }: { r: any }) {
  return (
    <Card data-tour="readiness-card">
      <CardContent>
        <Typography variant="body2" color="text.secondary">Readiness (risk-weighted)</Typography>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
          <Typography variant="h3" data-testid="readiness-score">{r.risk_adjusted}%</Typography>
          {r.risk_adjusted !== r.overall && (
            <Typography variant="body2" color="error">({r.overall}% before −10 per confident mistake on a risky topic)</Typography>
          )}
        </Box>
        <LinearProgress variant="determinate" value={r.risk_adjusted} color="secondary" sx={{ height: 10, borderRadius: 5, my: 1.5 }} />
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Typography variant="body2">Tasks: <b>{r.tasks.passed}/{r.tasks.total}</b></Typography>
          <Typography variant="body2">Quiz mastery: <b>{r.quiz.pct}%</b></Typography>
          <Typography variant="body2">Risky topics: <b>{r.risky.pct}%</b></Typography>
          {r.roleplay.applies && <Typography variant="body2">Practice calls: <b>{r.roleplay.avg}/100</b> ({r.roleplay.personas} customer types)</Typography>}
        </Box>
      </CardContent>
    </Card>
  );
}

export function GateCard({ r }: { r: any }) {
  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <Typography variant="h6" sx={{ mr: 'auto' }}>Ready-for-live-calls gate</Typography>
          <Chip label={r.ready_for_live_calls ? 'READY' : 'NOT YET'} color={r.ready_for_live_calls ? 'success' : 'default'} data-testid="gate-status" />
        </Box>
        {r.gate.map((g: any) => (
          <Box key={g.item} sx={{ display: 'flex', gap: 1, alignItems: 'center', py: 0.5 }}>
            {g.ok ? <CheckCircleIcon color="success" fontSize="small" /> : <RadioButtonUncheckedIcon color="disabled" fontSize="small" />}
            <Typography variant="body2">{g.item}</Typography>
          </Box>
        ))}
        {r.signoff && (
          <Alert severity={r.signoff.decision === 'approved' ? 'success' : 'warning'} sx={{ mt: 1 }}>
            Supervisor: {r.signoff.decision.replace('_', ' ')} {r.signoff.note ? `— ${r.signoff.note}` : ''}
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}

export default function TrainerHome() {
  const nav = useNavigate();
  const { openTrainer } = useUi();
  const ov = useQuery({ queryKey: ['trainer-overview'], queryFn: () => get('/trainer/overview') });
  const tasks = useQuery({ queryKey: ['trainer-tasks'], queryFn: () => get('/trainer/tasks') });
  if (!ov.data) return <LinearProgress />;
  const r = ov.data.readiness;
  const reteach = r.weak_topics.filter((w: any) => w.answered > 0);
  return (
    <Box>
      <PageHeader title="My training" crumbs={['AI Trainer', 'My training']} />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}>
          <ReadinessCard r={r} />
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <GateCard r={r} />
        </Grid>
        {reteach.length > 0 && (
          <Grid size={12}>
            <Card>
              <CardContent>
                <Typography variant="h6">Topics to reteach</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Ordered by risk: confident-and-wrong on compliance or scheme numbers comes first.
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {reteach.map((w: any) => (
                    <Chip
                      key={w.topic}
                      label={`${w.topic}${w.risky ? ' (risky)' : ''} · ${Math.round(w.mastery * 100)}%${w.confident_wrong ? ` · ${w.confident_wrong} confident mistake` : ''}`}
                      color={w.risky && w.confident_wrong ? 'error' : 'default'}
                      onClick={() => nav(`/trainer/remedial/${w.topic}`)}
                      data-testid={`weak-${w.topic}`}
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        )}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6">1. Lessons</Typography>
              <List dense>
                {ov.data.lessons.map((l: any) => (
                  <ListItemButton key={l.id} onClick={() => nav(`/trainer/lesson/${l.id}`)}>
                    {l.done ? <CheckCircleIcon color="success" fontSize="small" sx={{ mr: 1 }} /> : <RadioButtonUncheckedIcon fontSize="small" sx={{ mr: 1 }} color="disabled" />}
                    <ListItemText primary={l.title} secondary={`${l.minutes} min${l.risky ? ' · risky topic' : ''}`} />
                    {l.status === 'draft' && <Chip size="small" variant="outlined" label="Draft" />}
                  </ListItemButton>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6">2. Quizzes</Typography>
              <List dense>
                {ov.data.quizzes.map((q: any) => (
                  <ListItemButton key={q.id} onClick={() => nav(`/trainer/quiz/${q.id}`)} data-testid={`quiz-${q.id}`}>
                    <ListItemText primary={q.title} secondary={`${q.questions} questions · mark Sure / Unsure for each`} />
                  </ListItemButton>
                ))}
              </List>
              <Typography variant="h6" sx={{ mt: 2 }}>Topic mastery</Typography>
              {r.quiz.topics.map((t: any) => (
                <Box key={t.topic} sx={{ mb: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2">{t.topic}{t.risky ? ' ⚠' : ''}</Typography>
                    <Typography variant="body2">{t.answered ? `${Math.round(t.mastery * 100)}%` : '-'}</Typography>
                  </Box>
                  <LinearProgress variant="determinate" value={t.mastery * 100} color={t.ok ? 'success' : t.risky ? 'error' : 'primary'} />
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Typography variant="h6" sx={{ mr: 'auto' }}>3. Practice tasks</Typography>
                <Button size="small" onClick={() => openTrainer('tasks')}>Open in trainer</Button>
              </Box>
              <List dense>
                {(tasks.data ?? []).map((x: any) => (
                  <ListItemButton
                    key={x.id}
                    onClick={() => {
                      useTrainer.getState().setActiveTask(x.id);
                      openTrainer('tasks');
                    }}
                  >
                    <ListItemText primary={x.title} secondary={x.goal} secondaryTypographyProps={{ noWrap: true }} />
                    <StatusChip value={x.status === 'not_started' ? undefined : x.status} />
                  </ListItemButton>
                ))}
              </List>
              {r.roleplay.applies && (
                <>
                  <Typography variant="h6" sx={{ mt: 1 }}>4. Practice calls</Typography>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    {r.roleplay.sessions} scored calls · languages: {r.roleplay.languages.join(', ') || 'none yet'}
                  </Typography>
                  <Button variant="contained" sx={{ bgcolor: '#5B3FD1' }} onClick={() => openTrainer('practice')}>Practice call</Button>
                </>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2, color: tokens.text }}>
        Readiness weights and pass marks are proposals (see docs/ASSUMPTIONS.md) — the supervisor gives the final sign-off.
      </Typography>
    </Box>
  );
}

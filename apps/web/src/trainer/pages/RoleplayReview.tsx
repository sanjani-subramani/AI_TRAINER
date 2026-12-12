import { Alert, Box, Card, CardContent, Grid2 as Grid, LinearProgress, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { errMsg, get } from '../../api/client';
import { KeyValue, PageHeader } from '../../components/common';
import { fmtDateTime } from '../../format';
import { ScoreView, Transcript } from '../PracticeCallDialog';

/** Review one practice call: transcript, disposition and the score (trainee or supervisor). */
export default function RoleplayReview() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['roleplay', id], queryFn: () => get(`/roleplay/${id}`) });
  if (q.error) return <Alert severity="error">{errMsg(q.error)}</Alert>;
  if (!q.data) return <LinearProgress />;
  const d = q.data;
  const dispo = d.disposition || {};
  return (
    <Box>
      <PageHeader title={`Practice call #${d.id} — ${d.persona_name}`} crumbs={['AI Trainer', 'Practice calls', `#${d.id}`]} />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <KeyValue
                cols={2}
                items={[
                  ['Trainee', d.trainee],
                  ['Language', d.language.toUpperCase()],
                  ['Date', fmtDateTime(d.created_at)],
                  ['Status', d.status],
                  ['Disposition', dispo.connected === 'yes' ? `Connected · ${dispo.stage ?? ''} ${dispo.tag ?? ''} ${dispo.scheme ?? ''}` : dispo.connected ? `Not connected · ${dispo.reason ?? ''}` : '-'],
                  ['Follow-up', dispo.next_followup_date || '-'],
                ]}
              />
              <Box sx={{ mt: 2 }}>{d.score?.criteria ? <ScoreView score={d.score} /> : <Alert severity="info">Not scored yet.</Alert>}</Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>Transcript</Typography>
              <Transcript turns={d.transcript ?? []} />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

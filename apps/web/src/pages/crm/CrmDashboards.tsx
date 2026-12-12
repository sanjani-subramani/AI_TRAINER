import { useState } from 'react';
import { Avatar, Box, Button, Card, CardContent, Grid, List, ListItem, ListItemAvatar, ListItemText, Typography } from '@mui/material';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { get } from '../../api/client';
import { PageHeader, StatCard } from '../../components/common';
import { duration, num } from '../../format';
import { tokens } from '../../theme';
import { AllocateDialog } from './AllocationDialogs';
import { can, useAuth } from '../../store/auth';

export const CHANNEL_COLORS: Record<string, string> = {
  Facebook: '#1877F2',
  DSR: '#FF4A00',
  WhatsApp: '#25D366',
  Instagram: '#C13584',
  Online: '#072E77',
  Snapchat: '#E6C300',
};

const CARDS = [
  ['all', 'All', tokens.primary, '/crm/list/active'],
  ['unallocated', 'Un-allocated', '#B45309', '/crm/list/unallocated'],
  ['active', 'Active', tokens.link, '/crm/list/active'],
  ['converted', 'Converted', tokens.success, '/crm/list/converted'],
  ['void', 'Void', tokens.error, '/crm/list/void'],
  ['inactive', 'Inactive', '#616161', '/crm/list/inactive'],
] as const;

function Change({ v }: { v: number }) {
  const up = v >= 0;
  return (
    <Box component="span" sx={{ color: up ? 'success.main' : 'error.main', display: 'inline-flex', alignItems: 'center', fontWeight: 600 }}>
      {up ? <ArrowUpwardIcon sx={{ fontSize: 14 }} /> : <ArrowDownwardIcon sx={{ fontSize: 14 }} />}
      {Math.abs(v)}% vs last 7 days
    </Box>
  );
}

export function CrmDashboard() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const { data } = useQuery({ queryKey: ['crm-dashboard'], queryFn: () => get('/crm/dashboard') });
  const [assign, setAssign] = useState<any>(null);
  return (
    <Box>
      <PageHeader title="Dashboard" crumbs={['CRM', 'Dashboard']} />
      <Grid container spacing={2} sx={{ mb: 2 }} data-tour="crm-counts">
        {CARDS.map(([k, label, color, path]) => (
          <Grid item xs={6} md={4} lg={2} key={k}>
            <StatCard label={label} value={num(data?.counts[k]?.count)} color={color} sub={data ? <Change v={data.counts[k].change_pct} /> : undefined} onClick={() => nav(path)} tour={`crm-count-${k}`} />
          </Grid>
        ))}
      </Grid>
      <Grid container spacing={2}>
        <Grid item xs={12} lg={8}>
          <Card data-tour="crm-line-chart">
            <CardContent>
              <Typography variant="subtitle1" sx={{ mb: 1 }}>All campaign · last 7 days</Typography>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={data?.series ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0F2F3" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Legend />
                  {(data?.channels ?? []).map((c: string) => (
                    <Line key={c} type="monotone" dataKey={c} stroke={CHANNEL_COLORS[c] ?? '#888'} strokeWidth={2} dot={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} lg={4}>
          <Card sx={{ height: '100%' }} data-tour="crm-donut">
            <CardContent>
              <Typography variant="subtitle1" sx={{ mb: 1 }}>Campaign by channel</Typography>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={data?.by_channel ?? []} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95} paddingAngle={2}>
                    {(data?.by_channel ?? []).map((d: any) => (
                      <Cell key={d.name} fill={CHANNEL_COLORS[d.name] ?? '#888'} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12}>
          <Card data-tour="crm-unallocated-campaigns">
            <CardContent>
              <Typography variant="subtitle1">Un-allocated campaign</Typography>
              <List>
                {(data?.unallocated_campaigns ?? []).map((c: any) => (
                  <ListItem
                    key={c.id}
                    divider
                    secondaryAction={
                      can(user, 'crm', 'create') && (
                        <Button variant="contained" color="secondary" size="small" onClick={() => setAssign(c)} data-testid={`assign-${c.id}`}>
                          Assign
                        </Button>
                      )
                    }
                  >
                    <ListItemAvatar>
                      <Avatar sx={{ bgcolor: c.logo_color }}>{c.channel[0]}</Avatar>
                    </ListItemAvatar>
                    <ListItemText primary={c.name} secondary={`${c.channel} · ${c.priority} priority · ${c.unallocated} un-allocated leads`} />
                  </ListItem>
                ))}
                {data && data.unallocated_campaigns.length === 0 && <Typography color="text.secondary">All leads are allocated.</Typography>}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      <AllocateDialog open={!!assign} campaign={assign} onClose={() => setAssign(null)} onDone={() => qc.invalidateQueries()} />
    </Box>
  );
}

export function MyDashboard() {
  const nav = useNavigate();
  const { data } = useQuery({ queryKey: ['my-dashboard'], queryFn: () => get('/crm/my-dashboard') });
  const s = data?.status ?? {};
  const tg = data?.tags ?? {};
  return (
    <Box>
      <PageHeader title="My dashboard" crumbs={['CRM', 'My dashboard']} />
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={6} md={3}><StatCard tour="my-fresh" label="New leads to call" value={num(data?.fresh)} color={tokens.secondary} onClick={() => nav('/crm/list/active?mine=1')} /></Grid>
        <Grid item xs={6} md={3}><StatCard tour="my-followups" label="Follow-ups due" value={num(data?.followups_due)} color={tokens.error} onClick={() => nav('/crm/list/active?mine=1&followup=1')} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Calls today" value={num(data?.calls_today)} sub={`${data?.connected_today ?? 0} connected`} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Talk time today" value={duration(data?.talk_time_today ?? 0)} /></Grid>
      </Grid>
      <Grid container spacing={2}>
        {[
          ['active', 'My active', tokens.link],
          ['converted', 'My converted', tokens.success],
          ['void', 'My void', tokens.error],
          ['inactive', 'My inactive', '#616161'],
        ].map(([k, l, c]) => (
          <Grid item xs={6} md={3} key={k}>
            <StatCard label={l} value={num(s[k] ?? 0)} color={c} onClick={() => nav(`/crm/list/${k}?mine=1`)} />
          </Grid>
        ))}
        {['Hot', 'Warm', 'Cold'].map((k) => (
          <Grid item xs={4} key={k}>
            <StatCard label={`${k} leads`} value={num(tg[k] ?? 0)} color={k === 'Hot' ? tokens.error : k === 'Warm' ? tokens.warning : tokens.link} onClick={() => nav(`/crm/list/active?mine=1&tag=${k}`)} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}

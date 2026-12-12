import { useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  InputAdornment,
  List,
  ListItem,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  TextField,
  Typography,
} from '@mui/material';
import PhoneIcon from '@mui/icons-material/Phone';
import CelebrationOutlinedIcon from '@mui/icons-material/CelebrationOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import HeadsetMicOutlinedIcon from '@mui/icons-material/HeadsetMicOutlined';
import WorkspacesOutlinedIcon from '@mui/icons-material/WorkspacesOutlined';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { get } from '../api/client';
import { PageHeader, StatCard, StatusChip } from '../components/common';
import { inr, num } from '../format';
import { useAuth } from '../store/auth';
import { tokens } from '../theme';

export default function HomeDashboard() {
  const nav = useNavigate();
  const user = useAuth((s) => s.user);
  const { data } = useQuery({ queryKey: ['home'], queryFn: () => get('/home') });
  const [phone, setPhone] = useState('');
  const [result, setResult] = useState<any>(null);

  const search = async () => {
    if (phone.trim().length < 3) return;
    setResult(await get('/crm/lookup', { phone }));
  };

  return (
    <Box>
      <PageHeader title={`Welcome, ${user?.full_name ?? ''}`} crumbs={['Operation', 'Dashboard']} />
      <Card sx={{ mb: 2 }} data-tour="home-phone-search">
        <CardContent sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="subtitle1" sx={{ mr: 1 }}>
            Search by phone number
          </Typography>
          <TextField
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            onKeyDown={(e) => e.key === 'Enter' && search()}
            placeholder="Enter mobile number"
            sx={{ width: 260 }}
            InputProps={{ startAdornment: <InputAdornment position="start"><PhoneIcon fontSize="small" /></InputAdornment> }}
            inputProps={{ 'aria-label': 'phone number search' }}
          />
          <Button variant="contained" color="secondary" onClick={search}>
            Search
          </Button>
          {result && (
            <Box sx={{ width: '100%' }}>
              {result.leads.length + result.members.length === 0 && <Typography color="text.secondary">No lead or member with this number.</Typography>}
              <List dense>
                {result.leads.map((l: any) => (
                  <ListItemButton key={'l' + l.id} onClick={() => nav(`/crm/lead/${l.id}`)}>
                    <ListItemText primary={`${l.code} · ${l.name}`} secondary={`Lead · ${l.phone}`} />
                    <StatusChip value={l.status} />
                  </ListItemButton>
                ))}
                {result.members.map((mm: any) => (
                  <ListItemButton key={'m' + mm.id} onClick={() => nav(`/member-view/${mm.id}`)}>
                    <ListItemText primary={`${mm.code} · ${mm.name}`} secondary={`Member · ${mm.phone}`} />
                  </ListItemButton>
                ))}
              </List>
            </Box>
          )}
        </CardContent>
      </Card>
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={6} md={3}>
          <StatCard label="Members" value={num(data?.stats.members)} icon={<GroupsOutlinedIcon />} onClick={() => nav('/member-list')} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard label="Chit groups" value={num(data?.stats.groups)} icon={<WorkspacesOutlinedIcon />} onClick={() => nav('/create/group')} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard label="Collection today" value={inr(data?.stats.collection_today)} color={tokens.success} icon={<CurrencyRupeeIcon />} onClick={() => nav('/collection/dailyunsettle')} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard label="Active leads" value={num(data?.stats.active_leads)} color={tokens.secondary} icon={<HeadsetMicOutlinedIcon />} onClick={() => nav('/crm/dashboard')} />
        </Grid>
      </Grid>
      <Grid container spacing={2}>
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }} data-tour="home-celebration">
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <CelebrationOutlinedIcon color="secondary" />
                <Typography variant="subtitle1">Celebration Wall</Typography>
              </Box>
              <List dense>
                {(data?.celebrations ?? []).map((c: any, i: number) => (
                  <ListItem key={i} disableGutters>
                    <ListItemAvatar>
                      <Avatar sx={{ bgcolor: tokens.secondary }}>{c.name[0]}</Avatar>
                    </ListItemAvatar>
                    <ListItemText primary={c.name} secondary={`${c.kind} · ${c.detail}`} />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }} data-tour="home-trending">
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <TrendingUpIcon color="primary" />
                <Typography variant="subtitle1">Trending Now</Typography>
              </Box>
              <List dense>
                {(data?.trending ?? []).map((tr: any, i: number) => (
                  <ListItem key={i} disableGutters>
                    <ListItemText primary={tr.title} secondary={tr.detail} />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }} data-tour="home-achievers">
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <EmojiEventsOutlinedIcon sx={{ color: '#F2C94C' }} />
                <Typography variant="subtitle1">Monthly Achievers</Typography>
              </Box>
              <List dense>
                {(data?.achievers ?? []).map((a: any, i: number) => (
                  <ListItem key={i} disableGutters>
                    <ListItemAvatar>
                      <Avatar sx={{ bgcolor: tokens.primary }}>{i + 1}</Avatar>
                    </ListItemAvatar>
                    <ListItemText primary={a.name} secondary={`${a.designation} · ${a.metric}`} />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

import { useEffect, useState } from 'react';
import { Box, Button, Chip, IconButton, ListItemIcon, Menu, MenuItem, Paper, Tooltip, Typography } from '@mui/material';
import CallIcon from '@mui/icons-material/Call';
import CallEndIcon from '@mui/icons-material/CallEnd';
import FreeBreakfastOutlinedIcon from '@mui/icons-material/FreeBreakfastOutlined';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import CloseFullscreenIcon from '@mui/icons-material/CloseFullscreen';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import SkipPreviousIcon from '@mui/icons-material/SkipPrevious';
import SkipNextIcon from '@mui/icons-material/SkipNext';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { errMsg, get, post } from '../../api/client';
import { notify } from '../../store/ui';
import { duration } from '../../format';
import { tokens } from '../../theme';
import { useDialer } from './dialerStore';
import DisposeDialog from './DisposeDialog';
import PracticeCallDialog from '../../trainer/PracticeCallDialog';

/** Floating dialer bar (CRM pages). Calls are SIMULATED - a timer only, no telephony. */
export default function DialerBar() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const { lead, calling, startedAt, startCall, endCall, openDispose, openPractice } = useDialer();
  const [expanded, setExpanded] = useState(true);
  const [tick, setTick] = useState(0);
  const [moreEl, setMoreEl] = useState<HTMLElement | null>(null);
  const state = useQuery({ queryKey: ['dialer-state'], queryFn: () => get('/crm/dialer/state'), refetchInterval: 30000 });
  const onBreak = !!state.data?.on_break;

  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);
  void tick;
  const elapsed = calling && startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0;
  const talkToday = (state.data?.talk_time_today ?? 0) + elapsed;

  const toggleBreak = async () => {
    if (calling) return notify('End the call before taking a break', 'warning');
    await post('/crm/dialer/break', { on_break: !onBreak });
    qc.invalidateQueries({ queryKey: ['dialer-state'] });
    notify(onBreak ? 'Break ended - you are available' : 'You are on break', 'info');
  };

  const call = async () => {
    if (!lead) return notify('Open a lead first (Lists → Active → click a lead)', 'warning');
    if (onBreak) return notify('You are on break. End the break to call.', 'warning');
    if (lead.status !== 'active') return notify(`This lead is ${lead.status}. Only Active leads can be called.`, 'warning');
    if (!calling) {
      startCall();
      return;
    }
    const d = endCall();
    try {
      await post(`/crm/leads/${lead.id}/call`, { duration_sec: d });
      qc.invalidateQueries({ queryKey: ['dialer-state'] });
      qc.invalidateQueries({ queryKey: ['lead', lead.id] });
    } catch (e) {
      notify(errMsg(e), 'error');
    }
    openDispose(true);
  };

  const step = async (direction: 'next' | 'prev') => {
    if (calling) return notify('End the current call first', 'warning');
    const r = await get('/crm/dialer/next', { current: lead?.id, direction });
    if (r.lead_id) nav(`/crm/lead/${r.lead_id}`);
    else notify('No active leads allocated to you', 'info');
  };

  return (
    <>
      <Paper
        elevation={8}
        data-tour="dialer-bar"
        sx={{
          position: 'fixed',
          bottom: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1200,
          borderRadius: 10,
          px: 2,
          py: 1,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          bgcolor: tokens.primaryDark,
          color: '#fff',
          maxWidth: 'calc(100vw - 32px)',
        }}
      >
        <Tooltip title={onBreak ? 'End break' : 'Break'}>
          <IconButton color="inherit" onClick={toggleBreak} data-tour="dialer-break" aria-label="break" sx={{ bgcolor: onBreak ? tokens.warning : 'transparent' }}>
            <FreeBreakfastOutlinedIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title={expanded ? 'Collapse' : 'Expand'}>
          <IconButton color="inherit" onClick={() => setExpanded(!expanded)} aria-label="expand dialer">
            {expanded ? <CloseFullscreenIcon fontSize="small" /> : <OpenInFullIcon fontSize="small" />}
          </IconButton>
        </Tooltip>
        {expanded && (
          <>
            <Tooltip title="Total talk time today">
              <Chip icon={<TimerOutlinedIcon sx={{ color: '#fff !important' }} />} label={duration(talkToday)} size="small" sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,.12)' }} data-tour="dialer-total" />
            </Tooltip>
            <Box sx={{ px: 1, minWidth: 150, display: { xs: 'none', md: 'block' } }}>
              <Typography sx={{ fontSize: 13, fontWeight: 700, lineHeight: 1.2 }} noWrap>
                {lead ? `${lead.name}` : 'No lead selected'}
              </Typography>
              <Typography sx={{ fontSize: 12, opacity: 0.8 }}>{lead ? `${lead.phone} · ${lead.code}` : 'Open a lead to call'}</Typography>
            </Box>
            <Tooltip title="Previous number">
              <IconButton color="inherit" onClick={() => step('prev')} aria-label="previous number" data-tour="dialer-prev">
                <SkipPreviousIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Next number">
              <IconButton color="inherit" onClick={() => step('next')} aria-label="next number" data-tour="dialer-next">
                <SkipNextIcon />
              </IconButton>
            </Tooltip>
            <Button
              variant="contained"
              size="small"
              startIcon={<AssignmentTurnedInOutlinedIcon />}
              onClick={() => (lead ? openDispose(true) : notify('Open a lead first', 'warning'))}
              disabled={calling || !lead || lead.status !== 'active'}
              data-tour="dialer-dispose"
              sx={{ bgcolor: tokens.primary }}
            >
              Dispose lead
            </Button>
            <Tooltip title="Start practice call with an AI customer">
              <span>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<SmartToyOutlinedIcon />}
                  onClick={() => openPractice(true)}
                  disabled={calling}
                  data-tour="dialer-practice"
                  sx={{ bgcolor: '#5B3FD1', '&:hover': { bgcolor: '#4A2FBF' } }}
                >
                  Start practice call
                </Button>
              </span>
            </Tooltip>
          </>
        )}
        <Button
          variant="contained"
          onClick={call}
          data-testid="dialer-call"
          data-tour="dialer-call"
          startIcon={calling ? <CallEndIcon /> : <CallIcon />}
          sx={{ bgcolor: calling ? tokens.error : tokens.success, borderRadius: 6, minWidth: 110, '&:hover': { bgcolor: calling ? '#d32f2f' : '#2BAE4E' } }}
        >
          {calling ? duration(elapsed) : 'Call'}
        </Button>
        <IconButton color="inherit" onClick={(e) => setMoreEl(e.currentTarget)} aria-label="more">
          <MoreVertIcon />
        </IconButton>
      </Paper>
      <Menu anchorEl={moreEl} open={!!moreEl} onClose={() => setMoreEl(null)}>
        <MenuItem onClick={() => { nav('/crm/my-dashboard'); setMoreEl(null); }}>
          <ListItemIcon><TimerOutlinedIcon fontSize="small" /></ListItemIcon>My dashboard
        </MenuItem>
        <MenuItem onClick={() => { nav('/crm/list/active?mine=1'); setMoreEl(null); }}>My active leads</MenuItem>
        <MenuItem onClick={() => { nav('/crm/list/active?mine=1&followup=1'); setMoreEl(null); }}>Follow-ups due</MenuItem>
        <MenuItem disabled>Calls are simulated - no real phone call is made</MenuItem>
      </Menu>
      <DisposeDialog />
      <PracticeCallDialog />
    </>
  );
}

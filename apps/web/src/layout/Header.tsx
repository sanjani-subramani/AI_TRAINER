import { useEffect, useState } from 'react';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Select,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import StarIcon from '@mui/icons-material/Star';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import LogoutIcon from '@mui/icons-material/Logout';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import TranslateIcon from '@mui/icons-material/Translate';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useAuth } from '../store/auth';
import { FY_OPTIONS, notify, useUi } from '../store/ui';
import { SETTINGS_MENU } from '../menu';
import { ConfirmDialog } from '../components/common';
import { errMsg, get, patch, post } from '../api/client';
import { LANGUAGES, setLanguage } from '../i18n';
import { tokens } from '../theme';

function Clock() {
  const [now, setNow] = useState(dayjs());
  useEffect(() => {
    const id = setInterval(() => setNow(dayjs()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 0.75 }} data-tour="header-clock">
      <AccessTimeIcon fontSize="small" />
      <Box sx={{ lineHeight: 1.1 }}>
        <Typography sx={{ fontSize: 13, fontWeight: 700 }}>{now.format('hh:mm:ss A')}</Typography>
        <Typography sx={{ fontSize: 11 }}>{now.format('ddd, DD MMM YYYY')}</Typography>
      </Box>
    </Box>
  );
}

export default function Header() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { user, logout, setUser } = useAuth();
  const { fy, setFy, favourites, openTrainer, sideOpen, setSideOpen } = useUi();
  const [favEl, setFavEl] = useState<HTMLElement | null>(null);
  const [bellEl, setBellEl] = useState<HTMLElement | null>(null);
  const [gearEl, setGearEl] = useState<HTMLElement | null>(null);
  const [userEl, setUserEl] = useState<HTMLElement | null>(null);
  const [langEl, setLangEl] = useState<HTMLElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const notes = useQuery({ queryKey: ['notifications'], queryFn: () => get('/notifications'), refetchInterval: 60000 });
  const items: { text: string; path: string; kind: string }[] = notes.data?.items ?? [];

  const doReset = async () => {
    try {
      await post('/sandbox/reset');
      qc.invalidateQueries();
      notify(t('reset.done'));
      nav('/dashboard');
    } catch (e) {
      notify(errMsg(e), 'error');
    }
  };

  const changeLang = async (code: string) => {
    setLanguage(code);
    setLangEl(null);
    try {
      setUser(await patch('/auth/me', { language: code }));
    } catch {
      /* language still changes locally */
    }
  };

  return (
    <AppBar position="static" elevation={0} sx={{ bgcolor: tokens.secondary, color: '#fff' }}>
      <Toolbar variant="dense" sx={{ minHeight: 56, gap: 1.5 }}>
        <IconButton color="inherit" edge="start" onClick={() => setSideOpen(!sideOpen)} aria-label="toggle side menu">
          <MenuIcon />
        </IconButton>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }} onClick={() => nav('/dashboard')} data-tour="header-logo">
          <Box sx={{ bgcolor: '#fff', color: tokens.secondary, fontWeight: 800, borderRadius: 1, px: 0.75, py: 0.25, fontSize: 14 }}>KFT</Box>
          <Typography sx={{ fontWeight: 700, fontSize: 15, display: { xs: 'none', sm: 'block' } }}>Kodachadri chits pvt ltd</Typography>
        </Box>
        <Box sx={{ flex: 1 }} />
        <Clock />
        <Tooltip title={t('header.fy')}>
          <Select
            value={fy}
            onChange={(e) => setFy(e.target.value)}
            size="small"
            variant="outlined"
            data-tour="header-fy"
            inputProps={{ 'aria-label': t('header.fy') }}
            sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,.15)', '.MuiOutlinedInput-notchedOutline': { border: 0 }, '.MuiSvgIcon-root': { color: '#fff' }, fontSize: 13, height: 32 }}
          >
            {FY_OPTIONS.map((f) => (
              <MenuItem key={f} value={f}>
                {f}
              </MenuItem>
            ))}
          </Select>
        </Tooltip>
        <Tooltip title={t('header.favourites')}>
          <IconButton color="inherit" onClick={(e) => setFavEl(e.currentTarget)} data-tour="header-fav" aria-label={t('header.favourites')}>
            <StarIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title={t('header.notifications')}>
          <IconButton color="inherit" onClick={(e) => setBellEl(e.currentTarget)} data-tour="header-bell" aria-label={t('header.notifications')}>
            <Badge badgeContent={items.length} color="primary">
              <NotificationsNoneIcon />
            </Badge>
          </IconButton>
        </Tooltip>
        <Tooltip title={t('header.settings')}>
          <IconButton color="inherit" onClick={(e) => setGearEl(e.currentTarget)} data-tour="header-settings" aria-label={t('header.settings')}>
            <SettingsOutlinedIcon />
          </IconButton>
        </Tooltip>
        <Button
          variant="contained"
          onClick={() => openTrainer()}
          startIcon={<SmartToyOutlinedIcon />}
          data-tour="header-trainer"
          sx={{ bgcolor: tokens.primary, '&:hover': { bgcolor: tokens.primaryDark }, display: { xs: 'none', sm: 'inline-flex' } }}
        >
          {t('header.trainer')}
        </Button>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }} onClick={(e) => setUserEl(e.currentTarget)} data-tour="header-user">
          <Avatar sx={{ width: 32, height: 32, bgcolor: '#fff', color: tokens.secondary, fontSize: 14, fontWeight: 700 }}>
            {user?.full_name?.[0] ?? '?'}
          </Avatar>
          <Box sx={{ display: { xs: 'none', lg: 'block' }, lineHeight: 1.1 }}>
            <Typography sx={{ fontSize: 13, fontWeight: 700 }}>{user?.full_name}</Typography>
            <Typography sx={{ fontSize: 11 }}>{user?.role_label}</Typography>
          </Box>
        </Box>
      </Toolbar>

      <Menu anchorEl={favEl} open={!!favEl} onClose={() => setFavEl(null)}>
        {favourites.length === 0 && <MenuItem disabled>{t('header.noFav')}</MenuItem>}
        {favourites.map((f) => (
          <MenuItem key={f.path} onClick={() => { nav(f.path); setFavEl(null); }}>
            {f.label}
          </MenuItem>
        ))}
      </Menu>
      <Menu anchorEl={bellEl} open={!!bellEl} onClose={() => setBellEl(null)} PaperProps={{ sx: { maxWidth: 360 } }}>
        {items.length === 0 && <MenuItem disabled>No new notifications</MenuItem>}
        {items.map((n, i) => (
          <MenuItem key={i} onClick={() => { nav(n.path); setBellEl(null); }} sx={{ whiteSpace: 'normal' }}>
            <ListItemText primary={n.text} secondary={n.kind} />
          </MenuItem>
        ))}
      </Menu>
      <Menu anchorEl={gearEl} open={!!gearEl} onClose={() => setGearEl(null)}>
        {SETTINGS_MENU.map((s) => (
          <MenuItem key={s.path} onClick={() => { nav(s.path!); setGearEl(null); }}>
            {s.label}
          </MenuItem>
        ))}
      </Menu>
      <Menu anchorEl={userEl} open={!!userEl} onClose={() => setUserEl(null)}>
        <MenuItem disabled>
          <ListItemIcon><PersonOutlineIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary={user?.full_name} secondary={`${user?.role_label} · ${user?.branch_code}`} />
        </MenuItem>
        <Divider />
        <MenuItem onClick={(e) => setLangEl(e.currentTarget)}>
          <ListItemIcon><TranslateIcon fontSize="small" /></ListItemIcon>
          {t('header.language')}
        </MenuItem>
        <MenuItem onClick={() => { setUserEl(null); setConfirmReset(true); }} data-tour="reset-sandbox">
          <ListItemIcon><RestartAltIcon fontSize="small" /></ListItemIcon>
          {t('header.reset')}
        </MenuItem>
        <MenuItem onClick={() => { logout(); qc.clear(); nav('/login'); }}>
          <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
          {t('header.logout')}
        </MenuItem>
      </Menu>
      <Menu anchorEl={langEl} open={!!langEl} onClose={() => setLangEl(null)}>
        {LANGUAGES.map((l) => (
          <MenuItem key={l.code} onClick={() => changeLang(l.code)}>
            {l.label}
          </MenuItem>
        ))}
      </Menu>
      <ConfirmDialog open={confirmReset} onClose={() => setConfirmReset(false)} onConfirm={doReset} title={t('reset.title')} body={t('reset.body')} danger />
    </AppBar>
  );
}

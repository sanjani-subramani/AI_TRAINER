import { useEffect, useState } from 'react';
import { Box, Collapse, List, ListItemButton, ListItemText, Tooltip, Typography } from '@mui/material';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import SettingsSuggestOutlinedIcon from '@mui/icons-material/SettingsSuggestOutlined';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import HeadsetMicOutlinedIcon from '@mui/icons-material/HeadsetMicOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import { useLocation, useNavigate } from 'react-router-dom';
import { MenuItem as MI, MODULES, TRAINER_MENU, moduleForPath } from '../menu';
import { can, useAuth } from '../store/auth';
import { useUi } from '../store/ui';
import { tokens } from '../theme';

const ICONS: Record<string, JSX.Element> = {
  operation: <SettingsSuggestOutlinedIcon />,
  accounts: <AccountBalanceOutlinedIcon />,
  hr: <BadgeOutlinedIcon />,
  audit: <FactCheckOutlinedIcon />,
  legal: <GavelOutlinedIcon />,
  crm: <HeadsetMicOutlinedIcon />,
  trainer: <SchoolOutlinedIcon />,
};

function isActive(path: string | undefined, pathname: string, search: string) {
  if (!path) return false;
  const [p, q] = path.split('?');
  if (p !== pathname) return false;
  const audit = /PageFrom=audit/i.test(search);
  return audit === /PageFrom=audit/i.test(q ?? '');
}

export function ModuleRail() {
  const loc = useLocation();
  const nav = useNavigate();
  const user = useAuth((s) => s.user);
  const current = moduleForPath(loc.pathname, loc.search);
  const { setSideOpen } = useUi();
  const mods = [...MODULES.map((m) => ({ key: m.key, label: m.label, first: firstPath(m.items) })), { key: 'trainer', label: 'Trainer', first: '/trainer' }];
  return (
    <Box
      component="nav"
      aria-label="modules"
      data-tour="module-rail"
      sx={{ width: 76, bgcolor: tokens.primary, color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'stretch', py: 1, flexShrink: 0 }}
    >
      {mods.map((m) => {
        const allowed = m.key === 'trainer' || can(user, m.key);
        const active = current === m.key;
        return (
          <Tooltip key={m.key} title={allowed ? m.label : `${m.label} - not allowed for your role`} placement="right">
            <Box
              role="button"
              tabIndex={0}
              aria-label={m.label}
              data-tour={`rail-${m.key}`}
              onClick={() => {
                if (!allowed) return;
                setSideOpen(true);
                nav(m.first);
              }}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 0.25,
                py: 1.25,
                mx: 0.75,
                mb: 0.5,
                borderRadius: 1.5,
                cursor: allowed ? 'pointer' : 'not-allowed',
                opacity: allowed ? 1 : 0.4,
                bgcolor: active ? tokens.secondary : 'transparent',
                mt: m.key === 'trainer' ? 'auto' : 0,
                '&:hover': { bgcolor: active ? tokens.secondary : 'rgba(255,255,255,.12)' },
              }}
            >
              {ICONS[m.key]}
              <Typography sx={{ fontSize: 11, fontWeight: 600 }}>{m.label}</Typography>
            </Box>
          </Tooltip>
        );
      })}
    </Box>
  );
}

function firstPath(items: MI[]): string {
  for (const it of items) {
    if (it.path) return it.path;
    if (it.children) return firstPath(it.children);
  }
  return '/dashboard';
}

function Item({ item, depth }: { item: MI; depth: number }) {
  const loc = useLocation();
  const nav = useNavigate();
  const containsActive = (it: MI): boolean => isActive(it.path, loc.pathname, loc.search) || !!it.children?.some(containsActive);
  const [open, setOpen] = useState(containsActive(item));
  useEffect(() => {
    if (containsActive(item)) setOpen(true);
  }, [loc.pathname, loc.search]);
  if (item.children) {
    return (
      <>
        <ListItemButton onClick={() => setOpen(!open)} sx={{ pl: 2 + depth * 1.5, py: 0.75 }}>
          <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 14, fontWeight: 600 }} />
          {open ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
        </ListItemButton>
        <Collapse in={open} timeout="auto" unmountOnExit>
          <List disablePadding dense>
            {item.children.map((c) => (
              <Item key={c.label + c.path} item={c} depth={depth + 1} />
            ))}
          </List>
        </Collapse>
      </>
    );
  }
  const active = isActive(item.path, loc.pathname, loc.search);
  return (
    <ListItemButton
      onClick={() => nav(item.path!)}
      selected={active}
      data-tour={`menu-${item.path}`}
      sx={{
        pl: 2 + depth * 1.5,
        py: 0.6,
        borderLeft: '3px solid transparent',
        '&.Mui-selected': { bgcolor: '#FFF0E9', color: tokens.secondary, borderLeftColor: tokens.secondary, fontWeight: 700 },
      }}
    >
      <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 13.5, fontWeight: active ? 700 : 400 }} />
    </ListItemButton>
  );
}

export function SideMenu() {
  const loc = useLocation();
  const { sideOpen } = useUi();
  const user = useAuth((s) => s.user);
  const current = moduleForPath(loc.pathname, loc.search);
  const mod = current === 'trainer' ? { label: 'AI Trainer', items: TRAINER_MENU } : MODULES.find((m) => m.key === current);
  if (!sideOpen || !mod) return null;
  return (
    <Box
      component="aside"
      data-tour="side-menu"
      sx={{ width: 240, bgcolor: '#fff', borderRight: `1px solid ${tokens.border}`, overflowY: 'auto', flexShrink: 0 }}
    >
      <Typography sx={{ px: 2, pt: 2, pb: 1, fontWeight: 700, color: tokens.primary, fontSize: 15 }}>{mod.label}</Typography>
      <List disablePadding dense>
        {mod.items.filter((it) => !it.perm || can(user, it.perm)).map((it) => (
          <Item key={it.label + it.path} item={it} depth={0} />
        ))}
      </List>
    </Box>
  );
}

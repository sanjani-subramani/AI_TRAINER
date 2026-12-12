import { ReactNode } from 'react';
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  IconButton,
  Snackbar,
  Typography,
} from '@mui/material';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useUi } from '../store/ui';
import { labelForPath } from '../menu';
import { tokens } from '../theme';

export function PageHeader({ title, actions, crumbs, tour }: { title: string; actions?: ReactNode; crumbs?: string[]; tour?: string }) {
  const loc = useLocation();
  const { t } = useTranslation();
  const { favourites, toggleFavourite } = useUi();
  const path = loc.pathname + loc.search;
  const fav = favourites.some((f) => f.path === path);
  const trail = crumbs ?? labelForPath(loc.pathname, loc.search).split(' / ').filter(Boolean);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, flexWrap: 'wrap' }} data-tour={tour ?? 'page-header'}>
      <Box sx={{ mr: 'auto' }}>
        {trail.length > 1 && (
          <Breadcrumbs sx={{ fontSize: 12 }} separator="›">
            {trail.slice(0, -1).map((c) => (
              <Typography key={c} variant="caption" color="text.secondary">
                {c}
              </Typography>
            ))}
          </Breadcrumbs>
        )}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Typography variant="h5" component="h1">
            {title}
          </Typography>
          <IconButton
            size="small"
            onClick={() => toggleFavourite(path, title)}
            title={fav ? t('header.removeFav') : t('header.addFav')}
            aria-label={fav ? t('header.removeFav') : t('header.addFav')}
          >
            {fav ? <StarIcon sx={{ color: '#F2C94C' }} /> : <StarBorderIcon />}
          </IconButton>
        </Box>
      </Box>
      {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{actions}</Box>}
    </Box>
  );
}

const STATUS_COLORS: Record<string, [string, string]> = {
  active: ['#E7F0FF', tokens.primary],
  unallocated: ['#FFF3E0', '#B45309'],
  converted: ['#E6F8EC', '#1E8E3E'],
  void: ['#FDECEC', '#C62828'],
  inactive: ['#EEEEEE', '#616161'],
  hot: ['#FDECEC', '#C62828'],
  warm: ['#FFF3E0', '#B45309'],
  cold: ['#E3F2FD', '#1565C0'],
  other: ['#EEEEEE', '#616161'],
  paid: ['#E6F8EC', '#1E8E3E'],
  pending: ['#FFF3E0', '#B45309'],
  partial: ['#FFF8E1', '#8D6E00'],
  approved: ['#E6F8EC', '#1E8E3E'],
  secondary_approved: ['#E6F8EC', '#1E8E3E'],
  rejected: ['#FDECEC', '#C62828'],
  verified: ['#E6F8EC', '#1E8E3E'],
  completed: ['#E6F8EC', '#1E8E3E'],
  live: ['#FDECEC', '#C62828'],
  scheduled: ['#E7F0FF', tokens.primary],
  cancelled: ['#EEEEEE', '#616161'],
  draft: ['#FFF3E0', '#B45309'],
  running: ['#E7F0FF', tokens.primary],
  forming: ['#FFF3E0', '#B45309'],
  nps: ['#E7F0FF', tokens.primary],
  sb: ['#FFF3E0', '#B45309'],
  asb: ['#FFF8E1', '#8D6E00'],
  'prized subscriber': ['#E6F8EC', '#1E8E3E'],
  aps: ['#FDECEC', '#C62828'],
  sf: ['#FDECEC', '#C62828'],
  vacant: ['#F3F4F6', '#6B7280'],
  terminated: ['#EEEEEE', '#616161'],
  transferred: ['#EDE7F6', '#5E35B1'],
  passed: ['#E6F8EC', '#1E8E3E'],
  failed: ['#FDECEC', '#C62828'],
  started: ['#E7F0FF', tokens.primary],
};

export function StatusChip({ value, label }: { value?: string | null; label?: string }) {
  if (!value) return <span>-</span>;
  const [bg, fg] = STATUS_COLORS[value.toLowerCase()] ?? ['#F3F4F6', '#374151'];
  const text = label ?? (value === 'unallocated' ? 'Un-allocated' : value.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()));
  return <Chip size="small" label={text} sx={{ bgcolor: bg, color: fg, height: 22, fontSize: 12 }} />;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmText,
  danger,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  body?: ReactNode;
  confirmText?: string;
  danger?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogContent sx={{ textAlign: 'center', pt: 4 }}>
        <WarningAmberRoundedIcon sx={{ fontSize: 56, color: danger ? 'error.main' : 'secondary.main' }} />
        <Typography variant="h6" sx={{ mt: 1 }}>
          {title ?? t('common.confirmTitle')}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          {body ?? t('common.confirmBody')}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center', pb: 3, gap: 1 }}>
        <Button variant="outlined" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button
          variant="contained"
          color={danger ? 'error' : 'secondary'}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmText ?? t('common.yes')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function Toaster() {
  const { toast, clearToast } = useUi();
  return (
    <Snackbar
      key={toast?.key}
      open={!!toast}
      autoHideDuration={4500}
      onClose={clearToast}
      anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      sx={{ mt: 9 }}
    >
      {toast ? (
        <Alert severity={toast.kind} variant="filled" onClose={clearToast} sx={{ minWidth: 300 }}>
          {toast.msg}
        </Alert>
      ) : undefined}
    </Snackbar>
  );
}

export function StatCard({
  label,
  value,
  sub,
  color,
  onClick,
  tour,
  icon,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  color?: string;
  onClick?: () => void;
  tour?: string;
  icon?: ReactNode;
}) {
  return (
    <Card
      onClick={onClick}
      data-tour={tour}
      sx={{ cursor: onClick ? 'pointer' : 'default', height: '100%', '&:hover': onClick ? { borderColor: 'secondary.main' } : {} }}
    >
      <CardContent sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
        {icon && (
          <Box sx={{ bgcolor: (color ?? tokens.primary) + '18', color: color ?? tokens.primary, borderRadius: 2, p: 1, display: 'flex' }}>
            {icon}
          </Box>
        )}
        <Box>
          <Typography variant="body2" color="text.secondary">
            {label}
          </Typography>
          <Typography variant="h4" sx={{ color: color ?? 'text.primary' }}>
            {value}
          </Typography>
          {sub && (
            <Typography variant="caption" color="text.secondary">
              {sub}
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}

export function SimulatedNote({ children }: { children: ReactNode }) {
  return (
    <Alert severity="info" variant="outlined" sx={{ py: 0, fontSize: 12 }}>
      {children}
    </Alert>
  );
}

export function Section({ title, children, actions, tour }: { title: string; children: ReactNode; actions?: ReactNode; tour?: string }) {
  return (
    <Card sx={{ mb: 2 }} data-tour={tour}>
      <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', borderBottom: `1px solid ${tokens.border}` }}>
        <Typography variant="subtitle1" sx={{ mr: 'auto' }}>
          {title}
        </Typography>
        {actions}
      </Box>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function KeyValue({ items, cols = 3 }: { items: [string, ReactNode][]; cols?: number }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: `repeat(${cols}, 1fr)` }, gap: 2 }}>
      {items.map(([k, v]) => (
        <Box key={k}>
          <Typography variant="caption" color="text.secondary">
            {k}
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 600, wordBreak: 'break-word' }}>
            {v ?? '-'}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

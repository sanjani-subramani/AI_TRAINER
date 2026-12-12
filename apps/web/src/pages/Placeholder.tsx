import { Box, Card, CardContent, Typography } from '@mui/material';
import ConstructionOutlinedIcon from '@mui/icons-material/ConstructionOutlined';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ALL_ROUTES, labelForPath, pathOnly } from '../menu';
import { PageHeader } from '../components/common';

export default function Placeholder() {
  const { t } = useTranslation();
  const loc = useLocation();
  const hit = ALL_ROUTES.find((r) => r.path && pathOnly(r.path) === loc.pathname);
  const phase = hit?.phase ?? '?';
  const label = labelForPath(loc.pathname, loc.search) || loc.pathname;
  return (
    <Box>
      <PageHeader title={label.split(' / ').pop() ?? label} />
      <Card>
        <CardContent sx={{ textAlign: 'center', py: 8 }}>
          <ConstructionOutlinedIcon sx={{ fontSize: 56, color: 'secondary.main' }} />
          <Typography variant="h5" sx={{ mt: 2 }}>
            {t('placeholder.title', { phase })}
          </Typography>
          <Typography color="text.secondary">{t('placeholder.body', { phase })}</Typography>
          <Typography variant="caption" color="text.secondary">
            #{loc.pathname + loc.search}
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}

export function NotFound() {
  const loc = useLocation();
  return (
    <Box sx={{ textAlign: 'center', py: 10 }}>
      <Typography variant="h4">Page not found</Typography>
      <Typography color="text.secondary">#{loc.pathname} is not a screen in the CRM.</Typography>
    </Box>
  );
}

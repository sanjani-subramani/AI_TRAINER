import { Suspense } from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Header from './Header';
import { ModuleRail, SideMenu } from './Navigation';
import { useAuth } from '../store/auth';
import { Toaster } from '../components/common';
import TrainerDrawer from '../trainer/TrainerDrawer';
import TourOverlay from '../trainer/TourOverlay';
import DialerBar from '../pages/crm/DialerBar';
import ErrorBoundary from '../components/ErrorBoundary';

export function TrainingBanner() {
  const { t } = useTranslation();
  return (
    <Box
      role="status"
      data-testid="training-banner"
      data-tour="training-banner"
      sx={{
        bgcolor: '#110054',
        color: '#fff',
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: 0.5,
        textAlign: 'center',
        py: 0.4,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1,
      }}
    >
      <ScienceOutlinedIcon sx={{ fontSize: 14 }} />
      <Typography component="span" sx={{ fontSize: 12, fontWeight: 700 }}>
        {t('banner')}
      </Typography>
    </Box>
  );
}

export default function AppShell() {
  const token = useAuth((s) => s.token);
  const loc = useLocation();
  if (!token) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TrainingBanner />
      <Header />
      <Box sx={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <ModuleRail />
        <SideMenu />
        <Box component="main" sx={{ flex: 1, overflow: 'auto', p: { xs: 1.5, md: 3 }, pb: 12, minWidth: 0 }} id="main">
          <Suspense
            fallback={
              <Box sx={{ display: 'grid', placeItems: 'center', height: 300 }}>
                <CircularProgress color="secondary" />
              </Box>
            }
          >
            <ErrorBoundary resetKey={loc.pathname}>
              <Outlet />
            </ErrorBoundary>
          </Suspense>
        </Box>
      </Box>
      {loc.pathname.startsWith('/crm') && <DialerBar />}
      <ErrorBoundary resetKey={loc.pathname}>
        <TrainerDrawer />
      </ErrorBoundary>
      <TourOverlay />
      <Toaster />
    </Box>
  );
}

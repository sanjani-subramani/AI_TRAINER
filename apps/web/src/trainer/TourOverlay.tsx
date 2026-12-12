import { useEffect, useLayoutEffect, useState } from 'react';
import { Box, Button, Paper, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useTrainer } from './trainerStore';
import { tokens } from '../theme';

/** Guided tour: highlights elements marked with data-tour="..." one by one and explains them. */
export default function TourOverlay() {
  const { t } = useTranslation();
  const { tour, step, setStep, endTour } = useTrainer();
  const [rect, setRect] = useState<DOMRect | null>(null);
  const s = tour?.steps[step];

  useLayoutEffect(() => {
    if (!s) return;
    const find = () => {
      const el = document.querySelector(`[data-tour="${s.target}"]`) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        setTimeout(() => setRect(el.getBoundingClientRect()), 250);
      } else setRect(null);
    };
    find();
    window.addEventListener('resize', find);
    return () => window.removeEventListener('resize', find);
  }, [s?.target, step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && endTour();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!tour || !s) return null;
  const pad = 6;
  const last = step === tour.steps.length - 1;
  const boxTop = rect ? Math.min(window.innerHeight - 220, rect.bottom + 12) : window.innerHeight / 2 - 100;
  const boxLeft = rect ? Math.max(12, Math.min(window.innerWidth - 372, rect.left)) : window.innerWidth / 2 - 180;
  return (
    <Box sx={{ position: 'fixed', inset: 0, zIndex: 1500, pointerEvents: 'none' }} data-testid="tour-overlay">
      {rect ? (
        <Box
          sx={{
            position: 'fixed',
            top: rect.top - pad,
            left: rect.left - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
            borderRadius: 2,
            boxShadow: `0 0 0 9999px rgba(17,0,84,.55)`,
            outline: `3px solid ${tokens.secondary}`,
            transition: 'all .25s',
          }}
        />
      ) : (
        <Box sx={{ position: 'fixed', inset: 0, bgcolor: 'rgba(17,0,84,.55)' }} />
      )}
      <Paper
        elevation={8}
        sx={{ position: 'fixed', top: boxTop, left: boxLeft, width: 360, p: 2, pointerEvents: 'auto', borderTop: `4px solid ${tokens.secondary}` }}
        role="dialog"
        aria-label="guided tour"
      >
        <Typography variant="caption" color="text.secondary">
          {tour.title} · {step + 1}/{tour.steps.length}
        </Typography>
        <Typography variant="subtitle1">{s.title}</Typography>
        <Typography variant="body2" sx={{ mt: 0.5 }}>
          {s.body}
        </Typography>
        {!rect && (
          <Typography variant="caption" color="warning.main">
            (This element is not on the screen right now.)
          </Typography>
        )}
        <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
          <Button size="small" onClick={endTour} sx={{ mr: 'auto' }}>
            {t('common.close')}
          </Button>
          <Button size="small" variant="outlined" disabled={step === 0} onClick={() => setStep(step - 1)}>
            {t('trainer.back')}
          </Button>
          <Button size="small" variant="contained" color="secondary" onClick={() => (last ? endTour() : setStep(step + 1))} data-testid="tour-next">
            {last ? t('trainer.finish') : t('trainer.next')}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}

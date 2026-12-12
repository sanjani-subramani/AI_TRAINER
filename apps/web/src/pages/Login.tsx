import { useState } from 'react';
import { Alert, Box, Button, IconButton, InputAdornment, Link, TextField, Typography, Paper, Chip } from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { errMsg, post } from '../api/client';
import { useAuth } from '../store/auth';
import { TrainingBanner } from '../layout/AppShell';
import { setLanguage } from '../i18n';
import { tokens } from '../theme';

const schema = z.object({
  username: z.string().trim().min(1, 'User name is required'),
  password: z.string().min(1, 'Password is required'),
});

// Test logins of the TRAINING app (also in README). Never real CRM credentials.
const DEMO = [
  ['trainee1', 'Telecaller'],
  ['trainee2', 'Operations'],
  ['trainee3', 'Collection agent'],
  ['trainee4', 'Accounts'],
  ['trainee5', 'DSR'],
  ['supervisor', 'Supervisor'],
  ['admin', 'Admin'],
];

export default function Login() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const loc = useLocation();
  const login = useAuth((s) => s.login);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { username: '', password: '' } });

  const onSubmit = async (v: { username: string; password: string }) => {
    setError('');
    try {
      const res = await post('/auth/login', v);
      login(res.token, res.user);
      if (res.user.language) setLanguage(res.user.language);
      const from = (loc.state as any)?.from;
      nav(from && from !== '/login' ? from : res.user.role === 'telecaller' || res.user.role === 'dsr' ? '/crm/my-dashboard' : '/dashboard');
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TrainingBanner />
      <Box sx={{ flex: 1, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' } }}>
        <Box
          sx={{
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            justifyContent: 'center',
            px: 8,
            color: '#fff',
            background: `linear-gradient(150deg, ${tokens.primary} 0%, ${tokens.primaryDark} 100%)`,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 4 }}>
            <Box sx={{ bgcolor: tokens.secondary, fontWeight: 800, borderRadius: 1.5, px: 1.25, py: 0.5, fontSize: 22 }}>KFT</Box>
            <Typography variant="h5">Kodachadri chits pvt ltd</Typography>
          </Box>
          <Typography variant="h3" sx={{ mb: 2 }}>
            Practice here first.
            <br />
            Go live with confidence.
          </Typography>
          <Typography sx={{ opacity: 0.85, maxWidth: 460 }}>
            This is a training copy of the KCPL CRM with an AI Trainer. Everything you do here uses fake practice data and never touches
            the real CRM or real customers.
          </Typography>
        </Box>
        <Box sx={{ display: 'grid', placeItems: 'center', p: 3, bgcolor: '#fff' }}>
          <Paper elevation={0} sx={{ width: '100%', maxWidth: 400 }} component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <Typography variant="h4" sx={{ mb: 0.5 }}>
              {t('login.title')}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {t('login.subtitle')}
            </Typography>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            <TextField
              label={t('login.username')}
              fullWidth
              sx={{ mb: 2 }}
              autoComplete="username"
              {...register('username')}
              error={!!errors.username}
              helperText={errors.username?.message}
              inputProps={{ 'data-testid': 'login-username' }}
            />
            <TextField
              label={t('login.password')}
              type={show ? 'text' : 'password'}
              fullWidth
              autoComplete="current-password"
              {...register('password')}
              error={!!errors.password}
              helperText={errors.password?.message}
              inputProps={{ 'data-testid': 'login-password' }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShow(!show)} edge="end" aria-label="show password">
                      {show ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <Box sx={{ textAlign: 'right', my: 1 }}>
              <Link component="button" type="button" underline="hover" onClick={() => setError('In training mode, ask your supervisor to reset your password.')}>
                {t('login.forgot')}
              </Link>
            </Box>
            <Button type="submit" variant="contained" color="secondary" fullWidth size="large" disabled={isSubmitting} data-testid="login-submit">
              {t('login.submit')}
            </Button>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 3, mb: 1 }}>
              {t('login.demo')} (password: <b>train123</b>, supervisor: <b>super123</b>, admin: <b>admin123</b>)
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
              {DEMO.map(([u, r]) => (
                <Chip
                  key={u}
                  label={`${u} · ${r}`}
                  size="small"
                  variant="outlined"
                  onClick={() => {
                    setValue('username', u);
                    setValue('password', u === 'admin' ? 'admin123' : u === 'supervisor' ? 'super123' : 'train123');
                  }}
                />
              ))}
            </Box>
          </Paper>
        </Box>
      </Box>
    </Box>
  );
}

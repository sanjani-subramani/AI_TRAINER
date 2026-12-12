import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './layout/AppShell';
import Login from './pages/Login';
import { NotFound } from './pages/Placeholder';
import { SCREENS, placeholderRoutes } from './routes';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        {[...SCREENS, ...placeholderRoutes()].map((s) => (
          <Route key={s.path} path={s.path} element={s.element} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

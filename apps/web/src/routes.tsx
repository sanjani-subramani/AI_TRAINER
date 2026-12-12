import { lazy, ReactNode } from 'react';
import { ALL_ROUTES, pathOnly } from './menu';
import Placeholder from './pages/Placeholder';

const L = (f: () => Promise<any>, name = 'default') => lazy(() => f().then((m) => ({ default: m[name] })));

const HomeDashboard = L(() => import('./pages/HomeDashboard'));
const CrmDashboard = L(() => import('./pages/crm/CrmDashboards'), 'CrmDashboard');
const MyDashboard = L(() => import('./pages/crm/CrmDashboards'), 'MyDashboard');
const Campaigns = L(() => import('./pages/crm/Campaigns'), 'Campaigns');
const Allocation = L(() => import('./pages/crm/Allocation'), 'Allocation');
const DailySales = L(() => import('./pages/crm/Allocation'), 'DailySales');
const LeadList = L(() => import('./pages/crm/LeadList'));
const LeadPage = L(() => import('./pages/crm/LeadPage'));
const TrainerHome = L(() => import('./trainer/pages/TrainerHome'));
const LessonPage = L(() => import('./trainer/pages/Learning'), 'LessonPage');
const QuizPage = L(() => import('./trainer/pages/Learning'), 'QuizPage');
const RemedialPage = L(() => import('./trainer/pages/Learning'), 'RemedialPage');
const SupervisorView = L(() => import('./trainer/pages/Supervisor'), 'SupervisorView');
const TraineeDetail = L(() => import('./trainer/pages/Supervisor'), 'TraineeDetail');
const ContentAdmin = L(() => import('./trainer/pages/ContentAdmin'));
const RoleplayReview = L(() => import('./trainer/pages/RoleplayReview'));

/** Screens that are built. Every other menu route falls back to the "Coming in Phase N" placeholder. */
export const SCREENS: { path: string; element: ReactNode }[] = [
  { path: '/dashboard', element: <HomeDashboard /> },
  { path: '/crm/dashboard', element: <CrmDashboard /> },
  { path: '/crm/my-dashboard', element: <MyDashboard /> },
  { path: '/crm/campaigns', element: <Campaigns /> },
  { path: '/crm/allocation', element: <Allocation /> },
  { path: '/crm/list/:status', element: <LeadList /> },
  { path: '/crm/lead/:id', element: <LeadPage /> },
  { path: '/crm/daily-sales-report', element: <DailySales /> },
  { path: '/trainer', element: <TrainerHome /> },
  { path: '/trainer/lesson/:id', element: <LessonPage /> },
  { path: '/trainer/quiz/:id', element: <QuizPage /> },
  { path: '/trainer/remedial/:topic', element: <RemedialPage /> },
  { path: '/trainer/supervisor', element: <SupervisorView /> },
  { path: '/trainer/supervisor/:uid', element: <TraineeDetail /> },
  { path: '/trainer/content', element: <ContentAdmin /> },
  { path: '/trainer/roleplay/:id', element: <RoleplayReview /> },
];

export function placeholderRoutes() {
  const built = new Set(SCREENS.map((s) => s.path));
  const paths = Array.from(new Set(ALL_ROUTES.filter((r) => r.path).map((r) => pathOnly(r.path!))));
  return paths.filter((p) => !built.has(p) && !p.startsWith('/crm/list/')).map((p) => ({ path: p, element: <Placeholder /> }));
}

import { matchPath } from 'react-router-dom';
import { ALL_ROUTES, MODULES, pathOnly } from '../menu';
import { SCREENS, placeholderRoutes } from '../routes';
import en from '../i18n/locales/en';

describe('menu and routes', () => {
  it('has the six CRM modules from the live menu plus the trainer', () => {
    expect(MODULES.map((m) => m.label)).toEqual(expect.arrayContaining(['Operation', 'Accounts', 'HR', 'Audit', 'Legal', 'CRM']));
  });

  it('keeps the exact live-CRM hash routes', () => {
    const paths = ALL_ROUTES.map((r) => r.path);
    for (const p of [
      '/dashboard/directReciept',
      '/document-dept-gaurantor?pageFrom=navPage',
      '/paymentvoucher/OTHER?subPage=CC',
      '/trail-balance',
      '/group-bussiness',
      '/Collection-bucket',
      '/legal-prospect/suite-case-wise-report',
      '/create/scheme?PageFrom=audit',
    ]) {
      expect(paths).toContain(p);
    }
  });

  it('opens a real screen for every menu item (no placeholder pages left)', () => {
    expect(placeholderRoutes().map((r) => r.path)).toEqual([]);
    for (const r of ALL_ROUTES.filter((x) => x.path)) {
      const p = pathOnly(r.path!);
      expect(SCREENS.some((s) => matchPath(s.path, p)), p).toBe(true);
    }
  });

  it('shows the training banner text', () => {
    expect(en.banner).toBe('TRAINING MODE — practice data, not the real CRM');
  });
});

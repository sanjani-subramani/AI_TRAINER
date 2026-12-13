import { expect, test } from '@playwright/test';
import { apiLogin, go, uiLogin } from './helpers';

test('login shows the training banner and the CRM menu', async ({ page }) => {
  await uiLogin(page, 'trainee5', 'train123');
  for (const m of ['CRM']) await expect(page.getByRole('button', { name: m, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'AI Trainer' })).toBeVisible();
});

test('telecaller calls a lead and disposes it as not connected', async ({ page }) => {
  const token = await apiLogin(page, 'trainee5', 'train123');
  const H = { Authorization: `Bearer ${token}` };
  await page.request.post('/api/sandbox/reset', { headers: H });
  const leads = await (await page.request.get('/api/crm/leads?status=active&mine=true', { headers: H })).json();
  const lead = leads.items[0];

  await uiLogin(page, 'trainee5', 'train123');
  await go(page, `/crm/lead/${lead.id}`);
  await expect(page.getByText(lead.code).first()).toBeVisible();
  const call = page.locator('[data-tour="dialer-call"]');
  await call.click(); // start the simulated call (timer only)
  await page.waitForTimeout(1200);
  await call.click(); // end it: the Dispose lead dialog opens
  await expect(page.getByText('Was call connected?')).toBeVisible();
  await page.getByRole('button', { name: /Not connected/ }).click();
  await page.getByLabel('Did not answer').check();
  await page.getByTestId('dispose-submit').click();
  await expect(page.getByText(/call remaining|moved to Void/).first()).toBeVisible();

  const after = await (await page.request.get(`/api/crm/leads/${lead.id}`, { headers: H })).json();
  expect(after.lead.failed_attempts).toBe(lead.failed_attempts + 1);
  expect(after.activities.some((a: any) => a.kind === 'disposition' && a.text.includes('Did not answer'))).toBeTruthy();
});

test('practice task is graded on the data', async ({ page }) => {
  await uiLogin(page, 'trainee5', 'train123');
  const token = await apiLogin(page, 'trainee5', 'train123');
  const r = await page.request.post('/api/trainer/tasks/crm-01-not-connected/check', { headers: { Authorization: `Bearer ${token}` } });
  expect((await r.json()).results.length).toBeGreaterThan(0);
});

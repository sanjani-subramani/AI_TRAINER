import { expect, type Page } from '@playwright/test';

export async function apiLogin(page: Page, username: string, password: string) {
  const r = await page.request.post('/api/auth/login', { data: { username, password } });
  expect(r.ok()).toBeTruthy();
  return (await r.json()).token as string;
}

export async function uiLogin(page: Page, username: string, password: string) {
  await page.goto('/#/login');
  await page.getByLabel('User name').fill(username);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByTestId('login-submit').click();
  // The banner is on the login page too, so wait for the signed-in header and the app's own post-login move.
  await expect(page.getByRole('button', { name: 'AI Trainer' })).toBeVisible();
  await expect(page).toHaveURL(/#\/(dashboard|crm\/my-dashboard)$/);
  await expect(page.getByText('TRAINING MODE — practice data, not the real CRM')).toBeVisible();
}

/** Opens a hash route inside the running app (like clicking a menu item) and waits until the URL shows it. */
export async function go(page: Page, route: string) {
  await page.evaluate((r) => {
    window.location.hash = r;
  }, route);
  await expect(page).toHaveURL(new RegExp('#' + route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
}

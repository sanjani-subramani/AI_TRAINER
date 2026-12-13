import { expect, test } from '@playwright/test';
import { go, uiLogin } from './helpers';

test('supervisor sees the dashboard counts, trainee progress and the compliance guard', async ({ page }) => {
  await uiLogin(page, 'supervisor', 'super123');
  await go(page, '/crm/dashboard');
  await expect(page.getByText(/Un-allocated/).first()).toBeVisible();
  await go(page, '/trainer/supervisor');
  await expect(page.getByText(/trainee/i).first()).toBeVisible();
  await go(page, '/trainer/compliance');
  await expect(page.getByRole('heading', { name: 'Compliance Guard' })).toBeVisible();
  await page.getByRole('tab', { name: 'Practice-call report' }).click();
  await expect(page.getByText('By rule')).toBeVisible();
});

test('every Operation and Accounts menu item opens without an error', async ({ page }) => {
  await uiLogin(page, 'supervisor', 'super123');
  for (const route of ['/create/scheme', '/dashboard/directReciept', '/auction/auctioninformation/2', '/collection/duelist', '/trail-balance', '/balance-sheet', '/member-list']) {
    await go(page, route);
    await expect(page.locator('main').getByRole('heading').first()).toBeVisible();
    await expect(page.getByText(/Something went wrong|Coming in Phase/)).toHaveCount(0);
  }
});

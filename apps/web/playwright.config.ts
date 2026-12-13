import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests. Uses the Microsoft Edge that ships with Windows (no browser download).
 * Start the app first (scripts/start-all.ps1) or let Playwright start the API and web servers.
 * NOTE: the tests reset the practice data of the 'trainee5' and 'supervisor' logins.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  reporter: [['list']],
  workers: 1,
  use: { baseURL: 'http://localhost:5173', channel: 'msedge', headless: true, screenshot: 'only-on-failure' },
  webServer: [
    {
      command: '..\\..\\.venv\\Scripts\\python -m uvicorn app.main:app --port 8000',
      cwd: '../api',
      url: 'http://127.0.0.1:8000/api/health',
      reuseExistingServer: true,
      timeout: 120_000,
    },
    { command: 'npm run dev', url: 'http://localhost:5173', reuseExistingServer: true, timeout: 120_000 },
  ],
});

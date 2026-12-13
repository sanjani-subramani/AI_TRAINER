// Playwright end-to-end tests for the KCPL CRM training clone.
// They start their OWN backend (port 8090, database apps/api/e2e.db, storage apps/api/storage-e2e)
// and their OWN Vite dev server (port 5190), so your normal practice data is never touched.
// Browser: the installed Microsoft Edge (channel "msedge"), so nothing has to be downloaded.
const path = require("path");
const { defineConfig } = require("@playwright/test");

const ROOT = path.resolve(__dirname, "..");
const API_DIR = path.join(ROOT, "apps", "api");
const WEB_DIR = path.join(ROOT, "apps", "web");
const PYTHON = process.platform === "win32"
  ? path.join(ROOT, ".venv", "Scripts", "python.exe")
  : path.join(ROOT, ".venv", "bin", "python");

const API_PORT = 8090;
const WEB_PORT = 5190;
const e2eEnv = {
  DATABASE_URL: `sqlite:///${path.join(API_DIR, "e2e.db").replace(/\\/g, "/")}`,
  STORAGE_DIR: path.join(API_DIR, "storage-e2e"),
  CORS_ALLOWED_ORIGINS: `http://localhost:${WEB_PORT}`,
  // No AI service in the e2e run (port with nothing on it): Compliance Guard answers "not checked" at once,
  // whatever happens to run on the normal port 8100. The guard has its own API tests.
  AI_SERVICE_URL: "http://127.0.0.1:8199",
};

module.exports = defineConfig({
  testDir: "./tests",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  globalSetup: require.resolve("./global-setup.js"),
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: "msedge",
    headless: true,
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  metadata: { apiPort: API_PORT, webPort: WEB_PORT, python: PYTHON, apiDir: API_DIR, env: e2eEnv },
  webServer: [
    {
      // Fresh practice data on every run, then the API.
      command: `"${PYTHON}" -m app.manage reseed && "${PYTHON}" -m uvicorn app.main:app --port ${API_PORT}`,
      cwd: API_DIR,
      env: { ...process.env, ...e2eEnv },
      url: `http://localhost:${API_PORT}/actuator/health`,
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      command: `npx vite --port ${WEB_PORT} --strictPort`,
      cwd: WEB_DIR,
      env: { ...process.env, VITE_API_PROXY_TARGET: `http://localhost:${API_PORT}` },
      url: `http://localhost:${WEB_PORT}/login`,
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});

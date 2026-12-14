// End-to-end flow on the real (copied) CRM screens against the Python clone backend:
// supervisor logs in -> dashboard -> creates a campaign with a lead file -> assigns the leads round-robin
// -> trainee1 starts an AI Trainer task, works a lead in Execution, disposes it and the task check passes
// -> supervisor moves the leads back to Un-allocated.
// All data here is generated practice data.
const { test, expect } = require("@playwright/test");

const API = "http://localhost:8090/api/v1";
const stamp = Date.now().toString().slice(-6);
const CAMPAIGN = `E2E Practice Drive ${stamp}`;
const LEADS = Array.from({ length: 6 }, (_, i) => ({
  name: `E2E Practice Lead ${i + 1}`,
  phone: `7${stamp}${String(i).padStart(3, "0")}`,
  email: `e2e.lead${i + 1}@example.com`,
}));

// The dashboard campaign lists are div grids (not tables): the row is the nearest ancestor of the campaign
// name that also holds the action button.
const escapeRx = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const dashboardRow = (page, campaign, action) =>
  page.locator("div").filter({ hasText: new RegExp(`^${escapeRx(campaign)}.*${action}$`) }).last();

const password = (user) => process.env[`E2E_PASSWORD_${user.toUpperCase()}`];

async function login(page, user) {
  await page.goto("/login");
  await page.getByLabel("User ID").fill(user);
  await page.getByLabel("Password", { exact: true }).fill(password(user));
  await page.getByRole("button", { name: /log ?in|sign in/i }).click();
}

async function apiToken(request, user) {
  const res = await request.post(`${API}/auth/login`, { data: { userName: user, password: password(user) } });
  expect(res.ok()).toBeTruthy();
  return (await res.json()).token;
}

async function campaignLeads(request, token, campaignId) {
  const res = await request.post(`${API}/campaigns/${campaignId}/leads/list`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { pagination: false, criteria: [] },
  });
  expect(res.ok()).toBeTruthy();
  return (await res.json()).data.data;
}

async function findCampaignId(request, token) {
  const res = await request.get(`${API}/campaigns/list`, { headers: { Authorization: `Bearer ${token}` } });
  const campaign = (await res.json()).data.find((c) => c.name === CAMPAIGN);
  expect(campaign, `campaign ${CAMPAIGN} exists`).toBeTruthy();
  return campaign.id;
}

test.describe.configure({ mode: "serial" });

test("supervisor creates a campaign, imports leads and assigns them round-robin", async ({ page, request }) => {
  await login(page, "supervisor");
  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByText("TRAINING MODE — practice data, not the real CRM")).toBeVisible();
  await expect(page.getByText("Un-allocated").first()).toBeVisible();

  // Create the campaign with a CSV lead file (header as in the real sample files).
  await page.getByRole("button", { name: "Add new campaign" }).click();
  const dialog = page.getByRole("dialog");
  const textBoxes = dialog.getByPlaceholder("Text");
  await textBoxes.nth(0).fill(CAMPAIGN);
  await textBoxes.nth(1).fill("Practice");
  const today = new Date();
  const dd = String(today.getDate()).padStart(2, "0");
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  await dialog.getByPlaceholder("DD-MM-YYYY").click();
  await dialog.getByPlaceholder("DD-MM-YYYY").pressSequentially(`${dd}${mm}${today.getFullYear()}`);
  const csv = ["Lead Name,Phone Number,Email Address", ...LEADS.map((l) => `${l.name},${l.phone},${l.email}`)].join("\n");
  await dialog.locator('input[type="file"][accept*=".csv"]').setInputFiles({
    name: "practice-leads.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv, "utf-8"),
  });
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();

  const token = await apiToken(request, "supervisor");
  const campaignId = await findCampaignId(request, token);
  const imported = await campaignLeads(request, token, campaignId);
  expect(imported).toHaveLength(6);
  expect(imported.every((l) => l.leadStatus === "UNALLOCATED")).toBeTruthy();

  // Assign from the dashboard: Un-allocated campaign list -> Assign -> pick 3 employees -> pick all leads.
  await page.reload();
  await page.getByText("Un-allocated", { exact: true }).first().click();
  await dashboardRow(page, CAMPAIGN, "Assign").getByRole("button").click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/assign-leads/);
  for (const name of ["Trainee One", "Trainee Two", "Trainee Three"]) {
    await page.getByRole("row").filter({ hasText: name }).first().getByRole("checkbox").check();
  }
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Proceed" }).click();
  await expect(page).toHaveURL(/assign-campaign-leads/);
  await page.getByRole("checkbox", { name: "Select all leads" }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Proceed" }).click();
  await expect(page).toHaveURL(/dashboard/);

  const assigned = await campaignLeads(request, token, campaignId);
  expect(assigned.every((l) => l.leadStatus === "ACTIVE")).toBeTruthy();
  const perEmployee = {};
  for (const lead of assigned) {
    perEmployee[lead.assignedEmployeeName] = (perEmployee[lead.assignedEmployeeName] || 0) + 1;
  }
  // Round-robin: 6 leads over 3 employees = 2 each.
  expect(Object.values(perEmployee).sort()).toEqual([2, 2, 2]);
});

test("trainee1 works the queue in Execution and disposes a lead as RNR", async ({ page, request }) => {
  // Each login practises in its own sandbox; trainee1's sandbox has seeded leads assigned to Trainee One.
  await login(page, "trainee1");
  await expect(page).toHaveURL(/execution/);
  await expect(page.getByText(/Trainee One's All campaign queue/)).toBeVisible();

  await page.getByRole("combobox", { name: /campaigns?/i }).first().click();
  await page.getByRole("option", { name: /Diwali Savings Drive/ }).click();
  await expect(page.getByText(/Trainee One's Diwali Savings Drive queue/)).toBeVisible();

  // AI Trainer: open mission 4 ("Dispose a lead as RNR") and start it. The workspace turns into the small
  // docked coach that watches the practice data while the trainee works on the real screen.
  await page.getByTestId("trainer-fab").click();
  const drawer = page.getByTestId("trainer-drawer");
  await drawer.getByTestId("nav-missions").click();
  await drawer.getByTestId("mission-rc-04-rnr").click();
  await drawer.getByTestId("task-start-rc-04-rnr").click();
  await expect(drawer).toBeHidden();
  const dock = page.getByTestId("coach-dock");
  const task = dock.getByTestId("task-rc-04-rnr");
  await expect(task.getByText("Started")).toBeVisible();

  const leadButton = page.getByRole("button", { name: /View details for / }).first();
  const leadName = (await leadButton.getAttribute("aria-label")).replace("View details for ", "");
  await leadButton.click();
  await expect(page.getByText(/Simulated call - /).first()).toBeHidden(); // nothing logged until the call ends

  await page.getByRole("button", { name: "Dispose lead" }).click();
  const dispose = page.getByRole("dialog");
  await dispose.getByRole("combobox").first().click();
  await page.getByRole("option", { name: /^RNR/ }).click();
  await dispose.getByLabel("Disposition Remarks").fill("No answer, will try again");
  await dispose.getByRole("button", { name: "Save Only" }).click();
  await expect(dispose).toBeHidden();
  await expect(page.getByText("No answer, will try again").first()).toBeVisible();
  await expect(page.getByText(/Simulated call - /).first()).toBeVisible();

  // The supervisor views trainee1's practice sandbox (read-only) to check the result.
  const token = await apiToken(request, "supervisor");
  const res = await request.post(`${API}/campaigns/0/leads/list`, {
    headers: { Authorization: `Bearer ${token}`, "X-Training-Sandbox": "sbx-trainee1" },
    data: { pagination: false, criteria: [] },
  });
  expect(res.ok()).toBeTruthy();
  const lead = (await res.json()).data.data.find((l) => l.customerName === leadName);
  expect(lead.substatus).toBe("RNR");
  expect(lead.leadStatus).toBe("ACTIVE"); // status never changes from the dispose dialog

  // The coach saw the disposition (it reads the practice data, not the screen) and ticked the step.
  await expect(dock.getByText(/You disposed .* as “RNR”/)).toBeVisible({ timeout: 20_000 });

  // In the coach: type the RNR lead's phone number and check the mission against the sandbox.
  await task.getByTestId("task-answer-rc-04-rnr").fill(lead.phoneNumber);
  await task.getByTestId("task-check-rc-04-rnr").click();
  await expect(task.getByText("Mission complete!")).toBeVisible();
  await expect(task.getByText("You typed the phone number of the RNR lead")).toBeVisible();
});

test("supervisor moves the campaign's active leads back to Un-allocated", async ({ page, request }) => {
  await login(page, "supervisor");
  await expect(page).toHaveURL(/dashboard/);
  await page.getByText("Active", { exact: true }).first().click();
  await dashboardRow(page, CAMPAIGN, "Move").getByRole("button").last().click();
  await page.getByText("Move to Un-allocated", { exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  // The real Move flow can have a second step (pick a status, then confirm). Wait for the dialog to close; if it is
  // still open after a moment, that is the next step, so confirm it too. (Checking "is Continue visible?" right after
  // the first click raced with the closing animation.)
  for (let step = 0; step < 2; step += 1) {
    try {
      await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 3000 });
      break;
    } catch {
      await page.getByRole("button", { name: "Continue" }).click({ timeout: 5000 }).catch(() => {});
    }
  }

  const token = await apiToken(request, "supervisor");
  const campaignId = await findCampaignId(request, token);
  await expect
    .poll(async () => (await campaignLeads(request, token, campaignId)).filter((l) => l.leadStatus === "UNALLOCATED").length)
    .toBe(6);
  const leads = await campaignLeads(request, token, campaignId);
  // Moving to Un-allocated clears the assignee and the sub-status.
  expect(leads.every((l) => l.assignedEmployeeName == null && l.substatus == null)).toBeTruthy();
});

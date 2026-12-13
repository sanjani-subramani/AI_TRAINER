// Sets fresh random passwords for the e2e logins in the e2e database only, and clears their AI Trainer progress.
// The passwords live in this test process (environment variables), never in a file or in the docs.
const { execFileSync } = require("child_process");
const crypto = require("crypto");

module.exports = async (config) => {
  const { python, apiDir, env } = config.metadata;
  for (const user of ["admin", "supervisor", "trainee1"]) {
    const password = `e2e-${crypto.randomBytes(9).toString("base64url")}`;
    execFileSync(python, ["-m", "app.manage", "password", user, password], {
      cwd: apiDir,
      env: { ...process.env, ...env },
      stdio: "pipe",
    });
    process.env[`E2E_PASSWORD_${user.toUpperCase()}`] = password;
    // "reseed" rebuilds the practice data; this also clears AI Trainer progress left by an earlier run.
    execFileSync(python, ["-m", "app.manage", "reset-progress", user], {
      cwd: apiDir,
      env: { ...process.env, ...env },
      stdio: "pipe",
    });
  }
};

// TRAINING CLONE: a supervisor or admin can look at a trainee's practice data (read-only) on the real screens.
// The chosen trainee is kept for this browser tab only; every API call then sends X-Training-Sandbox.
const KEY = "trainer.viewSandbox";

export const viewSandbox = {
  get() {
    try {
      return JSON.parse(window.sessionStorage.getItem(KEY) || "null");
    } catch {
      return null;
    }
  },
  set(sandbox, userName) {
    window.sessionStorage.setItem(KEY, JSON.stringify({ sandbox, userName }));
  },
  clear() {
    window.sessionStorage.removeItem(KEY);
  },
};

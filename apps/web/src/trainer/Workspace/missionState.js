// TRAINING CLONE ONLY: which mission the docked coach is following, and whether the coach is docked.
// Kept for this browser tab (sessionStorage) so it survives the page reload after a role switch.
const KEY = "trainer.coach";

export const coachState = {
  get() {
    try {
      return JSON.parse(window.sessionStorage.getItem(KEY) || "null") || {};
    } catch {
      return {};
    }
  },
  set(patch) {
    const next = { ...coachState.get(), ...patch };
    window.sessionStorage.setItem(KEY, JSON.stringify(next));
    return next;
  },
  clear() {
    window.sessionStorage.removeItem(KEY);
  },
};

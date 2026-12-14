import { apiClient } from "../api/client";

// TRAINING CLONE: voice practice calls with an AI customer (/trainer/practice-calls/*). Not part of the real CRM.
// Speech is recognised by the browser or by the local speech model on this machine; audio is never stored.
const BASE = "/trainer/practice-calls";
const json = (body) => JSON.stringify(body ?? {});
const data = (res) => res?.data;
const quiet = { showLoader: false };

export const practiceCallService = {
  async personas() {
    return data(await apiClient(`${BASE}/personas`, quiet));
  },
  async start({ personaId, language, campaignId, leadId, callRecordId, voiceConsent }) {
    return data(await apiClient(`${BASE}/start`, {
      ...quiet,
      method: "POST",
      body: json({ personaId, language, campaignId, leadId, callRecordId, voiceConsent }),
    }));
  },
  async say(sessionId, text) {
    return data(await apiClient(`${BASE}/${sessionId}/turn`, { ...quiet, method: "POST", body: json({ text }) }));
  },
  async sayAudio(sessionId, blob) {
    const form = new FormData();
    form.append("audio", blob, "clip.webm");
    return data(await apiClient(`${BASE}/${sessionId}/audio`, { ...quiet, method: "POST", body: form }));
  },
  async end(sessionId) {
    return data(await apiClient(`${BASE}/${sessionId}/end`, { ...quiet, method: "POST" }));
  },
  async score(sessionId, decision) {
    // decision: only for calls started from the trainer (no queue lead); Execution calls use the saved disposition.
    return data(await apiClient(`${BASE}/${sessionId}/score`, {
      method: "POST",
      ...(decision ? { body: json({ decision }) } : {}),
    }));
  },
  async speech() {
    return data(await apiClient(`${BASE}/speech`, quiet));
  },
  async history() {
    return data(await apiClient(BASE, quiet));
  },
};

export default practiceCallService;

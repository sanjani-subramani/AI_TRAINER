// Training clone only (not in the real CRM): the real Execution page runs on mock queue data.
// These calls go to the clone backend's /trainer/crm/* endpoints (see docs/ASSUMPTIONS.md A-103).
// Calls are SIMULATED: nothing is dialled. WhatsApp, SMS and Email are saved to the activity log, never sent.
import { apiClient } from "../api/client";

const TRAINER_CRM = "/trainer/crm";

const json = (body) => JSON.stringify(body ?? {});

export const executionService = {
  async getQueue(campaignId, { showLoader = true } = {}) {
    const query = campaignId ? `?campaignId=${encodeURIComponent(campaignId)}` : "";
    const response = await apiClient(`${TRAINER_CRM}/queue${query}`, { showLoader });
    const data = response.data ?? {};
    return {
      campaigns: data.campaigns ?? [],
      leads: data.leads ?? [],
      employeeName: data.employeeName ?? "",
      employeeCode: data.employeeCode ?? "",
    };
  },

  async startCall({ campaignId, leadId, practiceCallId } = {}) {
    const response = await apiClient(`${TRAINER_CRM}/calls/start`, {
      method: "POST",
      showLoader: false,
      body: json({ campaignId, leadId, practiceCallId }),
    });
    return response.data;
  },

  async endCall(callRecordId, callStatus = "COMPLETED") {
    const response = await apiClient(`${TRAINER_CRM}/calls/${callRecordId}/end`, {
      method: "POST",
      showLoader: false,
      body: json({ callStatus }),
    });
    return response.data;
  },

  async saveDisposition(payload) {
    const response = await apiClient(`${TRAINER_CRM}/dispositions`, {
      method: "POST",
      body: json(payload),
    });
    return response.data;
  },

  async getActivity(campaignId, leadId, { showLoader = false } = {}) {
    const response = await apiClient(`${TRAINER_CRM}/leads/${campaignId}/${leadId}/activity`, { showLoader });
    return response.data ?? { activities: [], history: [] };
  },

  async addMessage(campaignId, leadId, { type, text, subject }) {
    const response = await apiClient(`${TRAINER_CRM}/leads/${campaignId}/${leadId}/activity`, {
      method: "POST",
      body: json({ type, text, subject }),
    });
    return response.data;
  },

  async addAttachment(campaignId, leadId, file) {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient(`${TRAINER_CRM}/leads/${campaignId}/${leadId}/attachments`, {
      method: "POST",
      body: formData,
    });
    return response.data;
  },
};

export default executionService;

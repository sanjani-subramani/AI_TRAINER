import { apiClient } from "../api/client";

// TRAINING CLONE: AI Trainer endpoints of the clone backend (/trainer/*). Not part of the real CRM.
const json = (body) => JSON.stringify(body ?? {});
const data = (res) => res?.data;
const quiet = { showLoader: false };

export const trainerService = {
  async overview() {
    return data(await apiClient("/trainer/overview", quiet));
  },
  async context(route) {
    return data(await apiClient(`/trainer/context?route=${encodeURIComponent(route || "/")}`, quiet));
  },
  async setPracticeRole(role) {
    return data(await apiClient("/trainer/practice-role", { method: "POST", body: json({ role }) }));
  },
  async resetSandbox() {
    return data(await apiClient("/trainer/sandbox/reset", { method: "POST" }));
  },
  async lesson(id, lang = "en") {
    return data(await apiClient(`/trainer/lessons/${encodeURIComponent(id)}?lang=${lang}`, quiet));
  },
  async completeLesson(id) {
    return data(await apiClient(`/trainer/lessons/${encodeURIComponent(id)}/complete`, { ...quiet, method: "POST" }));
  },
  async quiz(id) {
    return data(await apiClient(`/trainer/quizzes/${encodeURIComponent(id)}`, quiet));
  },
  async submitQuiz(id, answers, mode = "quiz") {
    return data(await apiClient(`/trainer/quizzes/${encodeURIComponent(id)}/submit`, {
      ...quiet,
      method: "POST",
      body: json({ answers, mode }),
    }));
  },
  async remedial() {
    return data(await apiClient("/trainer/remedial", quiet));
  },
  async teachBack(topic, text, language = "en") {
    return data(await apiClient("/trainer/teachback", { ...quiet, method: "POST", body: json({ topic, text, language }) }));
  },
  async tasks() {
    return data(await apiClient("/trainer/tasks", quiet));
  },
  async startTask(id) {
    return data(await apiClient(`/trainer/tasks/${encodeURIComponent(id)}/start`, { method: "POST" }));
  },
  async checkTask(id, answer) {
    return data(await apiClient(`/trainer/tasks/${encodeURIComponent(id)}/check`, {
      method: "POST",
      body: json(answer === undefined ? {} : { answer }),
    }));
  },
  async hint(id) {
    return data(await apiClient(`/trainer/tasks/${encodeURIComponent(id)}/hint`, { ...quiet, method: "POST" }));
  },
  async tours(route) {
    const q = route ? `?route=${encodeURIComponent(route)}` : "";
    return data(await apiClient(`/trainer/tours${q}`, quiet));
  },
  async completeTour(id) {
    return data(await apiClient(`/trainer/tours/${encodeURIComponent(id)}/complete`, { ...quiet, method: "POST" }));
  },
  async ask(question, route, language = "en") {
    return data(await apiClient("/trainer/ask", { method: "POST", body: json({ question, route, language }) }));
  },
  async askFeedback(id, helpful) {
    return data(await apiClient(`/trainer/ask/${id}/feedback`, { ...quiet, method: "POST", body: json({ helpful }) }));
  },
  async readiness() {
    return data(await apiClient("/trainer/readiness", quiet));
  },
  async trainees() {
    return data(await apiClient("/trainer/trainees"));
  },
  async trainee(userName) {
    return data(await apiClient(`/trainer/trainees/${encodeURIComponent(userName)}`));
  },
  async signoff(userName, decision, note) {
    return data(await apiClient(`/trainer/trainees/${encodeURIComponent(userName)}/signoff`, {
      method: "POST",
      body: json({ decision, note }),
    }));
  },
  async content() {
    return data(await apiClient("/trainer/content"));
  },
  async contentRaw(path) {
    return data(await apiClient(`/trainer/content/raw?path=${encodeURIComponent(path)}`));
  },
  async setContentStatus(path, status) {
    return data(await apiClient("/trainer/content/status", { method: "POST", body: json({ path, status }) }));
  },
  async checkWording(text) {
    return data(await apiClient("/trainer/compliance/check", { ...quiet, method: "POST", body: json({ text }) }));
  },
  async complianceFlags(user) {
    const q = user ? `?user=${encodeURIComponent(user)}` : "";
    return data(await apiClient(`/trainer/compliance/flags${q}`, quiet));
  },
  async callToLesson(payload) {
    return data(await apiClient("/trainer/call-to-lesson", { method: "POST", body: json(payload) }));
  },
  async callToLessonDrafts() {
    return data(await apiClient("/trainer/call-to-lesson", quiet));
  },
  async transcribeRecording(file, language = "en") {
    const form = new FormData();
    form.append("audio", file);
    form.append("language", language);
    return data(await apiClient("/trainer/call-to-lesson/transcribe", { method: "POST", body: form }));
  },
  // ---- AI Trainer workspace (home, missions, watching coach, tutor, payment exercise, assessment, report)
  async home() {
    return data(await apiClient("/trainer/home", quiet));
  },
  async mission(id) {
    return data(await apiClient(`/trainer/missions/${encodeURIComponent(id)}`, quiet));
  },
  async watch({ since, missionId } = {}) {
    const q = new URLSearchParams();
    if (since) q.set("since", since);
    if (missionId) q.set("missionId", missionId);
    const qs = q.toString();
    return data(await apiClient(`/trainer/watch${qs ? `?${qs}` : ""}`, quiet));
  },
  async tutorAsk(question, history = [], route = "") {
    return data(await apiClient("/trainer/tutor/ask", { ...quiet, method: "POST", body: json({ question, history, route }) }));
  },
  async tutorTranscribe(blob) {
    const form = new FormData();
    form.append("audio", blob, "clip.webm");
    form.append("consent", "true");
    return data(await apiClient("/trainer/tutor/transcribe", { ...quiet, method: "POST", body: form }));
  },
  async paymentExercise() {
    return data(await apiClient("/trainer/payment-exercise", quiet));
  },
  async checkPayment(payload) {
    return data(await apiClient("/trainer/payment-exercise/check", { ...quiet, method: "POST", body: json(payload) }));
  },
  async diagnostic() {
    return data(await apiClient("/trainer/assessment/diagnostic", quiet));
  },
  async assessment() {
    return data(await apiClient("/trainer/assessment", quiet));
  },
  async retest(topics) {
    return data(await apiClient(`/trainer/retest?topics=${encodeURIComponent(topics.join(","))}`, quiet));
  },
  async report(userName) {
    const path = userName ? `/trainer/trainees/${encodeURIComponent(userName)}/report` : "/trainer/report";
    return data(await apiClient(path, quiet));
  },
  async downloadReportCsv(userName) {
    const blob = await apiClient(`/trainer/trainees/${encodeURIComponent(userName)}/report.csv`, { responseType: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `progress-${userName}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  async downloadPracticeFile(name) {
    const blob = await apiClient(`/trainer/practice-files/${encodeURIComponent(name)}`, { responseType: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

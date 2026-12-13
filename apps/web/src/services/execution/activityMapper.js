// Training clone only: turns /trainer/crm/leads/{campaignId}/{leadId}/activity into the
// `activityGroups` shape the real ActivityLogsSection already renders (audit / comm items per day).

const SUBSTATUS_LABELS = {
  HOT: "Hot",
  WARM: "Warm",
  COLD: "Cold",
  RNR: "RNR",
  NOT_INTERESTED: "Not interested",
  NOT_NOW: "Not now",
};

const pad = (n) => String(n).padStart(2, "0");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const formatTimestamp = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    return "";
  }
  const hours = d.getHours();
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${pad(h12)}:${pad(d.getMinutes())} ${hours < 12 ? "AM" : "PM"}`;
};

const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const dayTitle = (d, now = new Date()) => {
  if (dayKey(d) === dayKey(now)) {
    return "Today";
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (dayKey(d) === dayKey(yesterday)) {
    return "Yesterday";
  }
  return `${DAYS[d.getDay()]} ${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const splitName = (label) => {
  // "Trainee One (KCEM0003)" -> ["Trainee One", "KCEM0003"]
  const match = /^(.*) \(([^)]+)\)$/.exec(label || "");
  return match ? [match[1], match[2]] : [label || "", ""];
};

const activityItem = (a) => {
  const base = {
    timestamp: formatTimestamp(a.createdAt),
    employeeName: a.createdByName || a.createdBy || "",
    employeeId: a.createdBy || "",
    at: a.createdAt,
  };
  switch (a.type) {
    case "DISPOSITION": {
      const parts = [a.outcomeLabel || a.outcome];
      if (a.substatus) parts.push(`sub-status ${SUBSTATUS_LABELS[a.substatus] || a.substatus}`);
      if (a.followUpAt) parts.push(`follow-up ${formatTimestamp(a.followUpAt)}`);
      if (a.productInterest) parts.push(`interest ${a.productInterest}`);
      return { ...base, kind: "comm", channel: "call", message: `${parts.join(" · ")}${a.text ? ` — ${a.text}` : ""}` };
    }
    case "CALL":
      return {
        ...base,
        kind: "comm",
        channel: "call",
        message: `${a.text || "Simulated call"}${a.duration ? ` (${a.duration} s)` : ""} — simulated, nothing was dialled`,
      };
    case "COMMENT":
      return { ...base, kind: "comm", channel: "comment", message: a.text || "" };
    case "ATTACHMENT":
      return { ...base, kind: "comm", channel: "comment", message: `Attachment added: ${a.fileName || ""}` };
    case "WHATSAPP":
    case "SMS":
    case "EMAIL":
      return {
        ...base,
        kind: "comm",
        channel: a.type.toLowerCase(),
        message: `[Simulated, not sent] ${a.subject ? `${a.subject}: ` : ""}${a.text || ""}`,
      };
    default:
      return { ...base, kind: "comm", channel: "comment", message: a.text || a.type };
  }
};

const historyItem = (h) => {
  const [name, code] = splitName(h.assignedByName || h.assignedBy);
  const changes = [h.reason || "Lead updated"];
  if (h.oldStatus !== h.newStatus) changes.push(`Status changed from ${h.oldStatus || "-"} to ${h.newStatus || "-"}`);
  if (h.toEmployee && h.fromEmployee !== h.toEmployee) {
    changes.push(`Assigned to ${h.toEmployee}${h.fromEmployee ? ` (was ${h.fromEmployee})` : ""}`);
  }
  return {
    kind: "audit",
    type: h.newStatus === "CONVERTED" && h.oldStatus !== "CONVERTED" ? "converted" : "modification",
    title: `${h.reason || "Lead updated"}: ${formatTimestamp(h.assignedAt)}`,
    timestamp: formatTimestamp(h.assignedAt),
    employeeName: name,
    employeeId: code,
    changes,
    at: h.assignedAt,
  };
};

export const toActivityGroups = (activity, now = new Date()) => {
  const items = [
    ...(activity?.activities ?? []).map(activityItem),
    ...(activity?.history ?? []).map(historyItem),
  ].filter((item) => item.at);
  if (items.length === 0) {
    return [{ id: "today-empty", dateTitle: "Today", isEmpty: true }];
  }
  items.sort((a, b) => new Date(b.at) - new Date(a.at));
  const groups = [];
  const byKey = new Map();
  items.forEach((item) => {
    const d = new Date(item.at);
    const key = dayKey(d);
    if (!byKey.has(key)) {
      const group = { id: `day-${key}`, dateTitle: dayTitle(d, now), subtitle: "Communication history", items: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    byKey.get(key).items.push(item);
  });
  return groups;
};

export default toActivityGroups;

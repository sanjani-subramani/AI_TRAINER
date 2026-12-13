import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { CAMPAIGN_DATE_FORMAT } from "./constants";

dayjs.extend(customParseFormat);

export const formatDate = (value) => {
  if (!value) {
    return "";
  }

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString();
};

export const formatCurrency = (value, currency = "INR") => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
};

export const parseCampaignDate = (value) => {
  if (!value?.trim()) {
    return null;
  }

  const parsed = dayjs(value.trim(), CAMPAIGN_DATE_FORMAT, true);
  return parsed.isValid() ? parsed : null;
};

export const formatCampaignDate = (value) => {
  if (!value?.isValid?.()) {
    return "";
  }

  return value.format(CAMPAIGN_DATE_FORMAT);
};

import { apiClient } from "../api/client";
import { endpoints } from "../api/endpoints";
import { buildSearchDTO, createSearchCriterion } from "../api/search";
import { fileService } from "../file/fileService";

const LEAD_STATUS_BY_LABEL = {
  All: null,
  "Un-allocated": "UNALLOCATED",
  Active: "ACTIVE",
  Converted: "CONVERTED",
  Void: "VOID",
  Inactive: "INACTIVE",
};

const LEAD_STATUS_LABEL_BY_API = {
  UNALLOCATED: "Un-allocated",
  ACTIVE: "Active",
  CONVERTED: "Converted",
  VOID: "Void",
  INACTIVE: "Inactive",
};

const formatLeadGeneratedDate = (value) => {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  const pad = (part) => String(part).padStart(2, "0");
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

export const toLeadStatusApiValue = (statusLabel) => {
  if (!statusLabel || statusLabel === "All") {
    return null;
  }

  if (LEAD_STATUS_BY_LABEL[statusLabel] !== undefined) {
    return LEAD_STATUS_BY_LABEL[statusLabel];
  }

  const normalized = String(statusLabel).toUpperCase().replace(/-/g, "");
  if (normalized === "UNALLOCATED") {
    return "UNALLOCATED";
  }

  return LEAD_STATUS_LABEL_BY_API[statusLabel] ? statusLabel : normalized;
};

const mapCampaignLeadRow = (lead) => ({
  id: lead.id,
  campaignId: lead.campaignId ?? null,
  contactNumber: lead.phoneNumber ?? "",
  customerName: lead.customerName ?? "",
  address: lead.address ?? "",
  emailId: lead.email ?? "",
  product: lead.product ?? "",
  leadsGeneratedBy: lead.leadsGeneratedByName ?? lead.leadsGeneratedBy ?? "",
  generatedDate: formatLeadGeneratedDate(lead.generatedDate),
  // Backend does not expose an assigned-date field on this endpoint yet
  // (tracked in campaign_leads.assigned_at but not selected by
  // CampaignLeadListEntity) — maps automatically once it's added.
  assignedDate: lead.assignedDate ? formatLeadGeneratedDate(lead.assignedDate) : "",
  campaignName: lead.campaignName ?? "",
  campaignStatus: LEAD_STATUS_LABEL_BY_API[lead.leadStatus] ?? lead.leadStatus ?? "",
  subStatus: lead.substatus ?? "",
  branch: lead.branch ?? "",
  assignedList: lead.assignedEmployeeName ?? "",
  showIndicator: false,
});

const buildCampaignLeadCriteria = ({ search, product, leadStatus, employeeId } = {}) => {
  const criteria = [];
  const apiLeadStatus = toLeadStatusApiValue(leadStatus);
  const trimmedSearch = search?.trim();
  const trimmedProduct = product?.trim();

  if (employeeId != null && employeeId !== "") {
    criteria.push(createSearchCriterion("employeeId", "EQUAL", employeeId));
  }

  if (apiLeadStatus) {
    criteria.push(createSearchCriterion("leadStatus", "EQUAL", apiLeadStatus));
  }

  if (trimmedSearch) {
    criteria.push(createSearchCriterion("phoneNumber", "CONTAINS", trimmedSearch));
  }

  if (trimmedProduct && trimmedProduct !== "Product") {
    criteria.push(createSearchCriterion("product", "EQUAL", trimmedProduct));
  }

  return criteria;
};

// Production: backend expects campaign metadata as a JSON multipart part.
const buildCampaignFormData = (campaign, file) => {
  const formData = new FormData();
  const payload = toCampaignPayload(campaign);

  const campaignBlob = new Blob([JSON.stringify(payload)], {
    type: "application/json",
  });
  formData.append("campaign", campaignBlob);

  if (file) {
    formData.append("file", file);
  }

  return formData;
};

const toCampaignPayload = ({ name, category, priority, campaignDate, logoUrl }) => {
  const payload = {
    name: name.trim(),
    category: category.trim(),
    priority,
    campaignDate,
  };

  const trimmedLogoUrl = logoUrl?.trim();
  if (trimmedLogoUrl) {
    payload.logoUrl = trimmedLogoUrl;
  }

  return payload;
};

const uploadCampaignLogo = async (campaignId, logoFile) => {
  const upload = await fileService.uploadFile(String(campaignId), "logo", logoFile);
  return upload.fileUrl;
};

const postCampaignUpdate = async (campaignId, campaign, leadFile) => {
  const response = await apiClient(endpoints.campaignUpdate(campaignId), {
    method: "POST",
    body: buildCampaignFormData(campaign, leadFile),
  });
  return response.data;
};

const formatCount = (value) => String(value ?? 0);

const mapLeadStatsToTableRow = (stats, meta) => ({
  campaignId: stats.campaignId,
  name: stats.campaignName,
  meta,
  all: formatCount(stats.totalLeads),
  unAllocated: formatCount(stats.leadsByStatus?.UNALLOCATED),
  active: formatCount(stats.leadsByStatus?.ACTIVE),
  converted: formatCount(stats.leadsByStatus?.CONVERTED),
  void: formatCount(stats.leadsByStatus?.VOID),
  inactive: formatCount(stats.leadsByStatus?.INACTIVE),
});

export const campaignService = {
  async getCampaign(campaignId) {
    // Modal / form screens already show their own Loading UI — skip global page loader.
    const response = await apiClient(endpoints.campaignById(campaignId), {
      showLoader: false,
    });
    return response.data;
  },

  async createCampaign(campaign, leadFile, logoFile) {
    let campaignPayload = campaign;

    if (logoFile) {
      const tempEntityId = crypto.randomUUID();
      const logoUrl = await uploadCampaignLogo(tempEntityId, logoFile);
      campaignPayload = { ...campaign, logoUrl };
    }

    const response = await apiClient(endpoints.campaignCreate, {
      method: "POST",
      body: buildCampaignFormData(campaignPayload, leadFile),
    });

    return response.data;
  },

  async updateCampaign(campaignId, campaign, leadFile, logoFile) {
    let campaignPayload = campaign;

    if (logoFile) {
      const logoUrl = await uploadCampaignLogo(campaignId, logoFile);
      campaignPayload = { ...campaign, logoUrl };
    }

    return postCampaignUpdate(campaignId, campaignPayload, leadFile);
  },

  async importLeads(campaignId, file) {
    const formData = new FormData();
    formData.append("file", file);

    const response = await apiClient(endpoints.campaignLeadImport(campaignId), {
      method: "POST",
      body: formData,
    });

    return response.data;
  },

  async resolveCampaignIdByName(campaignName) {
    const response = await apiClient(endpoints.campaignLeadStatsAll);
    const match = response.data?.campaigns?.find(
      (campaign) => campaign.campaignName === campaignName,
    );
    return match?.campaignId ?? null;
  },

  async getDashboardStats({ campaignId, startDate, endDate } = {}) {
    const params = new URLSearchParams();

    if (campaignId) {
      params.set("campaignId", String(campaignId));
    }
    if (startDate) {
      params.set("startDate", startDate);
    }
    if (endDate) {
      params.set("endDate", endDate);
    }

    const query = params.toString();
    const url = query
      ? `${endpoints.campaignLeadStatsAll}?${query}`
      : endpoints.campaignLeadStatsAll;

    const response = await apiClient(url);
    return response.data;
  },

  async getDashboardList({ campaignId, leadStatus, startDate, endDate, page = 0, size = 10 } = {}) {
    const params = new URLSearchParams();

    if (campaignId) {
      params.set("campaignId", String(campaignId));
    }
    if (leadStatus && leadStatus !== "All") {
      params.set("leadStatus", leadStatus.toUpperCase().replace("-", ""));
    }
    if (startDate) {
      params.set("startDate", startDate);
    }
    if (endDate) {
      params.set("endDate", endDate);
    }
    params.set("page", String(page));
    params.set("size", String(size));

    const query = params.toString();
    const url = query
      ? `${endpoints.dashboardList}?${query}`
      : endpoints.dashboardList;

    const response = await apiClient(url);
    return response.data;
  },

  async getCampaignList() {
    const response = await apiClient(endpoints.campaignLeadStatsAll);
    const campaignStats = response.data?.campaigns ?? [];

    const rows = await Promise.all(
      campaignStats.map(async (stats) => {
        try {
          const detailResponse = await apiClient(endpoints.campaignById(stats.campaignId));
          const detail = detailResponse.data;
          const meta = `${detail.campaignDate}, ${detail.category}`;
          return mapLeadStatsToTableRow(stats, meta);
        }
        catch {
          return mapLeadStatsToTableRow(stats, "—");
        }
      }),
    );

    return rows;
  },

  async getAllCampaigns({ showLoader = true } = {}) {
    const response = await apiClient(endpoints.campaigns, { showLoader });
    const campaigns = response.data ?? response ?? [];
    return Array.isArray(campaigns) ? campaigns : [];
  },

  async getLeadsByEmployee(employeeId, { page = 0, size = 25 } = {}) {
    if (employeeId == null || employeeId === "") {
      return { rows: [], total: 0 };
    }

    // campaignId 0 tells the backend to skip the campaign filter and search
    // leads across all campaigns using the employeeId criterion instead.
    return this.getCampaignLeads(0, {
      page,
      size,
      employeeId,
      showLoader: false,
    });
  },

  async getCampaignLeads(campaignId, { page = 0, size = 10, search = "", product, leadStatus, employeeId, showLoader = true } = {}) {
    const response = await apiClient(endpoints.campaignLeadsList(campaignId), {
      method: "POST",
      showLoader,
      body: JSON.stringify(
        buildSearchDTO({
          page,
          size,
          criteria: buildCampaignLeadCriteria({ search, product, leadStatus, employeeId }),
        }),
      ),
    });

    const pageData = response.data ?? {};
    return {
      rows: (pageData.data ?? []).map(mapCampaignLeadRow),
      total: pageData.totalNoOfData ?? 0,
    };
  },

  async assignLeads(campaignId, { employeeIds, leadIds, isReassign }) {
    const response = await apiClient(endpoints.campaignAssignment(campaignId), {
      method: "POST",
      body: JSON.stringify({
        employeeIds,
        leadIds,
        isReassign,
      }),
    });

    return response.data ?? [];
  },

  async updateLeadStatus(payload) {
    const { campaignId, fromStatus, toStatus, leadId, employeeId } = payload;
    const body = { campaignId, toStatus };
    if (fromStatus) body.fromStatus = fromStatus;
    if (leadId) body.leadId = leadId;
    if (employeeId) body.employeeId = employeeId;

    const response = await apiClient(endpoints.campaignLeadStatus(campaignId), {
      method: "POST",
      body: JSON.stringify(body),
    });

    return response.data;
  },
};

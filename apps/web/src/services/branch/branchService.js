import { apiClient } from "../api/client";
import { endpoints } from "../api/endpoints";
import { createSearchCriterion } from "../api/search";
import { fileService } from "../file/fileService";

const buildBranchListPayload = ({ page = 0, size = 10, startDate, endDate, search } = {}) => {
  const criteria = [];
  const trimmedSearch = search?.trim();

  if (trimmedSearch) {
    criteria.push(createSearchCriterion("operationalName", "CONTAINS", trimmedSearch));
  }

  if (startDate) {
    criteria.push(createSearchCriterion("createdOn", "DATE_GREATER_THAN_EQUAL", startDate));
  }

  if (endDate) {
    criteria.push(createSearchCriterion("createdOn", "DATE_LESS_THAN_EQUAL", endDate));
  }

  return {
    searchCriteriaList: criteria,
    dataOption: "all",
    pagination: {
      pageNumber: page,
      pageSize: 0,
      sortBy: "",
      sortMode: "",
      recordsPerPage: size,
      status: "ON",
    },
  };
};

export const BRANCH_FILE_TYPES = {
  seExp: "seExp",
  labourExp: "labourExp",
  rentalExp: "rentalExp",
  othDoc: "othDoc",
};

const emptyToNull = (value) => {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value === "string" && value.trim() === "") {
    return null;
  }

  return value;
};

const toInstant = (value) => {
  const normalized = emptyToNull(value);
  if (!normalized) {
    return null;
  }

  if (typeof normalized === "string" && /^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    return `${normalized}T00:00:00.000Z`;
  }

  return normalized;
};

const formatBranchCreatedDate = (value) => {
  if (!value) {
    return "";
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
};

const toDateInputValue = (value) => {
  if (!value) {
    return "";
  }

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const mapBranchConfigToForm = (branch = {}) => ({
  id: branch.id ?? null,
  companyBranchId: branch.companyBranchId ?? "",
  companySubZoneCode: branch.companySubZoneCode ?? "",
  operationalName: branch.operationalName ?? "",
  phoneNumberOperational: branch.phoneNumberOperational ?? "",
  phoneNumberCustomer: branch.phoneNumberCustomer ?? "",
  companyBranchCity: branch.companyBranchCity ?? "",
  companyBranchAddress: branch.companyBranchAddress ?? "",
  seDocExpDate: toDateInputValue(branch.seDocExpDate),
  seDocExpName: branch.seDocExpName ?? "",
  seDocExpPath: branch.seDocExpPath ?? "",
  laborDocExpDate: toDateInputValue(branch.laborDocExpDate),
  laborDocExpName: branch.laborDocExpName ?? "",
  laborDocExpPath: branch.laborDocExpPath ?? "",
  rentalDocExpDate: toDateInputValue(branch.rentalDocExpDate),
  rentalDocExpName: branch.rentalDocExpName ?? "",
  rentalDocExpPath: branch.rentalDocExpPath ?? "",
  othDocName: branch.othDocName ?? "",
  othDocPath: branch.othDocPath ?? "",
  branchHierarchySubZone: branch.branchHierarchySubZone ?? "",
  aroCity: branch.aroCity ?? "",
  aroBranchName: branch.aroBranchName ?? "",
  aroAddress: branch.aroAddress ?? "",
  droCity: branch.droCity ?? "",
  droBranchName: branch.droBranchName ?? "",
  droAddress: branch.droAddress ?? "",
  state: branch.state ?? "",
  zone: branch.zone ?? "",
  subZone: branch.subZone ?? "",
  nation: branch.nation ?? "",
});

const mapBranchRow = (branch) => ({
  id: branch.id,
  branchCode: branch.operationalName ?? "",
  branchName: branch.companyBranchCity ?? "",
  aro: branch.aroBranchName ?? "",
  createdDate: formatBranchCreatedDate(branch.createdOn),
  cluster: branch.subZone ?? "",
  zone: branch.zone ?? "",
  state: branch.state ?? "",
});

const buildBranchConfigRequest = (branch = {}) => ({
  id: branch.id ?? null,
  companyBranchId: emptyToNull(branch.companyBranchId),
  companySubZoneCode: emptyToNull(branch.companySubZoneCode),
  operationalName: emptyToNull(branch.operationalName),
  phoneNumberOperational: emptyToNull(branch.phoneNumberOperational),
  phoneNumberCustomer: emptyToNull(branch.phoneNumberCustomer),
  companyBranchCity: emptyToNull(branch.companyBranchCity),
  companyBranchAddress: emptyToNull(branch.companyBranchAddress),
  seDocExpDate: toInstant(branch.seDocExpDate),
  seDocExpName: emptyToNull(branch.seDocExpName),
  seDocExpPath: emptyToNull(branch.seDocExpPath),
  laborDocExpDate: toInstant(branch.laborDocExpDate),
  laborDocExpName: emptyToNull(branch.laborDocExpName),
  laborDocExpPath: emptyToNull(branch.laborDocExpPath),
  rentalDocExpDate: toInstant(branch.rentalDocExpDate),
  rentalDocExpName: emptyToNull(branch.rentalDocExpName),
  rentalDocExpPath: emptyToNull(branch.rentalDocExpPath),
  othDocName: emptyToNull(branch.othDocName),
  othDocPath: emptyToNull(branch.othDocPath),
  branchHierarchySubZone: emptyToNull(branch.branchHierarchySubZone),
  aroCity: emptyToNull(branch.aroCity),
  aroBranchName: emptyToNull(branch.aroBranchName),
  aroAddress: emptyToNull(branch.aroAddress),
  droCity: emptyToNull(branch.droCity),
  droBranchName: emptyToNull(branch.droBranchName),
  droAddress: emptyToNull(branch.droAddress),
  state: emptyToNull(branch.state),
  zone: emptyToNull(branch.zone),
  subZone: emptyToNull(branch.subZone),
  nation: emptyToNull(branch.nation),
});

export const branchService = {
  async getZoneBranchList() {
    const response = await apiClient(endpoints.zoneBranchList, { showLoader: false });
    const rows = Array.isArray(response) ? response : response?.data ?? [];

    return rows.map((row) => ({
      id: row.branchId,
      name: row.branchName ?? "",
      zoneId: row.zoneId,
      zoneName: row.zoneName ?? "",
    }));
  },

  async getBranches({ page = 0, size = 10, startDate, endDate, search } = {}) {
    const response = await apiClient(endpoints.branchesList, {
      method: "POST",
      body: JSON.stringify(buildBranchListPayload({ page, size, startDate, endDate, search })),
    });

    const pageData = response.data ?? {};
    return {
      rows: (pageData.data ?? []).map(mapBranchRow),
      total: pageData.totalNoOfData ?? 0,
    };
  },

  async getBranchById(id) {
    const response = await apiClient(endpoints.companyBranchConfigById(id));
    return mapBranchConfigToForm(response.data ?? {});
  },

  async saveBranch(branch) {
    const response = await apiClient(endpoints.companyBranchConfigs, {
      method: "POST",
      body: JSON.stringify(buildBranchConfigRequest(branch)),
    });

    return response.data ?? null;
  },

  async uploadBranchFile(entityId, fileType, file) {
    if (!entityId) {
      throw new Error("Branch entity id is required for file upload.");
    }

    if (!fileType) {
      throw new Error("File type is required for file upload.");
    }

    if (!file) {
      throw new Error("File is required for upload.");
    }

    return fileService.uploadFile(String(entityId), fileType, file);
  },
};

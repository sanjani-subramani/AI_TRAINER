import { apiClient } from "../api/client";
import { endpoints } from "../api/endpoints";
import { fileService } from "../file/fileService";

const emptyToNull = (value) => {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value === "string" && value.trim() === "") {
    return null;
  }

  return value;
};

const buildCompanyConfigRequest = (config = {}) => ({
  companyId: emptyToNull(config.companyId),
  companyMemberId: emptyToNull(config.companyMemberId),
  companyName: emptyToNull(config.companyName),
  companyOperationName: emptyToNull(config.companyOperationName),
  companyType: emptyToNull(config.companyType),
  companyCity: emptyToNull(config.companyCity),
  companyAddress: emptyToNull(config.companyAddress),
  websiteAddress: emptyToNull(config.websiteAddress),
  companyLogoPath: emptyToNull(config.companyLogoPath),
  cinNumber: emptyToNull(config.cinNumber),
  mcaNumber: emptyToNull(config.mcaNumber),
  mcaPath: emptyToNull(config.mcaPath),
  panNumber: emptyToNull(config.panNumber),
  panPath: emptyToNull(config.panPath),
  gstNumber: emptyToNull(config.gstNumber),
  gstPath: emptyToNull(config.gstPath),
  tanNumber: emptyToNull(config.tanNumber),
  tanPath: emptyToNull(config.tanPath),
  seExpDate: emptyToNull(config.seExpDate),
  seExpPath: emptyToNull(config.seExpPath),
  labourExpDate: emptyToNull(config.labourExpDate),
  labourExpPath: emptyToNull(config.labourExpPath),
  rentalExpDate: emptyToNull(config.rentalExpDate),
  rentalExpPath: emptyToNull(config.rentalExpPath),
  othDocPath: emptyToNull(config.othDocPath),
  othDocPathName: emptyToNull(config.othDocPathName),
});

export const COMPANY_FILE_TYPES = {
  logo: "logo",
  mca: "mca",
  pan: "pan",
  gst: "gst",
  tan: "tan",
  seExp: "seExp",
  labourExp: "labourExp",
  rentalExp: "rentalExp",
  othDoc: "othDoc",
};

export const companyService = {
  async getCompanyOrgHierarchy() {
    const response = await apiClient(endpoints.companyOrgHierarchy);
    return response.data ?? null;
  },

  async getCompanyConfig() {
    const response = await apiClient(endpoints.companyConfigs);
    return response.data ?? null;
  },

  async saveCompanyConfig(config) {
    const payload = buildCompanyConfigRequest(config);

    if (!payload.companyId) {
      throw new Error("Company ID is required to save company configuration.");
    }

    const response = await apiClient(endpoints.companyConfigSave, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return response.data ?? null;
  },

  async uploadCompanyFile(entityId, fileType, file) {
    if (!entityId) {
      throw new Error("Company entity id is required for file upload.");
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

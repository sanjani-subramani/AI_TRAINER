import { apiClient } from "../api/client";
import { endpoints } from "../api/endpoints";

const buildQueryPath = (basePath, params) => {
  const searchParams = new URLSearchParams(params);
  return `${basePath}?${searchParams.toString()}`;
};

export const fileService = {
  async uploadFile(entityId, fileType, file) {
    const formData = new FormData();
    formData.append("file", file);

    const path = buildQueryPath(endpoints.fileUpload, {
      entityId: String(entityId),
      fileType,
    });

    const response = await apiClient(path, {
      method: "POST",
      body: formData,
    });

    return response.data;
  },

  async getSignedUrl(filePath) {
    const path = buildQueryPath(endpoints.fileSignedUrl, { filePath });
    // Secondary fetch (e.g. logo inside a modal) — skip global page loader.
    const response = await apiClient(path, { showLoader: false });
    return response.data;
  },
};

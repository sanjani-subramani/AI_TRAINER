import { fileService } from "../../../services/file/fileService";

/** Company document path fields, in display order. */
export const COMPANY_DOCUMENT_FIELDS = [
  { key: "mcaPath", label: "MCA Document" },
  { key: "panPath", label: "PAN Document" },
  { key: "gstPath", label: "GST Document" },
  { key: "tanPath", label: "TAN Document" },
  { key: "seExpPath", label: "SE Expiry Document" },
  { key: "labourExpPath", label: "Labour Expiry Document" },
  { key: "rentalExpPath", label: "Rental Expiry Document" },
  { key: "othDocPath", label: "Other Document" },
];

export const isUsableStoredPath = (path) => {
  if (path == null) {
    return false;
  }

  const value = String(path).trim();
  if (!value || value === "null" || value === "undefined") {
    return false;
  }

  const base = value.split("/").pop() || "";
  if (!base || base === "undefined" || /^null(\.|$)/i.test(base)) {
    return false;
  }

  return true;
};

const MIME_BY_EXTENSION = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  bmp: "image/bmp",
};

/** Best-effort MIME type from a stored path such as "pan/1/doc.webp". */
export const getMimeTypeFromPath = (path) => {
  const fileName = String(path || "").split("?")[0].split("/").pop() || "";
  const extension = fileName.includes(".") ? fileName.split(".").pop().toLowerCase() : "";
  return MIME_BY_EXTENSION[extension] || "";
};

/**
 * Resolve signed URLs for every stored company document.
 * Returns { [pathKey]: { previewUrl, mimeType } } for documents that resolved; failures are skipped.
 */
export const loadStoredDocumentPreviews = async (config = {}) => {
  const entries = await Promise.all(
    COMPANY_DOCUMENT_FIELDS.filter(({ key }) => isUsableStoredPath(config?.[key])).map(async ({ key }) => {
      const path = String(config[key]).trim();
      try {
        const previewUrl = await fileService.getSignedUrl(path);
        return previewUrl ? [key, { previewUrl, mimeType: getMimeTypeFromPath(path) }] : null;
      } catch {
        return null;
      }
    }),
  );

  return Object.fromEntries(entries.filter(Boolean));
};

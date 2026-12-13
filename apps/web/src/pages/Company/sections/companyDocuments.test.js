jest.mock("../../../services/file/fileService", () => ({
  fileService: { getSignedUrl: jest.fn() },
}));

import { fileService } from "../../../services/file/fileService";
import { getMimeTypeFromPath, isUsableStoredPath, loadStoredDocumentPreviews } from "./companyDocuments";

describe("companyDocuments", () => {
  afterEach(() => jest.clearAllMocks());

  it("detects unusable stored paths", () => {
    expect(isUsableStoredPath(null)).toBe(false);
    expect(isUsableStoredPath("null")).toBe(false);
    expect(isUsableStoredPath("pan/1/null.webp")).toBe(false);
    expect(isUsableStoredPath("pan/1/doc.webp")).toBe(true);
  });

  it("infers mime type from the path extension", () => {
    expect(getMimeTypeFromPath("pan/1/doc.webp")).toBe("image/webp");
    expect(getMimeTypeFromPath("gst/1/doc.PDF")).toBe("application/pdf");
    expect(getMimeTypeFromPath("x/1/noext")).toBe("");
  });

  it("resolves signed urls for stored documents and skips failures", async () => {
    fileService.getSignedUrl.mockImplementation(async (path) => {
      if (path.startsWith("gst")) throw new Error("not found");
      return `https://signed/${path}`;
    });

    const previews = await loadStoredDocumentPreviews({
      panPath: "pan/1/doc.webp",
      gstPath: "gst/1/doc.pdf",
      tanPath: "",
    });

    expect(previews).toEqual({
      panPath: { previewUrl: "https://signed/pan/1/doc.webp", mimeType: "image/webp" },
    });
    expect(fileService.getSignedUrl).toHaveBeenCalledTimes(2);
  });
});

import AddIcon from "@mui/icons-material/Add";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import { Box, Button, Stack, Typography } from "@mui/material";
import { useState } from "react";
import { AddOtherDocumentModal, DOCUMENT_TYPE_OPTIONS } from "./AddOtherDocumentModal";
import { fieldCellSx, fileUploadButtonSx } from "./entryFieldStyles";
import UploadFileButton from "./UploadFileButton";

const documentTypeLabel = (docType) =>
  DOCUMENT_TYPE_OPTIONS.find((option) => option.value === docType)?.label || docType;

const uploadFields = [
  { key: "profilePhoto", title: "Profile photo" },
  { key: "signature", title: "Signature" },
];

const normalizeError = (err) => {
  if (!err) return { isError: false, message: "" };
  if (typeof err === "string") return { isError: Boolean(err), message: err };
  if (typeof err === "object") return { isError: Boolean(err.isError), message: err.message || "" };
  return { isError: Boolean(err), message: "" };
};

export const UploadField = ({
  title,
  fileName,
  previewUrl,
  mimeType,
  accept = "image/*",
  onFileSelect,
  onFileDelete,
  onUploadError,
  error = null,
}) => {
  const { isError, message } = normalizeError(error);

  return (
    <Stack spacing={0.5} sx={{ width: "100%" }}>
      <UploadFileButton
        endIcon={<AttachFileIcon />}
        onFileSelect={onFileSelect}
        onFileDelete={onFileDelete}
        onError={onUploadError}
        fileName={fileName}
        previewUrl={previewUrl}
        mimeType={mimeType}
        accept={accept}
        iconError={isError}
        sx={fileUploadButtonSx}
      >
        {title}
      </UploadFileButton>
      <Stack direction="row" justifyContent="space-between" sx={{ px: 0.25 }}>
        <Typography
          variant="caption"
          sx={{ color: message ? "error.main" : "#727E84", fontWeight: message ? 600 : 400 }}
          noWrap
        >
          {message || fileName || "No file uploaded"}
        </Typography>
        <Typography
          variant="caption"
          sx={{ color: message ? "error.main" : "#727E84", fontWeight: message ? 600 : 400 }}
        >
          Less than 5 mb
        </Typography>
      </Stack>
    </Stack>
  );
};

export const PersonalDocumentUploadsSection = ({
  uploadedFiles = {},
  onFileSelect,
  onFileDelete,
  onUploadError,
  otherDocuments = {},
  onOtherDocumentSave,
  onOtherDocumentDelete,
  errors = {},
}) => {
  const isControlled = typeof onFileSelect === "function";
  const [isAddDocumentOpen, setIsAddDocumentOpen] = useState(false);
  const addedDocumentTypes = Object.keys(otherDocuments);

  return (
    <>
      {uploadFields.map((field) => (
        <Box key={field.title} sx={fieldCellSx}>
          <UploadField
            title={field.title}
            fileName={uploadedFiles[field.key]?.fileName}
            previewUrl={uploadedFiles[field.key]?.previewUrl || uploadedFiles[field.key]?.fileUrl}
            mimeType={uploadedFiles[field.key]?.mimeType}
            accept="image/*"
            onFileSelect={isControlled ? (file) => onFileSelect(field.key, file) : undefined}
            onFileDelete={onFileDelete ? () => onFileDelete(field.key) : undefined}
            onUploadError={onUploadError ? (err) => onUploadError(field.key, err) : undefined}
            error={errors[field.key]}
          />
        </Box>
      ))}
      {addedDocumentTypes.map((docType) => (
        <Box key={docType} sx={fieldCellSx}>
          <UploadField
            title={documentTypeLabel(docType)}
            fileName={otherDocuments[docType]?.fileName}
            previewUrl={otherDocuments[docType]?.previewUrl || otherDocuments[docType]?.fileUrl}
            mimeType={otherDocuments[docType]?.mimeType}
            accept="image/*,.pdf,.doc,.docx"
            onFileSelect={(file) => onOtherDocumentSave?.(docType, file)}
            onFileDelete={() => onOtherDocumentDelete?.(docType)}
            onUploadError={onUploadError ? (err) => onUploadError(docType, err) : undefined}
            error={errors[docType]}
          />
        </Box>
      ))}
      {addedDocumentTypes.length === 0 ? (
        <Box sx={{ ...fieldCellSx, alignSelf: "center" }}>
          <Button
            variant="outlined"
            endIcon={<AddIcon />}
            aria-label="Add Other document"
            onClick={() => setIsAddDocumentOpen(true)}
            sx={{
              border: "none",
              bgcolor: "#F7F9FC",
              color: "#222B45",
              height: 53,
              width: "100%",
              justifyContent: "space-between",
              fontWeight: 400,
              textTransform: "none",
              "&:hover": {
                border: "none",
                bgcolor: "#F7F9FC",
              },
            }}
          >
            Add Other document
          </Button>
        </Box>
      ) : null}
      <AddOtherDocumentModal
        open={isAddDocumentOpen}
        usedTypes={addedDocumentTypes}
        onClose={() => setIsAddDocumentOpen(false)}
        onSave={(docType, file) => {
          onOtherDocumentSave?.(docType, file);
          setIsAddDocumentOpen(false);
        }}
      />
    </>
  );
};

export default PersonalDocumentUploadsSection;

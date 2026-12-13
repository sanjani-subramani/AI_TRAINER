import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AddIcon from "@mui/icons-material/Add";
import FileUploadIcon from "@mui/icons-material/FileUpload";
import {
  Alert,
  Box,
  Button,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs from "dayjs";
import { pageBreadcrumbBackHandler } from "../../../components/shared/PageBreadcrumb/pageBreadcrumbBackHandler";
import { BRANCH_FILE_TYPES, branchService } from "../../../services/branch/branchService";
import { fileService } from "../../../services/file/fileService";
import { ROUTES } from "../../../utils/constants";
import {
  entryFieldSx,
  entryGridSx,
  fieldCellSx,
  fileUploadButtonSx,
  iconUploadButtonSx,
} from "../../Employee/PersonalInfo/entryFieldStyles";
import UploadFileButton from "../../Employee/PersonalInfo/UploadFileButton";

const EMPTY_FORM = {
  id: null,
  companyBranchId: "",
  companySubZoneCode: "",
  operationalName: "",
  phoneNumberOperational: "",
  phoneNumberCustomer: "",
  companyBranchCity: "",
  companyBranchAddress: "",
  seDocExpDate: "",
  seDocExpPath: "",
  seDocExpName: "",
  laborDocExpDate: "",
  laborDocExpPath: "",
  laborDocExpName: "",
  rentalDocExpDate: "",
  rentalDocExpPath: "",
  rentalDocExpName: "",
  othDocPath: "",
  othDocName: "",
  branchHierarchySubZone: "",
  aroCity: "",
  aroBranchName: "",
  aroAddress: "",
  droCity: "",
  droBranchName: "",
  droAddress: "",
  state: "",
  zone: "",
  subZone: "",
  nation: "",
};

const DOCUMENT_UPLOADS = [
  { key: "seDocExpPath", nameKey: "seDocExpName", fileType: BRANCH_FILE_TYPES.seExp },
  { key: "laborDocExpPath", nameKey: "laborDocExpName", fileType: BRANCH_FILE_TYPES.labourExp },
  { key: "rentalDocExpPath", nameKey: "rentalDocExpName", fileType: BRANCH_FILE_TYPES.rentalExp },
  { key: "othDocPath", nameKey: "othDocName", fileType: BRANCH_FILE_TYPES.othDoc },
];

const getStoredFileName = (path) => (path ? String(path).split("/").pop() || "" : "");

const getFileCaption = (path, localFile) => {
  if (localFile?.name) {
    return `${localFile.name} uploaded`;
  }

  if (path) {
    const storedName = String(path).split("/").pop();
    if (storedName) {
      return `${storedName} uploaded`;
    }
  }

  return "No file uploaded";
};

const BranchCreationSection = () => {
  const navigate = useNavigate();
  const { id: branchId } = useParams();
  const isEdit = Boolean(branchId);
  const [form, setForm] = useState(EMPTY_FORM);
  const [documentFiles, setDocumentFiles] = useState({});
  const [documentPreviews, setDocumentPreviews] = useState({});
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(isEdit);
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [uploadErrors, setUploadErrors] = useState({});

  const loadBranch = useCallback(async () => {
    if (!branchId) {
      setForm(EMPTY_FORM);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage("");
    try {
      const branch = await branchService.getBranchById(branchId);
      setForm(branch);
    } catch (loadError) {
      setErrorMessage(loadError?.message || "Failed to load branch.");
      setForm(EMPTY_FORM);
    } finally {
      setIsLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    loadBranch();
  }, [loadBranch]);

  const handleBack = useCallback(() => {
    if (isEdit && branchId) {
      navigate(`/branch-view/${branchId}`);
      return;
    }

    navigate(ROUTES.branchList);
  }, [branchId, isEdit, navigate]);

  useEffect(() => {
    pageBreadcrumbBackHandler.set(handleBack);
    return () => pageBreadcrumbBackHandler.clear();
  }, [handleBack]);

  const handleFieldChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setErrorMessage("");
  };

  const handlePhoneChange = (field) => (event) => {
    const digitsOnly = event.target.value.replace(/\D/g, "").slice(0, 10);
    setForm((prev) => ({ ...prev, [field]: digitsOnly }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setErrorMessage("");
  };

  const handleDateFieldChange = (field) => (newValue) => {
    setForm((prev) => ({
      ...prev,
      [field]: newValue && newValue.isValid() ? newValue.format("YYYY-MM-DD") : "",
    }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setErrorMessage("");
  };

  const handleDocumentChange = (field) => (file) => {
    if (!file) {
      return;
    }

    const sizeInMb = file.size / 1024 / 1024;
    if (sizeInMb > 5) {
      setUploadErrors((prev) => ({
        ...prev,
        [field]: "File size exceeds 5MB limit",
      }));
      return;
    }

    setUploadErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setDocumentFiles((prev) => ({ ...prev, [field]: file }));
    setDocumentPreviews((prev) => ({
      ...prev,
      [field]: { previewUrl: URL.createObjectURL(file), mimeType: file.type },
    }));
  };

  const handleUploadError = (fieldKey, message) => {
    setUploadErrors((prev) => ({
      ...prev,
      [fieldKey]: message || "File size exceeds 5MB limit",
    }));
  };

  const handleOpenStoredFile = async (filePath) => {
    if (!filePath) {
      return;
    }

    try {
      const signedUrl = await fileService.getSignedUrl(filePath);
      if (signedUrl) {
        window.open(signedUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      setErrorMessage("Failed to open file.");
    }
  };

  const handleSave = async () => {
    setErrorMessage("");

    const newErrors = {};

    // 1. Required fields: if empty, highlight in red only, no helper text
    if (!form.operationalName?.trim()) {
      newErrors.operationalName = { isError: true, message: "" };
    }
    if (!form.companyBranchCity?.trim()) {
      newErrors.companyBranchCity = { isError: true, message: "" };
    }
    if (!form.companyBranchAddress?.trim()) {
      newErrors.companyBranchAddress = { isError: true, message: "" };
    }

    // 2. Phone numbers: required & format validation
    if (!form.phoneNumberOperational?.trim()) {
      newErrors.phoneNumberOperational = { isError: true, message: "" };
    } else if (form.phoneNumberOperational.trim().length !== 10) {
      newErrors.phoneNumberOperational = { isError: true, message: "Must be a 10-digit phone number" };
    }

    if (!form.phoneNumberCustomer?.trim()) {
      newErrors.phoneNumberCustomer = { isError: true, message: "" };
    } else if (form.phoneNumberCustomer.trim().length !== 10) {
      newErrors.phoneNumberCustomer = { isError: true, message: "Must be a 10-digit phone number" };
    }

    // 3. Expiry dates: required
    if (!form.seDocExpDate?.trim()) {
      newErrors.seDocExpDate = { isError: true, message: "" };
    }
    if (!form.laborDocExpDate?.trim()) {
      newErrors.laborDocExpDate = { isError: true, message: "" };
    }
    if (!form.rentalDocExpDate?.trim()) {
      newErrors.rentalDocExpDate = { isError: true, message: "" };
    }

    // 4. Expiry documents: required
    if (!documentFiles.seDocExpPath && !form.seDocExpPath?.trim()) {
      newErrors.seDocExpPath = { isError: true, message: "Document is required" };
    }
    if (!documentFiles.laborDocExpPath && !form.laborDocExpPath?.trim()) {
      newErrors.laborDocExpPath = { isError: true, message: "Document is required" };
    }
    if (!documentFiles.rentalDocExpPath && !form.rentalDocExpPath?.trim()) {
      newErrors.rentalDocExpPath = { isError: true, message: "Document is required" };
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    setIsSaving(true);
    try {
      const entityId = form.id || crypto.randomUUID();
      const nextForm = { ...form };

      let hasUploads = false;
      for (const doc of DOCUMENT_UPLOADS) {
        const selectedFile = documentFiles[doc.key];
        if (!selectedFile) {
          continue;
        }

        const upload = await branchService.uploadBranchFile(entityId, doc.fileType, selectedFile);
        nextForm[doc.key] = upload?.fileUrl || nextForm[doc.key];
        nextForm[doc.nameKey] = selectedFile.name;
        hasUploads = true;
      }

      const saved = await branchService.saveBranch(nextForm);

      if (saved?.id) {
        navigate(`/branch-view/${saved.id}`);
      }
    } catch (error) {
      if (error.code === "BRANCH_ALREADY_EXISTS" || error.status === 409) {
        setFieldErrors((prev) => ({
          ...prev,
          operationalName: { isError: true, message: error.message || "Branch already exists" },
        }));
      } else {
        setErrorMessage(error?.message || "Failed to save branch.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const renderFieldWithUpload = ({ pathKey, ariaLabel, children }) => {
    const preview = documentPreviews[pathKey] || {};
    const fileName = documentFiles[pathKey]?.name || getStoredFileName(form[pathKey]);
    const canOpenStored = Boolean(form[pathKey]) && !documentFiles[pathKey];
    const isUploadErr = Boolean(uploadErrors[pathKey] || fieldErrors[pathKey]?.isError);
    const uploadErrMsg = uploadErrors[pathKey] || fieldErrors[pathKey]?.message;

    return (
      <Box sx={fieldCellSx}>
        <Box sx={{ display: "flex" }}>
          <Box sx={{ flex: "1 1 auto", minWidth: 0, mr: "10px" }}>{children}</Box>
          <Box sx={{ flex: "0 0 auto" }}>
            <UploadFileButton
              aria-label={fileName ? `${ariaLabel}: ${fileName}` : ariaLabel}
              title={uploadErrMsg || fileName || undefined}
              onFileSelect={handleDocumentChange(pathKey)}
              onError={(err) => handleUploadError(pathKey, err)}
              iconError={isUploadErr}
              previewUrl={preview.previewUrl}
              mimeType={preview.mimeType}
              sx={{
                ...iconUploadButtonSx,
                ...(isUploadErr ? { borderColor: "error.main", color: "error.main" } : {}),
              }}
            >
              <FileUploadIcon />
            </UploadFileButton>
          </Box>
        </Box>
        <Typography
          variant="caption"
          onClick={canOpenStored && !isUploadErr ? () => handleOpenStoredFile(form[pathKey]) : undefined}
          sx={{
            display: "block",
            mt: 0.5,
            color: isUploadErr ? "error.main" : canOpenStored ? "primary.main" : "#727E84",
            fontWeight: isUploadErr ? 600 : 400,
            cursor: canOpenStored && !isUploadErr ? "pointer" : "default",
            textDecoration: canOpenStored && !isUploadErr ? "underline" : "none",
          }}
        >
          {uploadErrMsg || getFileCaption(form[pathKey], documentFiles[pathKey])}
        </Typography>
      </Box>
    );
  };

  return (
    <Box
      component="section"
      sx={{
        width: "100%",
        position: "relative",
        bgcolor: "background.default",
      }}
    >
      <Box sx={{ px: { xs: 2, md: 3 }, pt: 2, pb: 3 }}>
        <Paper
          elevation={0}
          sx={{
            borderRadius: 3,
            border: 1,
            borderColor: "#f1f1f1",
            bgcolor: "common.white",
            overflow: "hidden",
          }}
        >
          <Stack spacing={2.5} sx={{ p: 2.5 }}>
            {errorMessage ? <Alert severity="error">{errorMessage}</Alert> : null}

            {isLoading ? (
              <Typography variant="body2" color="text.secondary">
                Loading branch information...
              </Typography>
            ) : (
              <>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {isEdit ? "Edit branch information" : "Branch information"}
                </Typography>
                <Divider />

                <LocalizationProvider dateAdapter={AdapterDayjs}>
                <Box sx={entryGridSx}>
                  <Box sx={fieldCellSx}>
                    <TextField
                      fullWidth
                      label="Operational name / code"
                      value={form.operationalName}
                      onChange={handleFieldChange("operationalName")}
                      error={Boolean(fieldErrors.operationalName?.isError)}
                      helperText={fieldErrors.operationalName?.message || undefined}
                      sx={entryFieldSx}
                    />
                  </Box>
                  <Box sx={fieldCellSx}>
                    <TextField
                      fullWidth
                      label="Phone number operational"
                      value={form.phoneNumberOperational}
                      onChange={handlePhoneChange("phoneNumberOperational")}
                      error={Boolean(fieldErrors.phoneNumberOperational?.isError)}
                      helperText={fieldErrors.phoneNumberOperational?.message || undefined}
                      inputProps={{ maxLength: 10, inputMode: "numeric" }}
                      sx={entryFieldSx}
                    />
                  </Box>
                  <Box sx={fieldCellSx}>
                    <TextField
                      fullWidth
                      label="Phone number customer"
                      value={form.phoneNumberCustomer}
                      onChange={handlePhoneChange("phoneNumberCustomer")}
                      error={Boolean(fieldErrors.phoneNumberCustomer?.isError)}
                      helperText={fieldErrors.phoneNumberCustomer?.message || undefined}
                      inputProps={{ maxLength: 10, inputMode: "numeric" }}
                      sx={entryFieldSx}
                    />
                  </Box>
                  <Box sx={fieldCellSx}>
                    <TextField
                      fullWidth
                      label="Branch name / city"
                      value={form.companyBranchCity}
                      onChange={handleFieldChange("companyBranchCity")}
                      error={Boolean(fieldErrors.companyBranchCity?.isError)}
                      helperText={fieldErrors.companyBranchCity?.message || undefined}
                      sx={entryFieldSx}
                    />
                  </Box>
                  <Box sx={{ ...fieldCellSx, gridColumn: { md: "span 2" } }}>
                    <TextField
                      fullWidth
                      label="Address"
                      value={form.companyBranchAddress}
                      onChange={handleFieldChange("companyBranchAddress")}
                      error={Boolean(fieldErrors.companyBranchAddress?.isError)}
                      helperText={fieldErrors.companyBranchAddress?.message || undefined}
                      sx={entryFieldSx}
                    />
                  </Box>

                  {renderFieldWithUpload({
                    pathKey: "seDocExpPath",
                    ariaLabel: "Upload SE Expiry Document",
                    children: (
                      <DatePicker
                        label="SE expiry date"
                        format="DD/MM/YYYY"
                        value={form.seDocExpDate ? dayjs(form.seDocExpDate) : null}
                        onChange={handleDateFieldChange("seDocExpDate")}
                        slotProps={{
                          textField: {
                            fullWidth: true,
                            sx: entryFieldSx,
                            error: Boolean(fieldErrors.seDocExpDate?.isError),
                            helperText: fieldErrors.seDocExpDate?.message || undefined,
                          },
                        }}
                      />
                    ),
                  })}
                  {renderFieldWithUpload({
                    pathKey: "laborDocExpPath",
                    ariaLabel: "Upload Labour Expiry Document",
                    children: (
                      <DatePicker
                        label="Labour expiry date"
                        format="DD/MM/YYYY"
                        value={form.laborDocExpDate ? dayjs(form.laborDocExpDate) : null}
                        onChange={handleDateFieldChange("laborDocExpDate")}
                        slotProps={{
                          textField: {
                            fullWidth: true,
                            sx: entryFieldSx,
                            error: Boolean(fieldErrors.laborDocExpDate?.isError),
                            helperText: fieldErrors.laborDocExpDate?.message || undefined,
                          },
                        }}
                      />
                    ),
                  })}
                  {renderFieldWithUpload({
                    pathKey: "rentalDocExpPath",
                    ariaLabel: "Upload Rental Expiry Document",
                    children: (
                      <DatePicker
                        label="Rental expiry date"
                        format="DD/MM/YYYY"
                        value={form.rentalDocExpDate ? dayjs(form.rentalDocExpDate) : null}
                        onChange={handleDateFieldChange("rentalDocExpDate")}
                        slotProps={{
                          textField: {
                            fullWidth: true,
                            sx: entryFieldSx,
                            error: Boolean(fieldErrors.rentalDocExpDate?.isError),
                            helperText: fieldErrors.rentalDocExpDate?.message || undefined,
                          },
                        }}
                      />
                    ),
                  })}

                  <Box sx={fieldCellSx}>
                    <Stack spacing={0.5} sx={{ width: "100%" }}>
                      <UploadFileButton
                        endIcon={<AddIcon />}
                        onFileSelect={handleDocumentChange("othDocPath")}
                        onError={(err) => handleUploadError("othDocPath", err)}
                        iconError={Boolean(uploadErrors.othDocPath)}
                        previewUrl={documentPreviews.othDocPath?.previewUrl}
                        mimeType={documentPreviews.othDocPath?.mimeType}
                        sx={fileUploadButtonSx}
                      >
                        Add other Doc
                      </UploadFileButton>
                      <Typography
                        variant="caption"
                        onClick={
                          form.othDocPath && !documentFiles.othDocPath && !uploadErrors.othDocPath
                            ? () => handleOpenStoredFile(form.othDocPath)
                            : undefined
                        }
                        sx={{
                          display: "block",
                          color:
                            uploadErrors.othDocPath
                              ? "error.main"
                              : form.othDocPath && !documentFiles.othDocPath
                              ? "primary.main"
                              : "#727E84",
                          fontWeight: uploadErrors.othDocPath ? 600 : 400,
                          cursor: form.othDocPath && !documentFiles.othDocPath && !uploadErrors.othDocPath ? "pointer" : "default",
                          textDecoration:
                            form.othDocPath && !documentFiles.othDocPath && !uploadErrors.othDocPath ? "underline" : "none",
                        }}
                      >
                        {uploadErrors.othDocPath || getFileCaption(form.othDocName || form.othDocPath, documentFiles.othDocPath)}
                      </Typography>
                    </Stack>
                  </Box>
                </Box>
                </LocalizationProvider>

                <Divider />
                <Stack direction="row" spacing={2} justifyContent="flex-end">
                  <Button
                    variant="outlined"
                    onClick={handleBack}
                    disabled={isSaving}
                    sx={{ textTransform: "none" }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="contained"
                    onClick={handleSave}
                    disabled={isSaving}
                    sx={{
                      textTransform: "none",
                      bgcolor: "brand.main",
                      "&:hover": { bgcolor: "brand.main" },
                    }}
                  >
                    {isSaving ? "Saving..." : "Save"}
                  </Button>
                </Stack>
              </>
            )}
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
};

export default BranchCreationSection;

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AddIcon from "@mui/icons-material/Add";
import AttachFileIcon from "@mui/icons-material/AttachFile";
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
import {
  COMPANY_FILE_TYPES,
  companyService,
} from "../../../services/company/companyService";
import { fileService } from "../../../services/file/fileService";
import { companyStore } from "../../../stores/companyStore";
import { CAMPAIGN_LOGO_FILE_EXTENSIONS, ROUTES } from "../../../utils/constants";
import {
  entryFieldSx,
  entryGridSx,
  fieldCellSx,
  fileUploadButtonSx,
  iconUploadButtonSx,
} from "../../Employee/PersonalInfo/entryFieldStyles";
import UploadFileButton from "../../Employee/PersonalInfo/UploadFileButton";
import { isUsableStoredPath, loadStoredDocumentPreviews } from "./companyDocuments";

const EMPTY_FORM = {
  id: null,
  companyId: "",
  companyMemberId: "",
  companyName: "",
  companyOperationName: "",
  companyType: "",
  companyCity: "",
  companyAddress: "",
  websiteAddress: "",
  companyLogoPath: "",
  cinNumber: "",
  mcaNumber: "",
  mcaPath: "",
  panNumber: "",
  panPath: "",
  gstNumber: "",
  gstPath: "",
  tanNumber: "",
  tanPath: "",
  seExpDate: "",
  seExpPath: "",
  labourExpDate: "",
  labourExpPath: "",
  rentalExpDate: "",
  rentalExpPath: "",
  othDocPath: "",
  othDocPathName: "",
};

const DOCUMENT_UPLOADS = [
  { key: "mcaPath", fileType: COMPANY_FILE_TYPES.mca, label: "MCA Document" },
  { key: "panPath", fileType: COMPANY_FILE_TYPES.pan, label: "PAN Document" },
  { key: "gstPath", fileType: COMPANY_FILE_TYPES.gst, label: "GST Document" },
  { key: "tanPath", fileType: COMPANY_FILE_TYPES.tan, label: "TAN Document" },
  { key: "seExpPath", fileType: COMPANY_FILE_TYPES.seExp, label: "SE Expiry Document" },
  { key: "labourExpPath", fileType: COMPANY_FILE_TYPES.labourExp, label: "Labour Expiry Document" },
  { key: "rentalExpPath", fileType: COMPANY_FILE_TYPES.rentalExp, label: "Rental Expiry Document" },
  { key: "othDocPath", fileType: COMPANY_FILE_TYPES.othDoc, label: "Other Document" },
];

const hasAllowedLogoExtension = (fileName = "") => {
  const lower = fileName.toLowerCase();
  return CAMPAIGN_LOGO_FILE_EXTENSIONS.some((ext) => lower.endsWith(ext));
};

const sanitizeStoredPath = (path) =>
  (isUsableStoredPath(path) ? String(path).trim() : "");

const getStoredFileName = (path) => {
  if (!isUsableStoredPath(path)) {
    return "";
  }

  return String(path).split("/").pop() || "";
};

const getFileCaption = (path, localFile) => {
  if (localFile?.name) {
    return `${localFile.name} uploaded`;
  }

  const storedName = getStoredFileName(path);
  if (storedName) {
    return `${storedName} uploaded`;
  }

  return "No file uploaded";
};

const mapConfigToForm = (config = {}) => ({
  ...EMPTY_FORM,
  id: config.id ?? null,
  companyId: config.companyId ?? "",
  companyMemberId: config.companyMemberId ?? "",
  companyName: config.companyName ?? "",
  companyOperationName: config.companyOperationName ?? "",
  companyType: config.companyType ?? "",
  companyCity: config.companyCity ?? "",
  companyAddress: config.companyAddress ?? "",
  websiteAddress: config.websiteAddress ?? "",
  companyLogoPath: sanitizeStoredPath(config.companyLogoPath),
  cinNumber: config.cinNumber ?? "",
  mcaNumber: config.mcaNumber ?? "",
  mcaPath: sanitizeStoredPath(config.mcaPath),
  panNumber: config.panNumber ?? "",
  panPath: sanitizeStoredPath(config.panPath),
  gstNumber: config.gstNumber ?? "",
  gstPath: sanitizeStoredPath(config.gstPath),
  tanNumber: config.tanNumber ?? "",
  tanPath: sanitizeStoredPath(config.tanPath),
  seExpDate: config.seExpDate ?? "",
  seExpPath: sanitizeStoredPath(config.seExpPath),
  labourExpDate: config.labourExpDate ?? "",
  labourExpPath: sanitizeStoredPath(config.labourExpPath),
  rentalExpDate: config.rentalExpDate ?? "",
  rentalExpPath: sanitizeStoredPath(config.rentalExpPath),
  othDocPath: sanitizeStoredPath(config.othDocPath),
  othDocPathName: config.othDocPathName ?? "",
});

const CompanyEditFormSection = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [logoFile, setLogoFile] = useState(null);
  const [logoSrc, setLogoSrc] = useState("");
  const [documentFiles, setDocumentFiles] = useState({});
  const [documentPreviews, setDocumentPreviews] = useState({});
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [uploadErrors, setUploadErrors] = useState({});

  useEffect(() => {
    let isMounted = true;

    const loadConfig = async () => {
      setIsLoading(true);
      setErrorMessage("");
      try {
        const config = await companyService.getCompanyConfig();
        if (!isMounted) {
          return;
        }

        const mapped = mapConfigToForm(config);
        setForm(mapped);

        if (mapped.companyLogoPath) {
          try {
            const signedUrl = await fileService.getSignedUrl(mapped.companyLogoPath);
            if (isMounted) {
              setLogoSrc(signedUrl || "");
            }
          } catch {
            if (isMounted) {
              setLogoSrc("");
            }
          }
        } else if (isMounted) {
          setLogoSrc("");
        }

        const storedPreviews = await loadStoredDocumentPreviews(mapped);
        if (isMounted) {
          // Keep any file the user picked while the stored previews were loading.
          setDocumentPreviews((prev) => ({ ...storedPreviews, ...prev }));
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }
        setErrorMessage(error?.message || "Failed to load company configuration.");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadConfig();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleFieldChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setErrorMessage("");
    setSuccessMessage("");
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
    setSuccessMessage("");
  };

  const handleLogoChange = (file) => {
    if (!file) {
      return;
    }

    if (!hasAllowedLogoExtension(file.name)) {
      setUploadErrors((prev) => ({
        ...prev,
        companyLogoPath: "Logo must be a .jpg, .jpeg, .png, .gif, or .webp file.",
      }));
      return;
    }

    const sizeInMb = file.size / 1024 / 1024;
    if (sizeInMb > 5) {
      setUploadErrors((prev) => ({
        ...prev,
        companyLogoPath: "File size exceeds 5MB limit",
      }));
      return;
    }

    setUploadErrors((prev) => {
      const next = { ...prev };
      delete next.companyLogoPath;
      return next;
    });
    setLogoFile(file);
    setLogoSrc(URL.createObjectURL(file));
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

  const resolveUploadEntityId = () => form.id || form.companyId;

  const handleSave = async () => {
    setErrorMessage("");
    setSuccessMessage("");

    if (!form.companyId?.trim()) {
      setErrorMessage("Company ID is missing. Please reload and try again.");
      return;
    }

    const newErrors = {};

    // 1. Required fields: if empty, highlight in red only, no helper text
    if (!form.companyName?.trim()) {
      newErrors.companyName = { isError: true, message: "" };
    }
    if (!form.companyOperationName?.trim()) {
      newErrors.companyOperationName = { isError: true, message: "" };
    }
    if (!form.companyType?.trim()) {
      newErrors.companyType = { isError: true, message: "" };
    }
    if (!form.companyCity?.trim()) {
      newErrors.companyCity = { isError: true, message: "" };
    }
    if (!form.companyAddress?.trim()) {
      newErrors.companyAddress = { isError: true, message: "" };
    }

    // 2. Misfilled / invalid fields: highlight in red and show specific error message
    if (form.panNumber?.trim() && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(form.panNumber.trim().toUpperCase())) {
      newErrors.panNumber = { isError: true, message: "Invalid PAN format (e.g. ABCDE1234F)" };
    }
    if (form.gstNumber?.trim() && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i.test(form.gstNumber.trim()) && form.gstNumber.trim().length !== 15) {
      newErrors.gstNumber = { isError: true, message: "Invalid GST format (15 characters)" };
    }
    if (form.websiteAddress?.trim() && !/^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/.*)?$/.test(form.websiteAddress.trim())) {
      newErrors.websiteAddress = { isError: true, message: "Please enter a valid website URL" };
    }
    if (form.cinNumber?.trim() && form.cinNumber.trim().length !== 21) {
      newErrors.cinNumber = { isError: true, message: "Invalid CIN format (21 characters)" };
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    setIsSaving(true);
    try {
      const entityId = resolveUploadEntityId();
      const nextForm = { ...form };

      if (logoFile) {
        const upload = await companyService.uploadCompanyFile(
          entityId,
          COMPANY_FILE_TYPES.logo,
          logoFile,
        );
        nextForm.companyLogoPath = upload?.fileUrl || nextForm.companyLogoPath;
      }

      for (const doc of DOCUMENT_UPLOADS) {
        const selectedFile = documentFiles[doc.key];
        if (!selectedFile) {
          continue;
        }

        const upload = await companyService.uploadCompanyFile(
          entityId,
          doc.fileType,
          selectedFile,
        );
        nextForm[doc.key] = upload?.fileUrl || nextForm[doc.key];

        if (doc.key === "othDocPath" && selectedFile.name) {
          nextForm.othDocPathName = selectedFile.name;
        }
      }

      const saved = await companyService.saveCompanyConfig(nextForm);
      setForm(mapConfigToForm(saved));
      setLogoFile(null);
      setDocumentFiles({});
      setDocumentPreviews({});
      await companyStore.fetchCompanyDetails();
      navigate(ROUTES.companyView);
    } catch (error) {
      setErrorMessage(error?.message || "Failed to save company configuration.");
    } finally {
      setIsSaving(false);
    }
  };

  const renderFieldWithUpload = ({ pathKey, ariaLabel, children }) => {
    const preview = documentPreviews[pathKey] || {};
    const fileName = documentFiles[pathKey]?.name || getStoredFileName(form[pathKey]);
    const isUploadErr = Boolean(uploadErrors[pathKey]);
    const uploadErrMsg = uploadErrors[pathKey];

    return (
      <Box sx={fieldCellSx}>
        <Box sx={{ display: "flex" }}>
          <Box sx={{ flex: "1 1 auto", minWidth: 0, mr: "10px" }}>{children}</Box>
          <Box sx={{ flex: "0 0 auto", display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <UploadFileButton
              aria-label={fileName ? `${ariaLabel}: ${fileName}` : ariaLabel}
              title={uploadErrMsg || fileName || undefined}
              onFileSelect={handleDocumentChange(pathKey)}
              onError={(err) => handleUploadError(pathKey, err)}
              iconError={isUploadErr}
              previewUrl={preview.previewUrl}
              mimeType={preview.mimeType}
              fileName={fileName}
              sx={iconUploadButtonSx}
            >
              <FileUploadIcon />
            </UploadFileButton>
            {uploadErrMsg ? (
              <Typography
                variant="caption"
                sx={{
                  color: "error.main",
                  fontWeight: 600,
                  fontSize: "11px",
                  lineHeight: 1.2,
                  mt: 0.5,
                  textAlign: "right",
                }}
              >
                {uploadErrMsg}
              </Typography>
            ) : null}
          </Box>
        </Box>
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
            {successMessage ? <Alert severity="success">{successMessage}</Alert> : null}

            {isLoading ? (
              <Typography variant="body2" color="text.secondary">
                Loading company configuration...
              </Typography>
            ) : (
              <>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  Company Details
                </Typography>
                <Divider />

                <LocalizationProvider dateAdapter={AdapterDayjs}>
                <Box sx={entryGridSx}>
                  <Box sx={fieldCellSx}>
                    <TextField
                      fullWidth
                      label="Company Name"
                      value={form.companyName}
                      onChange={handleFieldChange("companyName")}
                      error={Boolean(fieldErrors.companyName?.isError)}
                      helperText={fieldErrors.companyName?.message || undefined}
                      sx={entryFieldSx}
                    />
                  </Box>
                  <Box sx={fieldCellSx}>
                    <TextField
                      fullWidth
                      label="Operation Name"
                      value={form.companyOperationName}
                      onChange={handleFieldChange("companyOperationName")}
                      error={Boolean(fieldErrors.companyOperationName?.isError)}
                      helperText={fieldErrors.companyOperationName?.message || undefined}
                      sx={entryFieldSx}
                    />
                  </Box>
                  <Box sx={fieldCellSx}>
                    <TextField
                      fullWidth
                      label="Company Type"
                      value={form.companyType}
                      onChange={handleFieldChange("companyType")}
                      error={Boolean(fieldErrors.companyType?.isError)}
                      helperText={fieldErrors.companyType?.message || undefined}
                      sx={entryFieldSx}
                    />
                  </Box>
                  <Box sx={fieldCellSx}>
                    <TextField
                      fullWidth
                      label="City"
                      value={form.companyCity}
                      onChange={handleFieldChange("companyCity")}
                      error={Boolean(fieldErrors.companyCity?.isError)}
                      helperText={fieldErrors.companyCity?.message || undefined}
                      sx={entryFieldSx}
                    />
                  </Box>
                  <Box sx={{ ...fieldCellSx, gridColumn: { md: "span 2" } }}>
                    <TextField
                      fullWidth
                      label="Address"
                      value={form.companyAddress}
                      onChange={handleFieldChange("companyAddress")}
                      error={Boolean(fieldErrors.companyAddress?.isError)}
                      helperText={fieldErrors.companyAddress?.message || undefined}
                      sx={entryFieldSx}
                    />
                  </Box>
                  <Box sx={fieldCellSx}>
                    <TextField
                      fullWidth
                      label="Website"
                      value={form.websiteAddress}
                      onChange={handleFieldChange("websiteAddress")}
                      error={Boolean(fieldErrors.websiteAddress?.isError)}
                      helperText={fieldErrors.websiteAddress?.message || undefined}
                      sx={entryFieldSx}
                    />
                  </Box>
                  <Box sx={fieldCellSx}>
                    <TextField
                      fullWidth
                      label="CIN Number"
                      value={form.cinNumber}
                      onChange={handleFieldChange("cinNumber")}
                      error={Boolean(fieldErrors.cinNumber?.isError)}
                      helperText={fieldErrors.cinNumber?.message || undefined}
                      sx={entryFieldSx}
                    />
                  </Box>

                  {renderFieldWithUpload({
                    pathKey: "mcaPath",
                    ariaLabel: "Upload MCA Document",
                    children: (
                      <TextField
                        fullWidth
                        label="MCA Number"
                        value={form.mcaNumber}
                        onChange={handleFieldChange("mcaNumber")}
                        sx={entryFieldSx}
                      />
                    ),
                  })}
                  {renderFieldWithUpload({
                    pathKey: "panPath",
                    ariaLabel: "Upload PAN Document",
                    children: (
                      <TextField
                        fullWidth
                        label="PAN Number"
                        value={form.panNumber}
                        onChange={handleFieldChange("panNumber")}
                        error={Boolean(fieldErrors.panNumber?.isError)}
                        helperText={fieldErrors.panNumber?.message || undefined}
                        sx={entryFieldSx}
                      />
                    ),
                  })}
                  {renderFieldWithUpload({
                    pathKey: "gstPath",
                    ariaLabel: "Upload GST Document",
                    children: (
                      <TextField
                        fullWidth
                        label="GST Number"
                        value={form.gstNumber}
                        onChange={handleFieldChange("gstNumber")}
                        error={Boolean(fieldErrors.gstNumber?.isError)}
                        helperText={fieldErrors.gstNumber?.message || undefined}
                        sx={entryFieldSx}
                      />
                    ),
                  })}
                  {renderFieldWithUpload({
                    pathKey: "tanPath",
                    ariaLabel: "Upload TAN Document",
                    children: (
                      <TextField
                        fullWidth
                        label="TAN Number"
                        value={form.tanNumber}
                        onChange={handleFieldChange("tanNumber")}
                        sx={entryFieldSx}
                      />
                    ),
                  })}
                  {renderFieldWithUpload({
                    pathKey: "seExpPath",
                    ariaLabel: "Upload SE Expiry Document",
                    children: (
                      <DatePicker
                        label="SE Expiry Date"
                        format="DD/MM/YYYY"
                        value={form.seExpDate ? dayjs(form.seExpDate) : null}
                        onChange={handleDateFieldChange("seExpDate")}
                        slotProps={{ textField: { fullWidth: true, sx: entryFieldSx } }}
                      />
                    ),
                  })}
                  {renderFieldWithUpload({
                    pathKey: "labourExpPath",
                    ariaLabel: "Upload Labour Expiry Document",
                    children: (
                      <DatePicker
                        label="Labour Expiry Date"
                        format="DD/MM/YYYY"
                        value={form.labourExpDate ? dayjs(form.labourExpDate) : null}
                        onChange={handleDateFieldChange("labourExpDate")}
                        slotProps={{ textField: { fullWidth: true, sx: entryFieldSx } }}
                      />
                    ),
                  })}
                  {renderFieldWithUpload({
                    pathKey: "rentalExpPath",
                    ariaLabel: "Upload Rental Expiry Document",
                    children: (
                      <DatePicker
                        label="Rental Expiry Date"
                        format="DD/MM/YYYY"
                        value={form.rentalExpDate ? dayjs(form.rentalExpDate) : null}
                        onChange={handleDateFieldChange("rentalExpDate")}
                        slotProps={{ textField: { fullWidth: true, sx: entryFieldSx } }}
                      />
                    ),
                  })}

                  <Box sx={fieldCellSx}>
                    <Stack spacing={0.5} sx={{ width: "100%" }}>
                      <UploadFileButton
                        endIcon={<AttachFileIcon />}
                        onFileSelect={handleLogoChange}
                        onError={(err) => handleUploadError("companyLogoPath", err)}
                        iconError={Boolean(uploadErrors.companyLogoPath)}
                        previewUrl={logoSrc}
                        mimeType={logoFile?.type || (logoSrc ? "image/*" : "")}
                        sx={fileUploadButtonSx}
                      >
                        Logo
                      </UploadFileButton>
                      <Stack direction="row" justifyContent="space-between" sx={{ px: 0.25 }}>
                        <Typography
                          variant="caption"
                          sx={{
                            color: uploadErrors.companyLogoPath ? "error.main" : "#727E84",
                            fontWeight: uploadErrors.companyLogoPath ? 600 : 400,
                          }}
                          noWrap
                        >
                          {uploadErrors.companyLogoPath || getFileCaption(form.companyLogoPath, logoFile)}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{
                            color: uploadErrors.companyLogoPath ? "error.main" : "#727E84",
                            fontWeight: uploadErrors.companyLogoPath ? 600 : 400,
                          }}
                        >
                          Less than 5 mb
                        </Typography>
                      </Stack>
                    </Stack>
                  </Box>

                  <Box sx={fieldCellSx}>
                    <Stack spacing={0.5} sx={{ width: "100%" }}>
                      <UploadFileButton
                        endIcon={<AddIcon />}
                        onFileSelect={handleDocumentChange("othDocPath")}
                        onError={(err) => handleUploadError("othDocPath", err)}
                        iconError={Boolean(uploadErrors.othDocPath)}
                        previewUrl={documentPreviews.othDocPath?.previewUrl}
                        mimeType={documentPreviews.othDocPath?.mimeType}
                        fileName={documentFiles.othDocPath?.name || form.othDocPathName || ""}
                        sx={fileUploadButtonSx}
                      >
                        Add other Doc
                      </UploadFileButton>
                      <Stack direction="row" justifyContent="space-between" sx={{ px: 0.25 }}>
                        <Typography
                          variant="caption"
                          sx={{
                            color: uploadErrors.othDocPath ? "error.main" : "#727E84",
                            fontWeight: uploadErrors.othDocPath ? 600 : 400,
                          }}
                          noWrap
                        >
                          {uploadErrors.othDocPath || getFileCaption(
                            form.othDocPathName || form.othDocPath,
                            documentFiles.othDocPath,
                          )}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{
                            color: uploadErrors.othDocPath ? "error.main" : "#727E84",
                            fontWeight: uploadErrors.othDocPath ? 600 : 400,
                          }}
                        >
                          Less than 5 mb
                        </Typography>
                      </Stack>
                    </Stack>
                  </Box>
                </Box>
                </LocalizationProvider>

                <Divider />
                <Stack direction="row" spacing={2} justifyContent="flex-end">
                  <Button
                    variant="outlined"
                    onClick={() => navigate(ROUTES.companyView)}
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

export default CompanyEditFormSection;

import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import ClearIcon from "@mui/icons-material/Clear";
import CloseIcon from "@mui/icons-material/Close";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import {
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Button,
  Divider,
  IconButton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { Loading } from "../shared/Loading";
import { campaignService } from "../../services/campaign/campaignService";
import { fileService } from "../../services/file/fileService";
import {
  CAMPAIGN_DATE_FORMAT,
  CAMPAIGN_DATE_PATTERN,
  CAMPAIGN_LEAD_FILE_EXTENSIONS,
  CAMPAIGN_LOGO_FILE_EXTENSIONS,
  CAMPAIGN_PRIORITIES,
} from "../../utils/constants";
import { formatCampaignDate, parseCampaignDate } from "../../utils/formatters";

const textFieldStyles = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 1,
    backgroundColor: "#ffffff",
    height: 54,
  },
  "& .MuiOutlinedInput-notchedOutline": {
    borderColor: "#cacaca",
  },
  "& .MuiInputLabel-root": {
    color: "#7a7a7a",
  },
  "& .MuiInputBase-input": {
    color: "#222b45",
    fontSize: 14,
  },
};

const uploadButtonStyles = {
  justifyContent: "flex-start",
  textTransform: "none",
  borderColor: "#cacaca",
  color: "#222b45",
  borderRadius: 1,
  height: 54,
  px: 2,
  gap: 1.5,
  fontSize: 14,
  fontWeight: 400,
  width: "100%",
};

const fieldColumnSx = {
  flex: 1,
  minWidth: 0,
  width: { xs: "100%", sm: "50%" },
};

const readOnlyDateFieldSx = {
  minHeight: 54,
  justifyContent: "center",
};

const datePickerSlotProps = {
  textField: {
    fullWidth: true,
    label: "Created date",
    placeholder: CAMPAIGN_DATE_FORMAT,
    variant: "outlined",
    sx: textFieldStyles,
  },
  openPickerIcon: {
    sx: { color: "text.secondary" },
  },
  desktopPaper: {
    sx: {
      borderRadius: 2,
      border: "1px solid #cacaca",
      boxShadow: "0px 8px 24px rgba(15, 23, 42, 0.12)",
      mt: 0.5,
    },
  },
  mobilePaper: {
    sx: {
      borderRadius: 2,
    },
  },
};

const PRIORITY_LABELS = {
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

const EMPTY_FORM = {
  name: "",
  category: "",
  priority: "HIGH",
  campaignDate: "",
  logoUrl: "",
};

const hasAllowedLeadExtension = (fileName) => {
  const lowerName = fileName.toLowerCase();
  return CAMPAIGN_LEAD_FILE_EXTENSIONS.some((extension) => lowerName.endsWith(extension));
};

const hasAllowedLogoExtension = (fileName) => {
  const lowerName = fileName.toLowerCase();
  return CAMPAIGN_LOGO_FILE_EXTENSIONS.some((extension) => lowerName.endsWith(extension));
};

const getStoredLogoLabel = (logoUrl) => {
  if (!logoUrl) {
    return "Upload Campaign Logo";
  }

  const fileName = logoUrl.split("/").pop();
  return fileName || "Current logo";
};

const readOnlyFieldSx = {
  minHeight: 54,
  justifyContent: "center",
};

const DetailField = ({ label, value }) => (
  <Stack spacing={0.75} sx={readOnlyFieldSx}>
    <Typography sx={{ color: "#7a7a7a", fontSize: 12, lineHeight: 1.4 }}>
      {label}
    </Typography>
    <Typography sx={{ color: "#222b45", fontSize: 16, fontWeight: 400, lineHeight: 1.4 }}>
      {value || "—"}
    </Typography>
  </Stack>
);

const validateCampaignForm = ({ name, category, priority, campaignDate, leadFile, logoFile }, mode) => {
  const isCreate = mode === "create";
  const isUploadLeads = mode === "uploadLeads";

  if (isUploadLeads) {
    if (!leadFile) {
      return "Lead file is required.";
    }

    if (!hasAllowedLeadExtension(leadFile.name)) {
      return "Lead file must be a .pdf, .xlsx, .csv, or .doc file.";
    }

    return "";
  }

  if (!name.trim()) {
    return "Campaign name is required.";
  }

  if (!category.trim()) {
    return "Campaign category is required.";
  }

  if (!CAMPAIGN_PRIORITIES.includes(priority)) {
    return "Priority must be High, Medium, or Low.";
  }

  if (!campaignDate.trim()) {
    return "Created date is required.";
  }

  if (!CAMPAIGN_DATE_PATTERN.test(campaignDate.trim())) {
    return `Created date must be in ${CAMPAIGN_DATE_FORMAT} format.`;
  }

  if (isCreate && !leadFile) {
    return "Lead file is required.";
  }

  if (leadFile && !hasAllowedLeadExtension(leadFile.name)) {
    return "Lead file must be a .pdf, .xlsx, .csv, or .doc file.";
  }

  if (logoFile && !hasAllowedLogoExtension(logoFile.name)) {
    return "Logo must be a .jpg, .jpeg, .png, .gif, or .webp file.";
  }

  return "";
};

export const CampaignComponent = ({
  onClose,
  onSuccess,
  mode = "create",
  campaignId = null,
}) => {
  const isCreate = mode === "create";
  const isUploadLeads = mode === "uploadLeads";
  const leadFileInputRef = useRef(null);
  const logoFileInputRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [leadFile, setLeadFile] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoSrc, setLogoSrc] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(!isCreate && Boolean(campaignId));
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setLeadFile(null);
    setLogoFile(null);
    setErrorMessage("");
    if (isCreate) {
      setForm(EMPTY_FORM);
      setLogoSrc(null);
    }
  }, [mode, campaignId, isCreate]);

  useEffect(() => {
    if (isCreate || !campaignId) {
      return;
    }

    let isMounted = true;

    const loadCampaign = async () => {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const campaign = await campaignService.getCampaign(campaignId);
        if (!isMounted) {
          return;
        }

        setForm({
          name: campaign.name ?? "",
          category: campaign.category ?? "",
          priority: campaign.priority ?? "HIGH",
          campaignDate: campaign.campaignDate ?? "",
          logoUrl: campaign.logoUrl ?? "",
        });
      }
      catch (error) {
        if (isMounted) {
          setErrorMessage(error.message || "Failed to load campaign.");
        }
      }
      finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadCampaign();

    return () => {
      isMounted = false;
    };
  }, [campaignId, isCreate]);

  useEffect(() => {
    if (!isUploadLeads || !form.logoUrl) {
      setLogoSrc(null);
      return undefined;
    }

    let isMounted = true;

    const loadLogoUrl = async () => {
      try {
        const signedUrl = await fileService.getSignedUrl(form.logoUrl);
        if (isMounted) {
          setLogoSrc(signedUrl);
        }
      }
      catch {
        if (isMounted) {
          setLogoSrc(null);
        }
      }
    };

    loadLogoUrl();

    return () => {
      isMounted = false;
    };
  }, [form.logoUrl, isUploadLeads]);

  const updateField = (field) => (event) => {
    setForm((current) => ({
      ...current,
      [field]: event.target.value,
    }));
  };

  const handleCampaignDateChange = (value) => {
    setForm((current) => ({
      ...current,
      campaignDate: formatCampaignDate(value),
    }));
    setErrorMessage("");
  };

  const handleLeadFileChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    setLeadFile(file);
    setErrorMessage("");
  };

  const handleLogoFileChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    setLogoFile(file);
    setErrorMessage("");
  };

  const handleSave = async () => {
    const validationError = validateCampaignForm({ ...form, leadFile, logoFile }, mode);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
      if (isUploadLeads) {
        await campaignService.importLeads(campaignId, leadFile);
        onSuccess?.();
        onClose?.();
        return;
      }

      const savedCampaign = isCreate
        ? await campaignService.createCampaign(form, leadFile, logoFile)
        : await campaignService.updateCampaign(campaignId, form, leadFile, logoFile);

      onSuccess?.(savedCampaign);
      onClose?.();
    }
    catch (error) {
      setErrorMessage(
        error.message || (isUploadLeads ? "Failed to import leads." : "Failed to save campaign."),
      );
    }
    finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <Loading label="Loading campaign..." />;
  }

  const modalTitle = isUploadLeads
    ? "Add new leads"
    : isCreate
      ? "Add new campaign"
      : "Edit campaign";

  const closeAriaLabel = isUploadLeads
    ? "Close upload leads"
    : isCreate
      ? "Close add new campaign"
      : "Close edit campaign";

  return (
    <Box
      component="section"
      sx={{
        bgcolor: "#ffffff",
        px: 2.5,
        py: 2.5,
        width: "100%",
      }}
    >
      <Stack spacing={2.75} sx={{ width: "100%" }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography
            component="h1"
            variant="h5"
            sx={{
              color: "#222b45",
              fontSize: 20,
              fontWeight: 700,
              lineHeight: 1.4,
            }}
          >
            {modalTitle}
          </Typography>
          <IconButton
            aria-label={closeAriaLabel}
            onClick={onClose}
            disabled={isSaving}
          >
            <CloseIcon sx={{ color: "#757575" }} />
          </IconButton>
        </Stack>

        {isUploadLeads ? (
          <>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2.75} sx={{ width: "100%" }}>
              <Box sx={fieldColumnSx}>
                <DetailField label="Campaign name" value={form.name} />
              </Box>
              <Box sx={fieldColumnSx}>
                <DetailField label="Campaign category" value={form.category} />
              </Box>
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2.75} sx={{ width: "100%" }}>
              <Box sx={fieldColumnSx}>
                <DetailField
                  label="Priority"
                  value={PRIORITY_LABELS[form.priority] ?? form.priority}
                />
              </Box>
              <Box sx={fieldColumnSx}>
                <DetailField label="Created date" value={form.campaignDate} />
              </Box>
            </Stack>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2.75}
              alignItems={{ xs: "stretch", sm: "center" }}
              sx={{ width: "100%" }}
            >
              <Box sx={{ ...fieldColumnSx, display: "flex", alignItems: "center" }}>
                <Avatar
                  src={logoSrc || undefined}
                  alt={form.name ? `${form.name} logo` : "Campaign logo"}
                  sx={{
                    width: 56,
                    height: 56,
                    bgcolor: "#1877F2",
                    fontSize: 28,
                    fontWeight: 700,
                  }}
                >
                  {form.name?.charAt(0)?.toUpperCase() ?? "C"}
                </Avatar>
              </Box>
              <Box sx={fieldColumnSx}>
                <input
                  ref={leadFileInputRef}
                  type="file"
                  accept={CAMPAIGN_LEAD_FILE_EXTENSIONS.join(",")}
                  hidden
                  onChange={handleLeadFileChange}
                />
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<CloudUploadRoundedIcon color="primary" />}
                  sx={uploadButtonStyles}
                  onClick={() => leadFileInputRef.current?.click()}
                >
                  {leadFile ? leadFile.name : "Upload Leads"}
                </Button>
              </Box>
            </Stack>
          </>
        ) : (
          <>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2.75} sx={{ width: "100%" }}>
          <Box sx={fieldColumnSx}>
            <TextField
              fullWidth
              label="Campaign name"
              inputProps={{ "data-tour": "campaign-name" }}
              placeholder="Text"
              variant="outlined"
              value={form.name}
              onChange={updateField("name")}
              sx={textFieldStyles}
            />
          </Box>
          <Box sx={fieldColumnSx}>
            <TextField
              fullWidth
              label="Campaign category"
              placeholder="Text"
              variant="outlined"
              value={form.category}
              onChange={updateField("category")}
              sx={textFieldStyles}
            />
          </Box>
        </Stack>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2.75} sx={{ width: "100%" }}>
          <Box sx={fieldColumnSx}>
            <Autocomplete
              fullWidth
              options={CAMPAIGN_PRIORITIES}
              value={form.priority}
              onChange={(_, value) => {
                setForm((current) => ({
                  ...current,
                  priority: value ?? "HIGH",
                }));
              }}
              getOptionLabel={(option) => PRIORITY_LABELS[option] ?? option}
              popupIcon={<ExpandMoreIcon />}
              renderInput={(params) => (
                <TextField {...params} label="Priority" variant="outlined" sx={textFieldStyles} />
              )}
            />
          </Box>
          <Box sx={fieldColumnSx}>
            {isCreate ? (
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <DatePicker
                value={parseCampaignDate(form.campaignDate)}
                onChange={handleCampaignDateChange}
                format={CAMPAIGN_DATE_FORMAT}
                slots={{
                  openPickerIcon: CalendarTodayOutlinedIcon,
                }}
                slotProps={datePickerSlotProps}
              />
            </LocalizationProvider>
            ) : (
            <Stack spacing={0.5} sx={readOnlyDateFieldSx}>
              <Typography
                sx={{
                  color: "text.secondary",
                  fontSize: 12,
                  lineHeight: 1.4,
                }}
              >
                Created date
              </Typography>
              <Typography
                sx={{
                  color: "#222b45",
                  fontSize: 16,
                  fontWeight: 400,
                  lineHeight: 1.4,
                }}
              >
                {form.campaignDate || "—"}
              </Typography>
            </Stack>
            )}
          </Box>
        </Stack>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2.75} sx={{ width: "100%" }}>
          <Box sx={fieldColumnSx}>
            <input
              ref={logoFileInputRef}
              type="file"
              accept={CAMPAIGN_LOGO_FILE_EXTENSIONS.join(",")}
              hidden
              onChange={handleLogoFileChange}
            />
            <Button
              fullWidth
              variant="outlined"
              startIcon={<CloudUploadRoundedIcon color="primary" />}
              sx={uploadButtonStyles}
              onClick={() => logoFileInputRef.current?.click()}
            >
              {logoFile ? logoFile.name : getStoredLogoLabel(form.logoUrl)}
            </Button>
          </Box>
          <Box sx={fieldColumnSx}>
            <input
              ref={leadFileInputRef}
              type="file"
              accept={CAMPAIGN_LEAD_FILE_EXTENSIONS.join(",")}
              hidden
              onChange={handleLeadFileChange}
            />
            <Button
              fullWidth
              variant="outlined"
              startIcon={<CloudUploadRoundedIcon color="primary" />}
              sx={uploadButtonStyles}
              data-tour="campaign-upload-leads"
              onClick={() => leadFileInputRef.current?.click()}
            >
              {leadFile ? leadFile.name : "Upload Leads"}
            </Button>
          </Box>
        </Stack>
          </>
        )}

        <Divider />

        <Box
          sx={{
            position: "relative",
            minHeight: 48,
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
          }}
        >
          {errorMessage ? (
            <Alert
              severity="error"
              icon={<WarningAmberOutlinedIcon fontSize="inherit" />}
              sx={{
                position: "absolute",
                left: 0,
                top: "50%",
                transform: "translateY(-50%)",
                maxWidth: { xs: "100%", sm: "calc(100% - 240px)" },
                py: 0.5,
                px: 1.5,
                alignItems: "center",
                "& .MuiAlert-message": {
                  py: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                },
              }}
            >
              {errorMessage}
            </Alert>
          ) : null}
          <Stack direction="row" justifyContent="flex-end" spacing={2.75} sx={{ flexShrink: 0 }}>
          <Button
            variant="outlined"
            endIcon={<ClearIcon />}
            onClick={onClose}
            disabled={isSaving}
            sx={{
              textTransform: "none",
              borderColor: "#072e77",
              color: "#072e77",
              px: 3,
              py: 1.25,
              borderRadius: 1,
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            Cancel
          </Button>
          <Button
            variant="outlined"
            endIcon={<SaveOutlinedIcon />}
            onClick={handleSave}
            disabled={isSaving}
            sx={{
              textTransform: "none",
              borderColor: "#072e77",
              color: "#072e77",
              px: 3,
              py: 1.25,
              borderRadius: 1,
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            {isSaving ? "Saving..." : "Save"}
          </Button>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
};

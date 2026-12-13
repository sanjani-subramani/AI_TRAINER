import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ArticleIcon from "@mui/icons-material/Article";
import ArrowForward from "@mui/icons-material/ArrowForward";
import Edit from "@mui/icons-material/Edit";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Divider,
  Grid,
  IconButton,
  Link,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { pageBreadcrumbBackHandler } from "../../../components/shared/PageBreadcrumb/pageBreadcrumbBackHandler";
import { branchService } from "../../../services/branch/branchService";
import { fileService } from "../../../services/file/fileService";
import { ROUTES } from "../../../utils/constants";
import { hasPermission } from "../../../utils/permissionUtils";
import BranchAroModal from "./BranchAroModal";
import BranchDroModal from "./BranchDroModal";
import BranchHierarchyModal from "./BranchHierarchyModal";
import { DocumentPreviewDialog } from "../../../components/shared/DocumentPreviewDialog";

const navyOutlinedButtonSx = {
  textTransform: "none",
  fontWeight: 600,
  color: "#072e77",
  borderColor: "#072e77",
  borderRadius: "4px",
  "&:hover": {
    borderColor: "#072e77",
    bgcolor: "rgba(7, 46, 119, 0.04)",
  },
  "&.Mui-disabled": {
    borderColor: "rgba(0, 0, 0, 0.12)",
    color: "rgba(0, 0, 0, 0.26)",
  },
};

const brandContainedButtonSx = {
  textTransform: "none",
  fontWeight: 600,
  bgcolor: "brand.main",
  color: "#ffffff",
  borderRadius: "4px",
  "&:hover": {
    bgcolor: "brand.main",
    opacity: 0.9,
  },
  "&.Mui-disabled": {
    bgcolor: "rgba(0, 0, 0, 0.12)",
    color: "rgba(0, 0, 0, 0.26)",
  },
};

const linkButtonSx = {
  color: "#072e77",
  fontWeight: 600,
  fontSize: "15px",
};

const BRANCH_VIEW_CARD_SHADOW = "0px 2px 6px 0px rgba(0, 0, 0, 0.2)";
const BRANCH_VIEW_DIVIDER_COLOR = "#222B4533";
const BRANCH_VIEW_VALUE_COLOR = "#222B45";
const BRANCH_VIEW_LABEL_COLOR = "#546E7A";

const branchViewCardSx = {
  borderRadius: "8px",
  boxShadow: BRANCH_VIEW_CARD_SHADOW,
  bgcolor: "background.paper",
  overflow: "hidden",
};

const sectionTitleSx = {
  fontWeight: 600,
  fontSize: 18,
  lineHeight: "24px",
  textAlign: "left",
};

const fieldLabelSx = {
  fontSize: 14,
  fontWeight: 400,
  color: BRANCH_VIEW_LABEL_COLOR,
  lineHeight: "20px",
};

const fieldValueSx = {
  fontSize: 16,
  fontWeight: 600,
  color: BRANCH_VIEW_VALUE_COLOR,
  lineHeight: "24px",
  wordBreak: "break-word",
};

const InfoItem = ({ label, value }) => (
  <Grid item xs={12} sm={6} md={3}>
    <Stack spacing={0} minWidth={0}>
      <Typography variant="body2" sx={fieldLabelSx}>
        {label}
      </Typography>
      <Typography variant="subtitle1" sx={fieldValueSx}>
        {value || "N/A"}
      </Typography>
    </Stack>
  </Grid>
);

const getDateLabel = (dateval) => {
  if (!dateval) {
    return "N/A";
  }

  const createdAt = new Date(dateval);
  if (Number.isNaN(createdAt.getTime())) {
    return String(dateval);
  }

  return `${String(createdAt.getDate()).padStart(2, "0")}/${String(createdAt.getMonth() + 1).padStart(2, "0")}/${createdAt.getFullYear()}`;
};

const getFileName = (path, fallbackName) => {
  if (fallbackName) {
    return fallbackName;
  }

  if (!path) {
    return "";
  }

  return String(path).split("/").pop() || "";
};

const isImageFile = (path, name) => {
  const target = String(name || path || "");
  return /\.(jpe?g|png|webp|svg|gif|bmp)$/i.test(target);
};

const isPdfFile = (path, name) => {
  const target = String(name || path || "");
  return /\.pdf$/i.test(target);
};

const BranchViewSection = () => {
  const navigate = useNavigate();
  const { id: branchId } = useParams();
  const [branchInfo, setBranchInfo] = useState(null);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isAroModalOpen, setIsAroModalOpen] = useState(false);
  const [isDroModalOpen, setIsDroModalOpen] = useState(false);
  const [isHierarchyModalOpen, setIsHierarchyModalOpen] = useState(false);
  const [documentUrls, setDocumentUrls] = useState({});
  const [previewDoc, setPreviewDoc] = useState(null);
  const canEditBranch = hasPermission("branch-edit");

  const loadBranch = useCallback(async () => {
    if (!branchId) {
      setBranchInfo(null);
      return;
    }

    setError("");
    try {
      const branch = await branchService.getBranchById(branchId);
      setBranchInfo(branch);
    } catch (loadError) {
      setError(loadError?.message || "Failed to load branch.");
      setBranchInfo(null);
    }
  }, [branchId]);

  useEffect(() => {
    loadBranch();
  }, [loadBranch]);

  useEffect(() => {
    let cancelled = false;
    const loadUrls = async () => {
      if (!branchInfo) {
        setDocumentUrls({});
        return;
      }

      const paths = [
        { key: "seDocExpPath", path: branchInfo.seDocExpPath },
        { key: "laborDocExpPath", path: branchInfo.laborDocExpPath },
        { key: "rentalDocExpPath", path: branchInfo.rentalDocExpPath },
        { key: "othDocPath", path: branchInfo.othDocPath },
      ];

      const resolved = {};
      await Promise.all(
        paths.map(async ({ key, path }) => {
          if (!path) return;
          try {
            const url = await fileService.getSignedUrl(path);
            if (!cancelled && url) {
              resolved[key] = url;
            }
          } catch {
            // Ignore signed URL load failure
          }
        })
      );

      if (!cancelled) {
        setDocumentUrls(resolved);
      }
    };

    loadUrls();
    return () => {
      cancelled = true;
    };
  }, [branchInfo]);

  const handleBack = useCallback(() => {
    navigate(ROUTES.branchList);
  }, [navigate]);

  useEffect(() => {
    pageBreadcrumbBackHandler.set(handleBack);
    return () => pageBreadcrumbBackHandler.clear();
  }, [handleBack]);

  const handleSectionSaved = async (message) => {
    setSuccessMessage(message);
    await loadBranch();
  };

  const handleDone = () => {
    setSuccessMessage(`${branchInfo?.operationalName || "Branch"} saved successfully`);
    navigate(ROUTES.branchList);
  };

  const handleOpenPreview = async (title, filePath, existingUrl) => {
    let url = existingUrl;
    if (!url && filePath) {
      try {
        url = await fileService.getSignedUrl(filePath);
        if (url) {
          setDocumentUrls((prev) => ({ ...prev, [filePath]: url }));
        }
      } catch {
        setError("Failed to open file.");
        return;
      }
    }
    if (!url) {
      setError("Failed to open file.");
      return;
    }
    const fileName = getFileName(filePath);
    const isImg = isImageFile(filePath, fileName);
    const isPdf = isPdfFile(filePath, fileName);
    setPreviewDoc({ title, url, isPdf, isImage: isImg });
  };

  const renderDocumentItem = (path, name, label, pathKey) => {
    if (!path) {
      return (
        <Typography variant="subtitle1" sx={fieldValueSx}>
          N/A
        </Typography>
      );
    }

    const fileName = getFileName(path, name);
    const url = documentUrls[pathKey];
    const isImg = isImageFile(path, fileName);
    const isPdf = isPdfFile(path, fileName);

    return (
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mt: 0.5 }}>
        <Avatar
          variant="rounded"
          src={isImg && url ? url : undefined}
          alt={label}
          onClick={() => handleOpenPreview(label, path, url)}
          sx={{
            width: 44,
            height: 44,
            borderRadius: "6px",
            border: "1px solid #d0d5dd",
            bgcolor: "grey.100",
            flexShrink: 0,
            cursor: "pointer",
            "&:hover": { opacity: 0.85 },
          }}
        >
          {isPdf ? (
            <PictureAsPdfIcon fontSize="small" sx={{ color: "#727E84" }} />
          ) : (
            <ArticleIcon fontSize="small" sx={{ color: "#727E84" }} />
          )}
        </Avatar>
        <Link
          component="button"
          variant="subtitle1"
          onClick={() => handleOpenPreview(label, path, url)}
          underline="always"
          sx={{
            border: 0,
            background: "none",
            p: 0,
            font: "inherit",
            fontSize: "16px",
            fontWeight: 600,
            color: "#072e77",
            cursor: "pointer",
            textAlign: "left",
            lineHeight: "24px",
          }}
          title={fileName ? `View ${fileName}` : "View"}
        >
          View
        </Link>
      </Stack>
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
      {error ? (
        <Box sx={{ px: { xs: 2, md: 3 }, pt: 2, pb: 2 }}>
          <Alert severity="error">{error}</Alert>
        </Box>
      ) : null}
      {successMessage ? (
        <Box sx={{ px: { xs: 2, md: 3 }, pt: error ? 0 : 2, pb: 2 }}>
          <Alert severity="success" onClose={() => setSuccessMessage("")}>
            {successMessage}
          </Alert>
        </Box>
      ) : null}

      <Box sx={{ px: { xs: 2, md: 3 }, pt: error || successMessage ? 0 : 2, pb: 3 }}>
        <Paper elevation={0} sx={branchViewCardSx}>
          <Stack spacing={2.5} sx={{ p: 2.5 }}>
            <Typography variant="h5" color="text.primary" sx={sectionTitleSx}>
              Branch information
            </Typography>
            <Divider sx={{ borderColor: BRANCH_VIEW_DIVIDER_COLOR }} />

            <Grid container padding="0px 16px" rowSpacing={3}>
              <InfoItem label="Operational name / code" value={branchInfo?.operationalName} />
              <InfoItem label="Phone number operational" value={branchInfo?.phoneNumberOperational} />
              <InfoItem label="Phone number customer" value={branchInfo?.phoneNumberCustomer} />
              <InfoItem label="City" value={branchInfo?.companyBranchCity} />
              <InfoItem label="Address" value={branchInfo?.companyBranchAddress} />
              <InfoItem label="SE expiry" value={getDateLabel(branchInfo?.seDocExpDate)} />
              <Grid item xs={12} sm={6} md={3}>
                <Stack spacing={0} minWidth={0}>
                  <Typography variant="body2" sx={fieldLabelSx}>
                    SE document
                  </Typography>
                  {renderDocumentItem(branchInfo?.seDocExpPath, branchInfo?.seDocExpName, "SE document", "seDocExpPath")}
                </Stack>
              </Grid>
              <InfoItem label="Labour expiry" value={getDateLabel(branchInfo?.laborDocExpDate)} />
              <Grid item xs={12} sm={6} md={3}>
                <Stack spacing={0} minWidth={0}>
                  <Typography variant="body2" sx={fieldLabelSx}>
                    Labour document
                  </Typography>
                  {renderDocumentItem(branchInfo?.laborDocExpPath, branchInfo?.laborDocExpName, "Labour document", "laborDocExpPath")}
                </Stack>
              </Grid>
              <InfoItem label="Rental expiry" value={getDateLabel(branchInfo?.rentalDocExpDate)} />
              <Grid item xs={12} sm={6} md={3}>
                <Stack spacing={0} minWidth={0}>
                  <Typography variant="body2" sx={fieldLabelSx}>
                    Rental document
                  </Typography>
                  {renderDocumentItem(branchInfo?.rentalDocExpPath, branchInfo?.rentalDocExpName, "Rental document", "rentalDocExpPath")}
                </Stack>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Stack spacing={0} minWidth={0}>
                  <Typography variant="body2" sx={fieldLabelSx}>
                    Other document
                  </Typography>
                  {renderDocumentItem(branchInfo?.othDocPath, branchInfo?.othDocName, "Other document", "othDocPath")}
                </Stack>
              </Grid>
            </Grid>

            <Divider sx={{ borderColor: BRANCH_VIEW_DIVIDER_COLOR }} />
            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Tooltip title={!canEditBranch ? "You do not have permission to edit branch details" : ""}>
                <span>
                  <Button
                    variant="outlined"
                    onClick={() => branchInfo?.id && canEditBranch && navigate(`/branch-edit/${branchInfo.id}`)}
                    endIcon={<Edit />}
                    disabled={!branchInfo?.id || !canEditBranch}
                    sx={navyOutlinedButtonSx}
                  >
                    Edit
                  </Button>
                </span>
              </Tooltip>
            </Stack>
          </Stack>
        </Paper>
      </Box>

      <Box sx={{ px: { xs: 2, md: 3 }, pb: 3 }}>
        <Paper elevation={0} sx={branchViewCardSx}>
          <Stack spacing={2.5} sx={{ p: 2.5 }}>
            <Typography variant="h5" sx={sectionTitleSx}>
              {branchInfo?.operationalName ? `${branchInfo.operationalName} branch information` : "Branch details"}
            </Typography>
            <Divider sx={{ borderColor: BRANCH_VIEW_DIVIDER_COLOR }} />

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="h5" sx={sectionTitleSx}>
                ARO *
              </Typography>
            </Stack>
            <Divider sx={{ borderColor: BRANCH_VIEW_DIVIDER_COLOR }} />
            {!branchInfo?.aroCity ? (
              <Tooltip title={!canEditBranch ? "You do not have permission to edit branch details" : ""}>
                <span>
                  <Link
                    component="button"
                    variant="body2"
                    underline={canEditBranch ? "hover" : "none"}
                    disabled={!canEditBranch}
                    onClick={() => branchInfo?.id && canEditBranch && setIsAroModalOpen(true)}
                    sx={{ ...linkButtonSx, ...(canEditBranch ? {} : { color: "text.disabled", cursor: "not-allowed" }) }}
                  >
                    Add ARO
                  </Link>
                </span>
              </Tooltip>
            ) : (
              <Grid container spacing={2} alignItems="flex-start">
                <InfoItem label="City" value={branchInfo?.aroCity} />
                <InfoItem label="Name" value={branchInfo?.aroBranchName} />
                <InfoItem label="Address" value={branchInfo?.aroAddress} />
                <Grid item xs={12} sm={6} md={3}>
                  <Stack direction="row" justifyContent="flex-end">
                    <Tooltip title={!canEditBranch ? "You do not have permission to edit branch details" : ""}>
                      <span>
                        <IconButton
                          aria-label="Edit ARO"
                          disabled={!canEditBranch}
                          onClick={() => canEditBranch && setIsAroModalOpen(true)}
                          sx={{ color: canEditBranch ? "#072e77" : "text.disabled" }}
                        >
                          <Edit />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Stack>
                </Grid>
              </Grid>
            )}

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="h5" sx={sectionTitleSx}>
                DRO *
              </Typography>
            </Stack>
            <Divider sx={{ borderColor: BRANCH_VIEW_DIVIDER_COLOR }} />
            {!branchInfo?.droCity ? (
              <Tooltip title={!canEditBranch ? "You do not have permission to edit branch details" : ""}>
                <span>
                  <Link
                    component="button"
                    variant="body2"
                    underline={canEditBranch ? "hover" : "none"}
                    disabled={!canEditBranch}
                    onClick={() => branchInfo?.id && canEditBranch && setIsDroModalOpen(true)}
                    sx={{ ...linkButtonSx, ...(canEditBranch ? {} : { color: "text.disabled", cursor: "not-allowed" }) }}
                  >
                    Add DRO
                  </Link>
                </span>
              </Tooltip>
            ) : (
              <Grid container spacing={2} alignItems="flex-start">
                <InfoItem label="City" value={branchInfo?.droCity} />
                <InfoItem label="Name" value={branchInfo?.droBranchName} />
                <InfoItem label="Address" value={branchInfo?.droAddress} />
                <Grid item xs={12} sm={6} md={3}>
                  <Stack direction="row" justifyContent="flex-end">
                    <Tooltip title={!canEditBranch ? "You do not have permission to edit branch details" : ""}>
                      <span>
                        <IconButton
                          aria-label="Edit DRO"
                          disabled={!canEditBranch}
                          onClick={() => canEditBranch && setIsDroModalOpen(true)}
                          sx={{ color: canEditBranch ? "#072e77" : "text.disabled" }}
                        >
                          <Edit />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Stack>
                </Grid>
              </Grid>
            )}

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="h5" sx={sectionTitleSx}>
                Branch hierarchy
              </Typography>
            </Stack>
            <Divider sx={{ borderColor: BRANCH_VIEW_DIVIDER_COLOR }} />
            {!branchInfo?.subZone ? (
              <Tooltip title={!canEditBranch ? "You do not have permission to edit branch details" : ""}>
                <span>
                  <Link
                    component="button"
                    variant="body2"
                    underline={canEditBranch ? "hover" : "none"}
                    disabled={!canEditBranch}
                    onClick={() => branchInfo?.id && canEditBranch && setIsHierarchyModalOpen(true)}
                    sx={{ ...linkButtonSx, ...(canEditBranch ? {} : { color: "text.disabled", cursor: "not-allowed" }) }}
                  >
                    Add hierarchy
                  </Link>
                </span>
              </Tooltip>
            ) : (
              <Grid container spacing={2} alignItems="flex-start">
                <InfoItem label="Subzone" value={branchInfo?.subZone} />
                <InfoItem label="Zone" value={branchInfo?.zone} />
                <InfoItem label="State" value={branchInfo?.state} />
                <InfoItem label="Nation" value={branchInfo?.nation} />
                <Grid item xs={12}>
                  <Stack direction="row" justifyContent="flex-end">
                    <Tooltip title={!canEditBranch ? "You do not have permission to edit branch details" : ""}>
                      <span>
                        <IconButton
                          aria-label="Edit hierarchy"
                          disabled={!canEditBranch}
                          onClick={() => canEditBranch && setIsHierarchyModalOpen(true)}
                          sx={{ color: canEditBranch ? "#072e77" : "text.disabled" }}
                        >
                          <Edit />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Stack>
                </Grid>
              </Grid>
            )}

            <Divider sx={{ borderColor: BRANCH_VIEW_DIVIDER_COLOR }} />
            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Button
                variant="outlined"
                onClick={handleBack}
                sx={navyOutlinedButtonSx}
              >
                Back
              </Button>
              <Button
                variant="contained"
                endIcon={<ArrowForward />}
                onClick={handleDone}
                disabled={!branchInfo?.id}
                sx={brandContainedButtonSx}
              >
                Done
              </Button>
            </Stack>
          </Stack>
        </Paper>
      </Box>

      <BranchAroModal
        open={isAroModalOpen}
        branchInfo={branchInfo}
        onClose={() => setIsAroModalOpen(false)}
        onSaved={handleSectionSaved}
      />
      <BranchDroModal
        open={isDroModalOpen}
        branchInfo={branchInfo}
        onClose={() => setIsDroModalOpen(false)}
        onSaved={handleSectionSaved}
      />
      <BranchHierarchyModal
        open={isHierarchyModalOpen}
        branchInfo={branchInfo}
        onClose={() => setIsHierarchyModalOpen(false)}
        onSaved={handleSectionSaved}
      />

      <DocumentPreviewDialog doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </Box>
  );
};

export default BranchViewSection;

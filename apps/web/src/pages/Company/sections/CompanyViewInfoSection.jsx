import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Alert,
  Avatar,
  Box,
  Button,
  Divider,
  Grid,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Edit from "@mui/icons-material/Edit";
import ImageIcon from "@mui/icons-material/Image";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import { companyService } from "../../../services/company/companyService";
import { departmentService } from "../../../services/department/departmentService";
import { fileService } from "../../../services/file/fileService";
import { ROUTES } from "../../../utils/constants";
import { hasPermission } from "../../../utils/permissionUtils";
import CompanyDepartmentSection from "./CompanyDepartmentSection";
import CompanyOrgHierarchySection from "./CompanyOrgHierarchySection";
import { isUsableStoredPath, loadStoredDocumentPreviews } from "./companyDocuments";
import { DocumentPreviewDialog } from "../../../components/shared/DocumentPreviewDialog";

const COMPANY_VIEW_CARD_SHADOW = "0px 2px 6px 0px rgba(0, 0, 0, 0.2)";
const COMPANY_VIEW_DIVIDER_COLOR = "#222B4533";
const COMPANY_VIEW_VALUE_COLOR = "#222B45";
const COMPANY_VIEW_LABEL_COLOR = "#546E7A";

const companyViewCardSx = {
  borderRadius: "8px",
  boxShadow: COMPANY_VIEW_CARD_SHADOW,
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
  color: COMPANY_VIEW_LABEL_COLOR,
  lineHeight: "20px",
};

const fieldValueSx = {
  fontSize: 16,
  fontWeight: 600,
  color: COMPANY_VIEW_VALUE_COLOR,
  lineHeight: "24px",
  wordBreak: "break-word",
};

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

const documentCaptionSx = {
  fontSize: 14,
  fontWeight: 400,
  color: COMPANY_VIEW_LABEL_COLOR,
  lineHeight: "20px",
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

/**
 * Thumbnail + caption (e.g. "GST-765456789") shown in place of a plain field.
 * Clicking the thumbnail opens the in-app preview; without an uploaded file it shows a grey placeholder.
 */
const DocumentItem = ({ caption, preview, onOpen }) => {
  const hasFile = Boolean(preview?.previewUrl);
  const isImage = hasFile && preview.mimeType?.startsWith("image/");
  const isPdf = hasFile && preview.mimeType === "application/pdf";

  return (
    <Grid item xs={12} sm={6} md={3}>
      <Stack direction="row" spacing={1.5} alignItems="center" minWidth={0}>
        <Avatar
          component={hasFile ? "button" : "div"}
          type={hasFile ? "button" : undefined}
          variant="rounded"
          src={isImage ? preview.previewUrl : undefined}
          alt={caption}
          aria-label={hasFile ? `Preview ${caption}` : undefined}
          onClick={hasFile ? () => onOpen({ title: caption, url: preview.previewUrl, isImage, isPdf }) : undefined}
          sx={{
            width: 44,
            height: 44,
            p: 0,
            borderRadius: "4px",
            border: "none",
            bgcolor: "#9E9E9E",
            flexShrink: 0,
            cursor: hasFile ? "pointer" : "default",
            "&:hover": hasFile ? { opacity: 0.85 } : undefined,
            "& .MuiAvatar-img": { objectFit: "cover" },
          }}
        >
          {isPdf ? (
            <PictureAsPdfIcon sx={{ color: "#FFFFFF" }} />
          ) : (
            <ImageIcon sx={{ color: "#FFFFFF" }} />
          )}
        </Avatar>
        <Typography variant="body2" sx={documentCaptionSx}>
          {caption}
        </Typography>
      </Stack>
    </Grid>
  );
};

const CompanyViewInfoSection = () => {
  const navigate = useNavigate();
  const [companyInfo, setCompanyInfo] = useState(null);
  const [logoSrc, setLogoSrc] = useState("");
  const [documentPreviews, setDocumentPreviews] = useState({});
  const [previewDoc, setPreviewDoc] = useState(null);
  const [departmentInfo, setDepartmentInfo] = useState([]);
  const [error, setError] = useState("");
  const canEditCompany = hasPermission("companyprofile-edit");

  const loadCompanyAndDepartments = useCallback(async () => {
    setError("");
    try {
      const [company, departments] = await Promise.all([
        companyService.getCompanyConfig(),
        departmentService.getDepartments(),
      ]);

      setCompanyInfo(company);
      setDepartmentInfo(departments);

      if (company?.companyLogoPath) {
        try {
          const signedUrl = await fileService.getSignedUrl(company.companyLogoPath);
          setLogoSrc(signedUrl || "");
        } catch {
          setLogoSrc("");
        }
      } else {
        setLogoSrc("");
      }

      setDocumentPreviews(await loadStoredDocumentPreviews(company));
    } catch (loadError) {
      setError(loadError?.message || "Failed to load company profile.");
      setCompanyInfo(null);
      setDepartmentInfo([]);
      setLogoSrc("");
      setDocumentPreviews({});
    }
  }, []);

  useEffect(() => {
    loadCompanyAndDepartments();
  }, [loadCompanyAndDepartments]);

  const companyEdit = () => {
    navigate(ROUTES.companyEdit);
  };

  const getDateLabel = (dateval) => {
    if (!dateval) {
      return "N/A";
    }

    const createdAt = new Date(dateval);
    if (Number.isNaN(createdAt.getTime())) {
      return String(dateval);
    }

    return `${createdAt.getDate()}/${createdAt.getMonth() + 1}/${createdAt.getFullYear()}`;
  };

  // "<label>-<value>", or just the label when there is no value.
  const caption = (label, value) => (value && value !== "N/A" ? `${label}-${value}` : label);
  const renderDocument = (pathKey, captionText) => (
    <DocumentItem caption={captionText} preview={documentPreviews[pathKey]} onOpen={setPreviewDoc} />
  );
  const logoPreview = logoSrc ? { previewUrl: logoSrc, mimeType: "image/*" } : null;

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

      <Box sx={{ px: { xs: 2, md: 3 }, pt: error ? 0 : 2, pb: 3 }}>
        <Paper
          elevation={0}
          sx={companyViewCardSx}
        >
          <Stack spacing={2.5} sx={{ p: 2.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
              <Typography variant="h5" color="text.primary" sx={sectionTitleSx}>
                Company Details
              </Typography>
              {logoSrc ? (
                <Box
                  component="img"
                  src={logoSrc}
                  alt="Company logo"
                  sx={{ height: 48, maxWidth: 140, objectFit: "contain" }}
                />
              ) : null}
            </Stack>
            <Divider sx={{ borderColor: COMPANY_VIEW_DIVIDER_COLOR }} />

            <Grid container padding="0px 16px" rowSpacing={3}>
              <InfoItem label="Company Name" value={companyInfo?.companyName} />
              <InfoItem label="Operation Name" value={companyInfo?.companyOperationName} />
              <InfoItem label="Company Type" value={companyInfo?.companyType} />
              <InfoItem label="City" value={companyInfo?.companyCity} />
              <InfoItem label="Address" value={companyInfo?.companyAddress} />
              {renderDocument("mcaPath", caption("MCA", companyInfo?.mcaNumber))}
              {renderDocument("panPath", caption("PAN", companyInfo?.panNumber))}
              {renderDocument("gstPath", caption("GST", companyInfo?.gstNumber))}
              {renderDocument("tanPath", caption("TAN certificate", companyInfo?.tanNumber))}
              {renderDocument("seExpPath", caption("Shop and establishment", companyInfo?.seExpDate && getDateLabel(companyInfo.seExpDate)))}
              {renderDocument("labourExpPath", caption("Labor certificate", companyInfo?.labourExpDate && getDateLabel(companyInfo.labourExpDate)))}
              {renderDocument("rentalExpPath", caption("Rental certificate", companyInfo?.rentalExpDate && getDateLabel(companyInfo.rentalExpDate)))}
              <InfoItem label="Web Address" value={companyInfo?.websiteAddress} />
              <DocumentItem caption="Logo" preview={logoPreview} onOpen={setPreviewDoc} />
              <InfoItem label="CIN Number" value={companyInfo?.cinNumber} />
              {renderDocument("othDocPath", caption("Other Docs", companyInfo?.othDocPathName || (isUsableStoredPath(companyInfo?.othDocPath) ? String(companyInfo.othDocPath).split("/").pop() : "")))}
            </Grid>

            <Divider sx={{ borderColor: COMPANY_VIEW_DIVIDER_COLOR }} />
            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Tooltip title={!canEditCompany ? "You do not have permission to edit company profile" : ""}>
                <span>
                  <Button
                    variant="outlined"
                    disabled={!canEditCompany}
                    onClick={() => {
                      if (!canEditCompany) return;
                      companyEdit();
                    }}
                    endIcon={<Edit />}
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
        <Paper
          elevation={0}
          sx={companyViewCardSx}
        >
          <Accordion elevation={0} disableGutters sx={{ "&:before": { display: "none" }, bgcolor: "transparent" }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="h5" sx={sectionTitleSx}>
                Department
              </Typography>
            </AccordionSummary>
            <Divider sx={{ borderColor: COMPANY_VIEW_DIVIDER_COLOR }} />
            <AccordionDetails>
              <CompanyDepartmentSection departmentInfo={departmentInfo} />
            </AccordionDetails>
          </Accordion>
        </Paper>
      </Box>

      <Box sx={{ px: { xs: 2, md: 3 }, pb: 3 }}>
        <Paper
          elevation={0}
          sx={companyViewCardSx}
        >
          <Accordion elevation={0} disableGutters sx={{ "&:before": { display: "none" }, bgcolor: "transparent" }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="h5" sx={sectionTitleSx}>
                Organization Hierarchy
              </Typography>
            </AccordionSummary>
            <Divider sx={{ borderColor: COMPANY_VIEW_DIVIDER_COLOR }} />
            <AccordionDetails>
              <CompanyOrgHierarchySection />
            </AccordionDetails>
          </Accordion>
        </Paper>
      </Box>
      <DocumentPreviewDialog doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </Box>
  );
};

export default CompanyViewInfoSection;

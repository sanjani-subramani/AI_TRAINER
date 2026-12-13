import { useEffect, useState } from "react";
import ArticleIcon from "@mui/icons-material/Article";
import CloseIcon from "@mui/icons-material/Close";
import {
  Avatar,
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

export const EMPLOYEE_VIEW_CARD_SHADOW = "0px 2px 6px 0px rgba(0, 0, 0, 0.2)";
export const EMPLOYEE_VIEW_DIVIDER_COLOR = "#222B4533";

const formatPhoneNumber = (value) => {
  const digits = String(value ?? "").replace(/\D/g, "").slice(-10);
  return digits ? `+91 ${digits}` : "";
};

const formatDate = (isoValue) => {
  if (!isoValue) {
    return "";
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
};

const formatCurrency = (value) => {
  if (value === undefined || value === null || value === "") {
    return "";
  }
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric.toLocaleString("en-IN") : String(value);
};

export const PersonalInfoRecapSection = ({ snapshot, phoneNumber }) => {
  const [previewDoc, setPreviewDoc] = useState(null);
  const [resolvedUrls, setResolvedUrls] = useState({});

  useEffect(() => {
    if (!snapshot?.uploadedFiles) return;

    let isMounted = true;
    const resolve = async () => {
      const { fileService } = await import("../../../services/file/fileService");
      const result = {};
      const fields = ["aadhaar", "pan", "profilePhoto", "signature"];
      
      const promises = [];

      fields.forEach((field) => {
        const file = snapshot.uploadedFiles[field];
        if (!file) return;
        const rawUrl = file.previewUrl || file.fileUrl;
        if (!rawUrl) return;

        promises.push(
          (async () => {
            if (rawUrl.startsWith("http") || rawUrl.startsWith("blob:") || rawUrl.startsWith("data:")) {
              result[field] = rawUrl;
            } else {
              try {
                const signed = await fileService.getSignedUrl(rawUrl);
                result[field] = signed || rawUrl;
              } catch {
                result[field] = rawUrl;
              }
            }
          })()
        );
      });

      if (snapshot.otherDocuments) {
        Object.entries(snapshot.otherDocuments).forEach(([docType, doc]) => {
          const rawUrl = doc?.previewUrl || doc?.fileUrl;
          if (!rawUrl) return;
          
          promises.push(
            (async () => {
              if (rawUrl.startsWith("http") || rawUrl.startsWith("blob:") || rawUrl.startsWith("data:")) {
                result[`other_${docType}`] = rawUrl;
              } else {
                try {
                  const signed = await fileService.getSignedUrl(rawUrl);
                  result[`other_${docType}`] = signed || rawUrl;
                } catch {
                  result[`other_${docType}`] = rawUrl;
                }
              }
            })()
          );
        });
      }

      await Promise.all(promises);

      if (isMounted) {
        setResolvedUrls(result);
      }
    };

    resolve();
    return () => {
      isMounted = false;
    };
  }, [snapshot?.uploadedFiles]);

  if (!snapshot) {
    return null;
  }

  const uploadedFiles = snapshot.uploadedFiles || {};
  const otherDocs = snapshot.otherDocuments || {};
  const occupation = snapshot.occupation || "Employee";
  const employmentSectionTitle =
    occupation === "Other"
      ? "Other occupation Details"
      : occupation === "Business"
      ? "Business Details"
      : "Employee details";

  const handleOpenDoc = (title, url) => {
    if (url) {
      setPreviewDoc({ title, url });
    }
  };

  const aadhaarUrl = resolvedUrls.aadhaar || uploadedFiles.aadhaar?.previewUrl || uploadedFiles.aadhaar?.fileUrl || "";
  const panUrl = resolvedUrls.pan || uploadedFiles.pan?.previewUrl || uploadedFiles.pan?.fileUrl || "";
  const photoUrl = resolvedUrls.profilePhoto || uploadedFiles.profilePhoto?.previewUrl || uploadedFiles.profilePhoto?.fileUrl || "";
  const signatureUrl = resolvedUrls.signature || uploadedFiles.signature?.previewUrl || uploadedFiles.signature?.fileUrl || "";

  return (
    <>
      <Paper
        elevation={0}
        sx={{
          borderRadius: "8px",
          boxShadow: EMPLOYEE_VIEW_CARD_SHADOW,
          bgcolor: "#ffffff",
          overflow: "hidden",
        }}
      >
        {/* Section 1: Personal information */}
        <Box
          sx={{
            px: 3,
            py: 1.75,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Typography
            variant="h6"
            sx={{
              fontWeight: 600,
              fontSize: 16,
              color: "#222B45",
              textAlign: "left",
            }}
          >
            Personal information
          </Typography>
          <Button
            size="small"
            variant="contained"
            disableElevation
            sx={{
              bgcolor: "#072e77",
              color: "#ffffff",
              textTransform: "none",
              fontSize: "12px",
              fontWeight: 600,
              px: 1.5,
              py: 0.25,
              minWidth: 0,
              height: 26,
              borderRadius: "4px",
              "&:hover": { bgcolor: "#05235c", boxShadow: "none" },
            }}
          >
            Individual
          </Button>
        </Box>
        <Divider sx={{ borderColor: EMPLOYEE_VIEW_DIVIDER_COLOR }} />
        <Box sx={{ px: 3, py: 2.5 }}>
          <Grid container spacing={3}>
            {/* Mobile number */}
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Mobile number
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {formatPhoneNumber(phoneNumber) || "-"}
                </Typography>
              </Stack>
            </Grid>

            {/* Aadhaar */}
            <Grid item xs={12} sm={6} md={3}>
              {aadhaarUrl || snapshot.aadhaarNumber ? (
                <Stack direction="row" spacing={1.5} alignItems="center" textAlign="left">
                  <Avatar
                    variant="rounded"
                    src={aadhaarUrl}
                    sx={{ width: 44, height: 44, bgcolor: "grey.100", border: "1px solid #d0d5dd", flexShrink: 0 }}
                  >
                    <ArticleIcon fontSize="small" sx={{ color: "#727E84" }} />
                  </Avatar>
                  <Stack spacing={0.25} minWidth={0}>
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Aadhaar
                    </Typography>
                    <Typography
                      variant="subtitle1"
                      onClick={aadhaarUrl ? () => handleOpenDoc("Aadhaar", aadhaarUrl) : undefined}
                      sx={{
                        color: aadhaarUrl ? "#2f80ed" : "#222B45",
                        fontSize: "14px",
                        fontWeight: 600,
                        textDecoration: aadhaarUrl ? "underline" : "none",
                        cursor: aadhaarUrl ? "pointer" : "default",
                      }}
                    >
                      {snapshot.aadhaarNumber || "View"}
                    </Typography>
                  </Stack>
                </Stack>
              ) : (
                <Stack spacing={0.5} textAlign="left">
                  <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                    Aadhaar
                  </Typography>
                  <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                    -
                  </Typography>
                </Stack>
              )}
            </Grid>

            {/* Name */}
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Name
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {[snapshot.title, snapshot.name].filter(Boolean).join(". ") || "-"}
                </Typography>
              </Stack>
            </Grid>

            {/* Relation */}
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  {snapshot.relationPrefix || "S/o"}
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {snapshot.relationName || "-"}
                </Typography>
              </Stack>
            </Grid>

            {/* Gender */}
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Gender
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {snapshot.gender || "-"}
                </Typography>
              </Stack>
            </Grid>

            {/* Date of Birth */}
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Date of Birth
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {formatDate(snapshot.dateOfBirth) || "-"}
                </Typography>
              </Stack>
            </Grid>

            {/* Age */}
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Age
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {snapshot.age || "-"}
                </Typography>
              </Stack>
            </Grid>

            {/* Created branch */}
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Created branch
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {snapshot.createdBranch || "-"}
                </Typography>
              </Stack>
            </Grid>

            {/* PAN number */}
            <Grid item xs={12} sm={6} md={3}>
              {panUrl || snapshot.panNumber ? (
                <Stack direction="row" spacing={1.5} alignItems="center" textAlign="left">
                  <Avatar
                    variant="rounded"
                    src={panUrl}
                    sx={{ width: 44, height: 44, bgcolor: "grey.100", border: "1px solid #d0d5dd", flexShrink: 0 }}
                  >
                    <ArticleIcon fontSize="small" sx={{ color: "#727E84" }} />
                  </Avatar>
                  <Stack spacing={0.25} minWidth={0}>
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      PAN number
                    </Typography>
                    <Typography
                      variant="subtitle1"
                      onClick={panUrl ? () => handleOpenDoc("PAN", panUrl) : undefined}
                      sx={{
                        color: panUrl ? "#2f80ed" : "#222B45",
                        fontSize: "14px",
                        fontWeight: 600,
                        textDecoration: panUrl ? "underline" : "none",
                        cursor: panUrl ? "pointer" : "default",
                      }}
                    >
                      {snapshot.panNumber || "View"}
                    </Typography>
                  </Stack>
                </Stack>
              ) : (
                <Stack spacing={0.5} textAlign="left">
                  <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                    PAN number
                  </Typography>
                  <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                    -
                  </Typography>
                </Stack>
              )}
            </Grid>

            {/* Occupation */}
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Occupation
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {snapshot.occupation || "Employee"}
                </Typography>
              </Stack>
            </Grid>

            {/* Annual income */}
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Annual income
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {formatCurrency(snapshot.annualIncome) || "-"}
                </Typography>
              </Stack>
            </Grid>

            {/* Email */}
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Email-id
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600, wordBreak: "break-all" }}>
                  {snapshot.email || "-"}
                </Typography>
              </Stack>
            </Grid>

            {/* Alternate phone number */}
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Alternate phone number
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {formatPhoneNumber(snapshot.altPhoneNumber) || "-"}
                </Typography>
              </Stack>
            </Grid>

            {/* User Profile Photo */}
            {photoUrl ? (
              <Grid item xs={12} sm={6} md={3}>
                <Stack direction="row" spacing={1.5} alignItems="center" textAlign="left">
                  <Avatar
                    variant="rounded"
                    src={photoUrl}
                    sx={{ width: 44, height: 44, bgcolor: "grey.100", border: "1px solid #d0d5dd", flexShrink: 0 }}
                  >
                    <ArticleIcon fontSize="small" sx={{ color: "#727E84" }} />
                  </Avatar>
                  <Stack spacing={0.25} minWidth={0}>
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Profile photo
                    </Typography>
                    <Typography
                      variant="subtitle1"
                      onClick={() => handleOpenDoc("Profile photo", photoUrl)}
                      sx={{
                        color: "#2f80ed",
                        fontSize: "14px",
                        fontWeight: 600,
                        textDecoration: "underline",
                        cursor: "pointer",
                      }}
                    >
                      View
                    </Typography>
                  </Stack>
                </Stack>
              </Grid>
            ) : null}

            {/* User Signature */}
            {signatureUrl ? (
              <Grid item xs={12} sm={6} md={3}>
                <Stack direction="row" spacing={1.5} alignItems="center" textAlign="left">
                  <Avatar
                    variant="rounded"
                    src={signatureUrl}
                    sx={{ width: 44, height: 44, bgcolor: "grey.100", border: "1px solid #d0d5dd", flexShrink: 0 }}
                  >
                    <ArticleIcon fontSize="small" sx={{ color: "#727E84" }} />
                  </Avatar>
                  <Stack spacing={0.25} minWidth={0}>
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Signature
                    </Typography>
                    <Typography
                      variant="subtitle1"
                      onClick={() => handleOpenDoc("Signature", signatureUrl)}
                      sx={{
                        color: "#2f80ed",
                        fontSize: "14px",
                        fontWeight: 600,
                        textDecoration: "underline",
                        cursor: "pointer",
                      }}
                    >
                      View
                    </Typography>
                  </Stack>
                </Stack>
              </Grid>
            ) : null}

            {/* Other Documents */}
            {Object.entries(otherDocs).map(([docType, doc]) => {
              const url = resolvedUrls[`other_${docType}`] || doc?.previewUrl || doc?.fileUrl;
              return (
                <Grid item xs={12} sm={6} md={3} key={docType}>
                  <Stack direction="row" spacing={1.5} alignItems="center" textAlign="left">
                    <Avatar
                      variant="rounded"
                      src={url}
                      sx={{ width: 44, height: 44, bgcolor: "grey.100", border: "1px solid #d0d5dd", flexShrink: 0 }}
                    >
                      <ArticleIcon fontSize="small" sx={{ color: "#727E84" }} />
                    </Avatar>
                    <Stack spacing={0.25} minWidth={0}>
                      <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                        {docType}
                      </Typography>
                      <Typography
                        variant="subtitle1"
                        onClick={url ? () => handleOpenDoc(docType, url) : undefined}
                        sx={{
                          color: url ? "#2f80ed" : "#222B45",
                          fontSize: "14px",
                          fontWeight: 600,
                          textDecoration: url ? "underline" : "none",
                          cursor: url ? "pointer" : "default",
                        }}
                      >
                        {doc?.fileName || "View"}
                      </Typography>
                    </Stack>
                  </Stack>
                </Grid>
              );
            })}
          </Grid>
        </Box>

        {/* Section 2: Permanent address */}
        <Box sx={{ px: 3, py: 1.75 }}>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 600,
              fontSize: 16,
              color: "#222B45",
              textAlign: "left",
            }}
          >
            Permanent address
          </Typography>
        </Box>
        <Divider sx={{ borderColor: EMPLOYEE_VIEW_DIVIDER_COLOR }} />
        <Box sx={{ px: 3, py: 2.5 }}>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Res.Door No.
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {snapshot.streetValues?.doorNo || "-"}
                </Typography>
              </Stack>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Land mark
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {snapshot.streetValues?.landmark || "-"}
                </Typography>
              </Stack>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Street
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {snapshot.streetValues?.address || "-"}
                </Typography>
              </Stack>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Pin code
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {snapshot.streetValues?.pincode || "-"}
                </Typography>
              </Stack>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  City
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {snapshot.streetValues?.city || "-"}
                </Typography>
              </Stack>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  District
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {snapshot.regionValues?.district || "-"}
                </Typography>
              </Stack>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  State
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {snapshot.regionValues?.state || "-"}
                </Typography>
              </Stack>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Stack spacing={0.5} textAlign="left">
                <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                  Country
                </Typography>
                <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                  {snapshot.regionValues?.country || "India"}
                </Typography>
              </Stack>
            </Grid>
          </Grid>
        </Box>

        {/* Additional Addresses (if any) */}
        {snapshot.additionalAddresses?.map((entry) => (
          <Box key={entry.type}>
            <Box sx={{ px: 3, py: 1.75 }}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 600,
                  fontSize: 16,
                  color: "#222B45",
                  textAlign: "left",
                }}
              >
                {entry.type} address
              </Typography>
            </Box>
            <Divider sx={{ borderColor: EMPLOYEE_VIEW_DIVIDER_COLOR }} />
            <Box sx={{ px: 3, py: 2.5 }}>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Door No.
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {entry.street?.doorNo || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Land mark
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {entry.street?.landmark || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Street
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {entry.street?.address || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Pin code
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {entry.street?.pincode || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      City
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {entry.street?.city || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      District
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {entry.region?.district || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      State
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {entry.region?.state || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Country
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {entry.region?.country || "India"}
                    </Typography>
                  </Stack>
                </Grid>
              </Grid>
            </Box>
          </Box>
        ))}

        {/* Section 3: Employment details (fields depend on the selected occupation) */}
        <Box sx={{ px: 3, py: 1.75 }}>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 600,
              fontSize: 16,
              color: "#222B45",
              textAlign: "left",
            }}
          >
            {employmentSectionTitle}
          </Typography>
        </Box>
        <Divider sx={{ borderColor: EMPLOYEE_VIEW_DIVIDER_COLOR }} />
        <Box sx={{ px: 3, py: 2.5 }}>
          <Grid container spacing={3}>
            {occupation === "Business" ? (
              <>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Firm Name
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {snapshot.businessValues?.firm || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Nature of business
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {snapshot.businessValues?.nature || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Annual turnover
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {formatCurrency(snapshot.businessValues?.turnOver) || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      GST number
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {snapshot.businessValues?.gstNumber || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Document type
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {snapshot.businessValues?.documentType || "-"}
                    </Typography>
                  </Stack>
                </Grid>
              </>
            ) : occupation === "Other" ? (
              <>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Occupation
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {snapshot.otherValues?.description || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Nature of occupation
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {snapshot.otherValues?.nature || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Annual turnover
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {formatCurrency(snapshot.otherValues?.turnOver) || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Document type
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {snapshot.otherValues?.documentType || "-"}
                    </Typography>
                  </Stack>
                </Grid>
              </>
            ) : (
              <>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Type of employment
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {snapshot.positionValues?.type || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Department or company name
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {snapshot.positionValues?.department || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Designation
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {snapshot.positionValues?.designation || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Ctc
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {formatCurrency(snapshot.positionValues?.ctc) || "-"}
                    </Typography>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Stack spacing={0.5} textAlign="left">
                    <Typography variant="body2" sx={{ color: "#727E84", fontSize: "13px", fontWeight: 400 }}>
                      Net Salary
                    </Typography>
                    <Typography variant="subtitle1" sx={{ color: "#222B45", fontSize: "14px", fontWeight: 600 }}>
                      {formatCurrency(snapshot.netSalary) || "-"}
                    </Typography>
                  </Stack>
                </Grid>
              </>
            )}
          </Grid>
        </Box>
      </Paper>

      {/* Document Image Preview Dialog */}
      <Dialog
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: "12px", overflow: "hidden" } }}
      >
        <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pb: 1 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <ArticleIcon color="primary" />
            <Typography variant="subtitle1" fontWeight={600}>
              {previewDoc?.title || "Document Preview"}
            </Typography>
          </Stack>
          <IconButton size="small" onClick={() => setPreviewDoc(null)} aria-label="Close preview">
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent
          dividers
          sx={{
            p: 2,
            minHeight: 260,
            bgcolor: "grey.50",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {previewDoc?.url ? (
            <Box
              component="img"
              src={previewDoc.url}
              alt={previewDoc.title}
              sx={{ maxWidth: "100%", maxHeight: "65vh", objectFit: "contain", borderRadius: "6px" }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default PersonalInfoRecapSection;

import { useEffect, useRef, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { grey } from "@mui/material/colors";
import signatureIcon from "../../../assets/images/SignatureIcon.png";
import CloseIcon from "@mui/icons-material/Close";
import ArticleIcon from "@mui/icons-material/Article";
import CameraAltIcon from "@mui/icons-material/CameraAlt";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import {
  EMPLOYEE_EDIT_DENIED_TOOLTIP,
  EmployeeViewDetailItem,
  EMPLOYEE_VIEW_VALUE_COLOR,
  employeeViewProfileCardSx,
} from "./EmployeeViewSectionCard";
import { hasPermission } from "../../../utils/permissionUtils";

const navyOutlinedButtonSx = {
  textTransform: "none",
  color: "#072e77",
  borderColor: "#072e77",
  fontWeight: 600,
  borderRadius: "4px",
  "&:hover": {
    bgcolor: "rgba(7, 46, 119, 0.04)",
    borderColor: "#072e77",
  },
};

const maskAadhaar = (value) => {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (digits.length < 12) {
    return digits || "";
  }
  return `${"*".repeat(8)}${digits.slice(8, 12)}`;
};

const maskPan = (value) => {
  const pan = String(value ?? "").trim();
  if (pan.length < 10) {
    return pan || "";
  }
  return `${"*".repeat(6)}${pan.slice(6, 10)}`;
};

const formatPhoneNumber = (value) => {
  const digits = String(value ?? "").replace(/\D/g, "").slice(-10);
  return digits ? `+91 ${digits}` : "";
};

const formatDisplayName = (employee, personalInfo) => {
  const name = String(
    personalInfo?.name || employee?.employeeName || employee?.name || "",
  )
    .trim()
    .toUpperCase();
  if (!name) {
    return "Employee";
  }
  const salutation = String(personalInfo?.salutation ?? "")
    .replace(/\.$/, "")
    .trim();
  return salutation ? `${salutation}. ${name}` : name;
};

export const EmployeeViewHeaderSection = ({
  employee,
  personalInfo = null,
  leadCount = 0,
  profilePhotoUrl = "",
  signatureUrl = "",
  onSaveSection = null,
}) => {
  const [previewDoc, setPreviewDoc] = useState(null);
  const [documentError, setDocumentError] = useState("");
  const [photoLoadFailed, setPhotoLoadFailed] = useState(false);
  const photoInputRef = useRef(null);
  const signatureInputRef = useRef(null);

  // Photo/signature upload, change and delete need employee-edit; viewing an existing file does not.
  const isEditable = typeof onSaveSection === "function";
  const canEdit = isEditable && hasPermission("employee-edit");
  const memberId = personalInfo?.memberId;
  const showPhotoImage = Boolean(profilePhotoUrl) && !photoLoadFailed;

  useEffect(() => {
    setPhotoLoadFailed(false);
  }, [profilePhotoUrl]);

  const uploadAndSaveDocument = async (file, fileType, docType) => {
    setDocumentError("");
    try {
      if (!memberId) {
        throw new Error("Member is not loaded yet.");
      }
      const { fileService } = await import("../../../services/file/fileService");
      const uploadResult = await fileService.uploadFile(memberId, fileType, file);
      const fileUrl = uploadResult?.fileUrl || "";
      await onSaveSection((individual) => {
        individual.document = Array.isArray(individual.document) ? individual.document : [];
        const existingIndex = individual.document.findIndex((doc) => doc?.type === docType);
        const entry = { type: docType, number: "NA", location: fileUrl };
        if (existingIndex >= 0) {
          individual.document[existingIndex] = entry;
        } else {
          individual.document.push(entry);
        }
        return individual;
      });
    } catch (uploadError) {
      setDocumentError(uploadError?.message || "Failed to upload file.");
    }
  };

  const deleteDocument = async (docType) => {
    setDocumentError("");
    try {
      await onSaveSection((individual) => {
        individual.document = (individual.document || []).filter((doc) => doc?.type !== docType);
        return individual;
      });
    } catch (deleteError) {
      setDocumentError(deleteError?.message || "Failed to delete file.");
    }
  };

  const handlePhotoFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    await uploadAndSaveDocument(file, "profilePhoto", "PHOTO");
  };

  const handleSignatureFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    await uploadAndSaveDocument(file, "signature", "SIGNATURE");
  };

  const handlePhotoClick = () => {
    if (showPhotoImage) {
      setPreviewDoc({ title: "Profile Photo", url: profilePhotoUrl, type: "PHOTO" });
    } else if (canEdit) {
      photoInputRef.current?.click();
    }
  };

  const handleDeletePhoto = async () => {
    setPreviewDoc(null);
    await deleteDocument("PHOTO");
  };

  const handleSignatureButtonClick = () => {
    if (signatureUrl) {
      setPreviewDoc({ title: "Signature", url: signatureUrl, type: "SIGNATURE" });
    } else if (canEdit) {
      signatureInputRef.current?.click();
    }
  };

  const handleDeleteSignature = async () => {
    setPreviewDoc(null);
    await deleteDocument("SIGNATURE");
  };

  const displayName = formatDisplayName(employee, personalInfo);
  const avatarLetter = displayName.replace(/^(MR|MS|MRS|DR)\.\s*/i, "").charAt(0) || "E";
  const phoneNumber =
    formatPhoneNumber(personalInfo?.phoneNumber || employee?.phoneNumber) ||
    employee?.phoneNumber ||
    "";

  const summaryFields = [
    { label: "Mobile number", value: phoneNumber },
    { label: "Aadhar Card No", value: maskAadhaar(personalInfo?.aadhaarNumber) },
    { label: "PAN Number", value: maskPan(personalInfo?.panNumber) || "-" },
    { label: "Gender", value: personalInfo?.gender },
    { label: "Date of Birth", value: personalInfo?.dateOfBirth },
    { label: "Employee ID", value: employee?.employeeId },
    { label: "Department", value: employee?.department },
    { label: "Number of leads", value: String(leadCount) },
  ];

  return (
    <>
      <Paper elevation={0} sx={{ ...employeeViewProfileCardSx, p: 3 }}>
        <Grid container spacing={16} alignItems="flex-start">
          <Grid item xs="auto">
            <Stack spacing={1.5} alignItems="center" sx={{ width: 240 }}>
              <Box
                sx={{ position: "relative", width: 240, cursor: showPhotoImage || canEdit ? "pointer" : "default" }}
                onClick={handlePhotoClick}
              >
                {showPhotoImage ? (
                  <Box
                    component="img"
                    src={profilePhotoUrl}
                    alt="Profile"
                    onError={() => setPhotoLoadFailed(true)}
                    sx={{
                      width: 240,
                      height: 160,
                      borderRadius: 1,
                      objectFit: "cover",
                      border: "1px solid #e0e0e0",
                      bgcolor: "grey.50",
                    }}
                  />
                ) : (
                  <Avatar
                    variant="rounded"
                    sx={{
                      width: 240,
                      height: 160,
                      borderRadius: 1,
                      bgcolor: grey[500],
                      fontSize: 56,
                      border: "1px solid #e0e0e0",
                    }}
                  >
                    {avatarLetter}
                  </Avatar>
                )}
                {isEditable && (
                  <Tooltip title={!canEdit ? EMPLOYEE_EDIT_DENIED_TOOLTIP : ""}>
                    <Box
                      component="span"
                      sx={{ position: "absolute", bottom: 6, right: 6 }}
                      onClick={(event) => event.stopPropagation()}
                    >
                      <IconButton
                        size="small"
                        disabled={!canEdit}
                        aria-label={showPhotoImage ? "Edit profile photo" : "Add profile photo"}
                        onClick={handlePhotoClick}
                        sx={{
                          bgcolor: "#072e77",
                          color: "#fff",
                          width: 30,
                          height: 30,
                          boxShadow: "0px 1px 4px rgba(0,0,0,0.3)",
                          "&:hover": { bgcolor: "#051f54" },
                          "&.Mui-disabled": { bgcolor: "#B0B0B0", color: "#fff" },
                        }}
                      >
                        <CameraAltIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </Tooltip>
                )}
              </Box>
              {canEdit && (
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handlePhotoFileChange}
                />
              )}

              {(signatureUrl || isEditable) && (
                <Tooltip title={!signatureUrl && !canEdit ? EMPLOYEE_EDIT_DENIED_TOOLTIP : ""}>
                  <Box component="span" sx={{ display: "block", width: "100%" }}>
                    <Button
                      variant="outlined"
                      size="small"
                      disabled={!signatureUrl && !canEdit}
                      startIcon={
                        <img
                          data-testid="user-sign-img"
                          src={signatureIcon}
                          alt="Signature"
                          style={{ width: 19, height: 16, objectFit: "contain" }}
                        />
                      }
                      onClick={handleSignatureButtonClick}
                      sx={{
                        textTransform: "none",
                        width: "100%",
                        borderRadius: 1,
                        borderColor: "#072e77",
                        color: "#072e77",
                        fontSize: "13px",
                        fontWeight: 600,
                        "&:hover": {
                          bgcolor: "rgba(7, 46, 119, 0.04)",
                          borderColor: "#072e77",
                        },
                      }}
                    >
                      {signatureUrl ? "View Signature" : "Add Signature"}
                    </Button>
                  </Box>
                </Tooltip>
              )}
              {canEdit && (
                <input
                  ref={signatureInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleSignatureFileChange}
                />
              )}
              {documentError && (
                <Typography variant="caption" color="error" sx={{ textAlign: "center" }}>
                  {documentError}
                </Typography>
              )}
            </Stack>
          </Grid>
          <Grid item xs>
            <Grid container spacing={3} rowSpacing={2.5}>
              <Grid item xs={12}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                  <Typography variant="h6" sx={{ fontWeight: 600, color: EMPLOYEE_VIEW_VALUE_COLOR }}>
                    {displayName}
                  </Typography>
                  <Chip
                    label="E"
                    size="small"
                    sx={{
                      height: 24,
                      borderRadius: 1,
                      bgcolor: "rgba(255, 145, 0, 0.2)",
                      color: EMPLOYEE_VIEW_VALUE_COLOR,
                      fontWeight: 500,
                    }}
                  />
                </Stack>
              </Grid>
              {summaryFields.map((field) => (
                <Grid item xs={12} sm={6} md={4} key={field.label}>
                  <EmployeeViewDetailItem label={field.label} value={field.value} />
                </Grid>
              ))}
            </Grid>
          </Grid>
        </Grid>
      </Paper>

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
          {previewDoc?.url && (
            <Box
              component="img"
              src={previewDoc.url}
              alt={previewDoc.title}
              sx={{ maxWidth: "100%", maxHeight: "65vh", objectFit: "contain", borderRadius: "6px" }}
            />
          )}
        </DialogContent>
        {canEdit && (previewDoc?.type === "SIGNATURE" || previewDoc?.type === "PHOTO") && (
          <DialogActions sx={{ px: 2, py: 1.5, justifyContent: "space-between" }}>
            <Button
              variant="outlined"
              color="error"
              startIcon={<DeleteOutlineIcon />}
              onClick={previewDoc.type === "PHOTO" ? handleDeletePhoto : handleDeleteSignature}
              sx={{ textTransform: "none", fontWeight: 600, borderRadius: "4px", px: 2 }}
            >
              Delete
            </Button>
            <Stack direction="row" spacing={1.5}>
              <Button
                variant="outlined"
                onClick={() => {
                  setPreviewDoc(null);
                  if (previewDoc.type === "PHOTO") {
                    photoInputRef.current?.click();
                  } else {
                    signatureInputRef.current?.click();
                  }
                }}
                sx={navyOutlinedButtonSx}
              >
                Change
              </Button>
              <Button variant="outlined" onClick={() => setPreviewDoc(null)} sx={navyOutlinedButtonSx}>
                Close
              </Button>
            </Stack>
          </DialogActions>
        )}
      </Dialog>
    </>
  );
};

export default EmployeeViewHeaderSection;

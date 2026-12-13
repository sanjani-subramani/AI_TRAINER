import { useEffect, useMemo, useState } from "react";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CloseIcon from "@mui/icons-material/Close";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import DeleteIcon from "@mui/icons-material/Delete";
import {
  Box,
  Button,
  IconButton,
  LinearProgress,
  Radio,
  Stack,
  Typography,
} from "@mui/material";
import fulladhaar from "../../../assets/images/aadhaar/fulladhaar.png";
import backsideadhar from "../../../assets/images/aadhaar/backadhar.png";
import aadharfromview from "../../../assets/images/aadhaar/firsthalfadhar.png";
import { Modal } from "../../../components/ui/Modal";
import { aadhaarService } from "../../../services/aadhaar/aadhaarService";
import { combineFrontBackImages, fileToBase64 } from "./aadhaarImageHelpers";

export const AADHAAR_TYPE = {
  FULL: "FULL",
  PVC: "PVC",
};

export const MAX_AADHAAR_FILE_SIZE_MB = 10;
export const MAX_AADHAAR_FILE_SIZE_BYTES = MAX_AADHAAR_FILE_SIZE_MB * 1024 * 1024;

const STEP = {
  SELECT: "select",
  UPLOAD: "upload",
  VERIFYING: "verifying",
};

const cardSx = (isSelected) => ({
  flex: "0 1 260px",
  minWidth: 0,
  maxWidth: 260,
  width: "100%",
  height: 300,
  boxSizing: "border-box",
  border: isSelected ? "2px solid" : "1px solid",
  borderColor: isSelected ? "brand.main" : "grey.300",
  borderRadius: "8px",
  p: { xs: 1.5, sm: 2 },
  cursor: "pointer",
});

const uploadBoxSx = {
  border: "1px dashed",
  borderColor: "grey.400",
  borderRadius: "8px",
  p: 3,
  textAlign: "center",
  cursor: "pointer",
  bgcolor: "grey.50",
};

const previewBoxSx = {
  border: "1px solid",
  borderColor: "grey.200",
  borderRadius: "8px",
  p: 1.5,
  position: "relative",
};

const proceedButtonSx = (isEnabled) => ({
  mt: 2,
  borderRadius: "30px",
  bgcolor: isEnabled ? "brand.main" : "grey.300",
  color: isEnabled ? "common.white" : "grey.500",
  boxShadow: "none",
  "&:hover": {
    bgcolor: isEnabled ? "brand.main" : "grey.300",
    boxShadow: "none",
  },
  "&.Mui-disabled": {
    bgcolor: "grey.300",
    color: "grey.500",
  },
});

const FilePreview = ({ alt, previewUrl, onRemove }) => (
  <Box sx={previewBoxSx}>
    <img
      src={previewUrl}
      alt={alt}
      style={{ maxWidth: "100%", maxHeight: 160, display: "block", margin: "0 auto" }}
    />
    <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}>
      <IconButton size="small" onClick={onRemove} aria-label={`Remove ${alt}`}>
        <DeleteIcon fontSize="small" />
      </IconButton>
      <Typography
        variant="body2"
        color="primary"
        sx={{ cursor: "pointer" }}
        onClick={() => window.open(previewUrl, "_blank")}
      >
        Click to view
      </Typography>
    </Stack>
  </Box>
);

const UploadDropzone = ({ inputId, label, onFileSelect, iconSize = 32 }) => (
  <label htmlFor={inputId}>
    <Box sx={uploadBoxSx}>
      <CloudUploadIcon sx={{ color: "primary.main", fontSize: iconSize }} />
      <Typography variant="body2" sx={{ mt: 1 }}>
        {label}
      </Typography>
    </Box>
    <input
      id={inputId}
      type="file"
      hidden
      accept="image/jpeg,image/jpg,image/png,application/pdf"
      onChange={onFileSelect}
    />
  </label>
);

export const SelectAadhaarTypeSection = ({
  open,
  onClose,
  onSkip,
  onVerified,
  phoneNumber,
}) => {
  const [step, setStep] = useState(STEP.SELECT);
  const [aadhaarType, setAadhaarType] = useState(null);
  const [fullFile, setFullFile] = useState(null);
  const [frontFile, setFrontFile] = useState(null);
  const [backFile, setBackFile] = useState(null);
  const [verifyError, setVerifyError] = useState("");

  const resetState = () => {
    setStep(STEP.SELECT);
    setAadhaarType(null);
    setFullFile(null);
    setFrontFile(null);
    setBackFile(null);
    setVerifyError("");
  };

  useEffect(() => {
    if (open) {
      resetState();
    }
  }, [open]);

  const fullPreviewUrl = useMemo(
    () => (fullFile ? URL.createObjectURL(fullFile) : null),
    [fullFile],
  );
  const frontPreviewUrl = useMemo(
    () => (frontFile ? URL.createObjectURL(frontFile) : null),
    [frontFile],
  );
  const backPreviewUrl = useMemo(
    () => (backFile ? URL.createObjectURL(backFile) : null),
    [backFile],
  );

  useEffect(
    () => () => {
      if (fullPreviewUrl) {
        URL.revokeObjectURL(fullPreviewUrl);
      }
    },
    [fullPreviewUrl],
  );
  useEffect(
    () => () => {
      if (frontPreviewUrl) {
        URL.revokeObjectURL(frontPreviewUrl);
      }
    },
    [frontPreviewUrl],
  );
  useEffect(
    () => () => {
      if (backPreviewUrl) {
        URL.revokeObjectURL(backPreviewUrl);
      }
    },
    [backPreviewUrl],
  );

  const handleResetAndClose = () => {
    resetState();
    onClose?.();
  };

  const handleFileSelect = (event, which) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (file.size > MAX_AADHAAR_FILE_SIZE_BYTES) {
      setVerifyError(
        `File "${file.name}" exceeds the maximum allowed size of ${MAX_AADHAAR_FILE_SIZE_MB}MB. Please choose a smaller file.`
      );
      event.target.value = "";
      return;
    }

    setVerifyError("");
    if (which === "full") {
      setFullFile(file);
    } else if (which === "front") {
      setFrontFile(file);
    } else if (which === "back") {
      setBackFile(file);
    }
    event.target.value = "";
  };

  const canProceedUpload =
    aadhaarType === AADHAAR_TYPE.FULL ? Boolean(fullFile) : Boolean(frontFile && backFile);

  const handleProceedFromUpload = async () => {
    setStep(STEP.VERIFYING);
    setVerifyError("");

    try {
      let photoFileForPreview;

      if (aadhaarType === AADHAAR_TYPE.FULL) {
        photoFileForPreview = fullFile;
      } else {
        photoFileForPreview = await combineFrontBackImages(frontFile, backFile);
      }

      const ocrMetadata = await aadhaarService.extractAadhaarMetadata(photoFileForPreview, {
        phoneNumber,
      });
      const aadhaarPhoto = await fileToBase64(photoFileForPreview);
      const aadhaarFileName =
        photoFileForPreview?.name ||
        (aadhaarType === AADHAAR_TYPE.FULL ? "aadhaar.jpg" : "aadhaar-combined.jpg");

      onVerified?.({
        aadhaarType,
        ocrMetadata,
        aadhaarPhoto,
        aadhaarFileName,
      });
      resetState();
      onClose?.();
    } catch (error) {
      setVerifyError(error?.message || "Failed to verify Aadhaar. Please try again.");
      setStep(STEP.UPLOAD);
    }
  };

  const isVerifying = step === STEP.VERIFYING;

  return (
    <Modal
      open={open}
      onClose={isVerifying ? undefined : handleResetAndClose}
      disableEscapeKeyDown={isVerifying}
      fullWidth={false}
      maxWidth={false}
      PaperProps={{
        sx: {
          width: { xs: "calc(100% - 24px)", sm: 520, md: 600 },
          maxWidth: "calc(100% - 24px)",
          maxHeight: "90vh",
          m: { xs: 1.5, sm: 2 },
          borderRadius: "12px",
          overflow: "hidden",
        },
      }}
    >
      <Box sx={{ p: { xs: 2, sm: 3 }, overflowY: "auto", maxHeight: "90vh" }}>
        {step === STEP.SELECT && (
          <>
            <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start">
              <Box sx={{ flex: 1, minWidth: 0, pr: 1 }}>
                <Typography variant="h6" fontWeight={600}>
                  Select the type of Aadhaar you have
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  We&apos;ll fetch the member details and validate automatically from UIDAI based
                  on the format you select.
                </Typography>
              </Box>
              <IconButton size="small" onClick={handleResetAndClose} aria-label="Close" sx={{ flexShrink: 0 }}>
                <CloseIcon />
              </IconButton>
            </Stack>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              alignItems="stretch"
              justifyContent="center"
              sx={{ mt: 3 }}
            >
              <Box
                onClick={() => setAadhaarType(AADHAAR_TYPE.FULL)}
                sx={cardSx(aadhaarType === AADHAAR_TYPE.FULL)}
              >
                <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start">
                  <Typography variant="subtitle2" fontWeight={600} color="primary.main" sx={{ pr: 1 }}>
                    I have the full-size Aadhaar card
                  </Typography>
                  <Radio
                    checked={aadhaarType === AADHAAR_TYPE.FULL}
                    size="small"
                    onChange={() => setAadhaarType(AADHAAR_TYPE.FULL)}
                    sx={{
                      p: 0,
                      flexShrink: 0,
                      color: "grey.500",
                      "&.Mui-checked": { color: "brand.main" },
                    }}
                  />
                </Stack>
                <Box sx={{ mt: 1.5, textAlign: "center" }}>
                  <img
                    src={fulladhaar}
                    alt="Full-size Aadhaar sample"
                    style={{ width: "100%", maxWidth: "100%", maxHeight: 160, objectFit: "contain", borderRadius: 4 }}
                  />
                </Box>
              </Box>

              <Box
                onClick={() => setAadhaarType(AADHAAR_TYPE.PVC)}
                sx={cardSx(aadhaarType === AADHAAR_TYPE.PVC)}
              >
                <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start">
                  <Typography variant="subtitle2" fontWeight={600} color="primary.main" sx={{ pr: 1 }}>
                    I have small Aadhaar card / PVC card
                  </Typography>
                  <Radio
                    checked={aadhaarType === AADHAAR_TYPE.PVC}
                    size="small"
                    onChange={() => setAadhaarType(AADHAAR_TYPE.PVC)}
                    sx={{
                      p: 0,
                      flexShrink: 0,
                      color: "grey.500",
                      "&.Mui-checked": { color: "brand.main" },
                    }}
                  />
                </Stack>
                <Stack spacing={1} alignItems="center" sx={{ mt: 1.5 }}>
                  <Box sx={{ textAlign: "center" }}>
                    <Typography variant="caption" color="text.secondary">
                      Front
                    </Typography>
                    <img
                      src={aadharfromview}
                      alt="PVC Aadhaar front sample"
                      style={{ width: "auto", maxWidth: "100%", maxHeight: 70, objectFit: "contain", display: "block", margin: "0 auto", borderRadius: 4 }}
                    />
                  </Box>
                  <Box sx={{ textAlign: "center" }}>
                    <Typography variant="caption" color="text.secondary">
                      Back
                    </Typography>
                    <img
                      src={backsideadhar}
                      alt="PVC Aadhaar back sample"
                      style={{ width: "auto", maxWidth: "100%", maxHeight: 70, objectFit: "contain", display: "block", margin: "0 auto", borderRadius: 4 }}
                    />
                  </Box>
                </Stack>
              </Box>
            </Stack>

            <Box sx={{ mt: 2, p: 1.5, bgcolor: "#f5f7fa", borderRadius: "6px" }}>
              <Typography variant="caption" color="text.secondary">
                Choose <b>full-size</b> if your Aadhaar is a single A4 printout, or{" "}
                <b>small/PVC</b> if it&apos;s a credit-card-sized laminated card with separate
                front and back.
              </Typography>
            </Box>

            <Button
              fullWidth
              variant="contained"
              disabled={!aadhaarType}
              onClick={() => setStep(STEP.UPLOAD)}
              endIcon={<ArrowForwardIcon />}
              sx={proceedButtonSx(Boolean(aadhaarType))}
            >
              Proceed
            </Button>

            <Typography
              variant="subtitle2"
              fontWeight={600}
              align="center"
              color="primary.main"
              onClick={onSkip}
              sx={{
                mt: 1.5,
                cursor: "pointer",
                userSelect: "none",
                "&:hover": { textDecoration: "underline" },
              }}
            >
              Skip for now
            </Typography>
          </>
        )}

        {step === STEP.UPLOAD && (
          <>
            <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="flex-start">
              <Box sx={{ flex: 1, minWidth: 0, pr: 1 }}>
                <Typography variant="h6" fontWeight={600}>
                  Upload your Aadhaar
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Upload a clear scan or photo of your{" "}
                  {aadhaarType === AADHAAR_TYPE.FULL ? "full-size" : "small/PVC"} Aadhaar card.
                </Typography>
              </Box>
              <IconButton size="small" onClick={handleResetAndClose} aria-label="Close" sx={{ flexShrink: 0 }}>
                <CloseIcon />
              </IconButton>
            </Stack>

            {aadhaarType === AADHAAR_TYPE.FULL ? (
              <Box sx={{ mt: 2 }}>
                {!fullFile ? (
                  <UploadDropzone
                    inputId="full-aadhaar-upload"
                    label="Upload Aadhaar Document"
                    onFileSelect={(event) => handleFileSelect(event, "full")}
                  />
                ) : (
                  <FilePreview
                    alt="Aadhaar preview"
                    previewUrl={fullPreviewUrl}
                    onRemove={() => setFullFile(null)}
                  />
                )}
              </Box>
            ) : (
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mt: 2 }} alignItems="stretch">
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  {!frontFile ? (
                    <UploadDropzone
                      inputId="front-aadhaar-upload"
                      label="Upload Front Aadhar"
                      iconSize={28}
                      onFileSelect={(event) => handleFileSelect(event, "front")}
                    />
                  ) : (
                    <FilePreview
                      alt="Front preview"
                      previewUrl={frontPreviewUrl}
                      onRemove={() => setFrontFile(null)}
                    />
                  )}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  {!backFile ? (
                    <UploadDropzone
                      inputId="back-aadhaar-upload"
                      label="Upload Back Aadhar"
                      iconSize={28}
                      onFileSelect={(event) => handleFileSelect(event, "back")}
                    />
                  ) : (
                    <FilePreview
                      alt="Back preview"
                      previewUrl={backPreviewUrl}
                      onRemove={() => setBackFile(null)}
                    />
                  )}
                </Box>
              </Stack>
            )}

            <Box sx={{ mt: 2, p: 1.5, bgcolor: "background.default", borderRadius: "6px" }}>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                Sample of the Aadhaar
              </Typography>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                alignItems={{ xs: "flex-start", sm: "flex-start" }}
              >
                {aadhaarType === AADHAAR_TYPE.FULL ? (
                  <img
                    src={fulladhaar}
                    alt="Aadhaar sample thumbnail"
                    style={{ width: 60, height: "auto", border: "1px solid #ddd", borderRadius: 4 }}
                  />
                ) : (
                  <Stack spacing={0.5}>
                    <Box>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        Front
                      </Typography>
                      <img
                        src={aadharfromview}
                        alt="Aadhaar front sample thumbnail"
                        style={{ width: 60, height: "auto", border: "1px solid #ddd", borderRadius: 4 }}
                      />
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        Back
                      </Typography>
                      <img
                        src={backsideadhar}
                        alt="Aadhaar back sample thumbnail"
                        style={{ width: 60, height: "auto", border: "1px solid #ddd", borderRadius: 4 }}
                      />
                    </Box>
                  </Stack>
                )}
                <Stack spacing={0.5}>
                  <Typography variant="caption" color="text.secondary">
                    ✓ Aadhaar photo should be full size
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    ✓ Aadhaar photo is clear and readable
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    ✓ Aadhaar number is visible
                  </Typography>
                  {aadhaarType === AADHAAR_TYPE.PVC && (
                    <Typography variant="caption" color="text.secondary">
                      ✓ Front and back sides are uploaded
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary">
                    ✓ File is in JPG, JPEG, PNG or PDF format (Max 10MB)
                  </Typography>
                </Stack>
              </Stack>
            </Box>

            <Box sx={{ mt: 2, p: 1.5, bgcolor: "background.default", borderRadius: "6px" }}>
              <Stack spacing={0.5}>
                <Typography variant="caption" color="text.secondary">
                  ✓ By clicking Proceed, I agree to securely fetch my Aadhaar details from UIDI
                  for identity verification by KCPL Technologies.
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  ✓ I understand that my Aadhaar details shall not be used or stored for any other
                  purpose.
                </Typography>
              </Stack>
            </Box>

            {verifyError ? (
              <Typography variant="body2" color="error" sx={{ mt: 1 }}>
                {verifyError}
              </Typography>
            ) : null}

            <Button
              fullWidth
              variant="contained"
              disabled={!canProceedUpload}
              onClick={handleProceedFromUpload}
              endIcon={<ArrowForwardIcon />}
              sx={proceedButtonSx(canProceedUpload)}
            >
              Proceed
            </Button>
          </>
        )}

        {step === STEP.VERIFYING && (
          <Box sx={{ textAlign: "center", py: 3 }}>
            <Box
              sx={{
                width: 64,
                height: 64,
                margin: "0 auto",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: "brand.main",
              }}
            >
              <Typography sx={{ fontSize: 28 }}>🔍</Typography>
            </Box>
            <Typography variant="subtitle1" fontWeight={600} sx={{ mt: 2 }} color="brand.main">
              Your Aadhaar details are being verified through UIDAI.
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Please wait we are getting the information
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 2 }}>
              Verifying...
            </Typography>
            <LinearProgress
              sx={{
                mt: 1,
                height: 4,
                borderRadius: 2,
                bgcolor: "grey.200",
                "& .MuiLinearProgress-bar": { bgcolor: "brand.main" },
              }}
            />
          </Box>
        )}
      </Box>
    </Modal>
  );
};

export default SelectAadhaarTypeSection;

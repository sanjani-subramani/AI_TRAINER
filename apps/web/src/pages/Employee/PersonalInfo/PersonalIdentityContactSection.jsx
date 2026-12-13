import FileUploadIcon from "@mui/icons-material/FileUpload";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import {
  Box,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { entryFieldSx, fieldCellSx, iconUploadButtonSx } from "./entryFieldStyles";
import UploadFileButton from "./UploadFileButton";

const ALPHA_SPACE_REGEX = /^[a-zA-Z\s]+$/;

const blockNonAlphaSpaceKey = (event) => {
  if (event.key.length === 1 && !ALPHA_SPACE_REGEX.test(event.key)) {
    event.preventDefault();
  }
};

const formatMobileNumber = (phoneNumber) => {
  if (!phoneNumber) {
    return "+91 9000000000";
  }

  const digits = String(phoneNumber).replace(/\D/g, "").slice(-10);
  return digits ? `+91 ${digits}` : "+91 9000000000";
};

const normalizeError = (err) => {
  if (!err) return { isError: false, message: undefined };
  if (typeof err === "object") return { isError: Boolean(err.isError), message: err.message || undefined };
  return { isError: true, message: err };
};

export default function PersonalIdentityContactSection({
  phoneNumber = "",
  ocr = {},
  aadhaarNumber,
  onAadhaarNumberChange,
  aadhaarError = "",
  title: titleProp,
  onTitleChange,
  titleError = null,
  name: nameProp,
  onNameChange,
  nameError = null,
  relationPrefix: relationPrefixProp,
  onRelationPrefixChange,
  relationPrefixError = null,
  relationName: relationNameProp,
  onRelationNameChange,
  relationNameError = null,
  onAadhaarFileSelect,
  onAadhaarFileDelete,
  onUploadError,
  aadhaarFileError = null,
  aadhaarFileName = "",
  aadhaarPreviewUrl = "",
  aadhaarMimeType = "",
}) {
  const [localTitle, setLocalTitle] = useState(ocr.title || "");
  const [localRelationPrefix, setLocalRelationPrefix] = useState(ocr.relationPrefix || "");
  const isAadhaarControlled = typeof onAadhaarNumberChange === "function";
  const resolvedAadhaarNumber = isAadhaarControlled
    ? aadhaarNumber ?? ""
    : ocr.aadhaarNumber || "";

  const isTitleControlled = typeof onTitleChange === "function";
  const title = isTitleControlled ? titleProp ?? "" : localTitle;
  const isRelationPrefixControlled = typeof onRelationPrefixChange === "function";
  const relationPrefix = isRelationPrefixControlled ? relationPrefixProp ?? "" : localRelationPrefix;
  const isNameControlled = typeof onNameChange === "function";
  const resolvedName = isNameControlled ? nameProp ?? "" : ocr.name || "";
  const isRelationNameControlled = typeof onRelationNameChange === "function";
  const resolvedRelationName = isRelationNameControlled
    ? relationNameProp ?? ""
    : ocr.relationName || "";

  return (
    <>
      <Box sx={fieldCellSx}>
        <TextField
          fullWidth
          label="Mobile number"
          value={formatMobileNumber(phoneNumber)}
          InputProps={{ readOnly: true }}
          InputLabelProps={{ shrink: true }}
          sx={entryFieldSx}
        />
      </Box>
      <Box sx={{ ...fieldCellSx, display: "flex", alignItems: "flex-start" }}>
        <Box sx={{ flex: "1 1 auto", minWidth: 0, maxWidth: 320, mr: "10px" }}>
          <TextField
            fullWidth
            label="Aadhar Card No"
            {...(isAadhaarControlled
              ? {
                  value: resolvedAadhaarNumber,
                  onChange: (event) =>
                    onAadhaarNumberChange(event.target.value.replace(/\D/g, "").slice(0, 12)),
                }
              : { defaultValue: resolvedAadhaarNumber })}
            error={normalizeError(aadhaarError).isError}
            helperText={normalizeError(aadhaarError).message}
            InputLabelProps={resolvedAadhaarNumber ? { shrink: true } : undefined}
            inputProps={{ maxLength: 12, inputMode: "numeric", "data-id": "aadhaar-number-input" }}
            sx={entryFieldSx}
          />
        </Box>
        <Box sx={{ flex: "0 0 auto", display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          <UploadFileButton
            aria-label={aadhaarFileName ? `Aadhaar file uploaded: ${aadhaarFileName}` : "Upload"}
            title={aadhaarFileName || undefined}
            onFileSelect={onAadhaarFileSelect}
            onFileDelete={onAadhaarFileDelete}
            onError={onUploadError}
            fileName={aadhaarFileName}
            previewUrl={aadhaarPreviewUrl}
            mimeType={aadhaarMimeType}
            accept="image/*,.pdf,.doc,.docx"
            iconError={normalizeError(aadhaarFileError).isError}
            sx={iconUploadButtonSx}
          >
            <FileUploadIcon />
          </UploadFileButton>
          {normalizeError(aadhaarFileError).message ? (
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
              {normalizeError(aadhaarFileError).message}
            </Typography>
          ) : null}
        </Box>
      </Box>
      <Box sx={{ ...fieldCellSx, display: "flex" }}>
        <TextField
          select
          label="Mr"
          value={title}
          onChange={(event) =>
            isTitleControlled ? onTitleChange(event.target.value) : setLocalTitle(event.target.value)
          }
          error={normalizeError(titleError).isError}
          sx={{ ...entryFieldSx, flex: 2.2, minWidth: 80, mr: "10px" }}
          SelectProps={{
            IconComponent: KeyboardArrowDownIcon,
          }}
          inputProps={{ "aria-label": "Title", "data-id": "title-select" }}
        >
          <MenuItem value="Mr">Mr</MenuItem>
          <MenuItem value="Ms">Ms</MenuItem>
          <MenuItem value="Mrs">Mrs</MenuItem>
          <MenuItem value="Miss">Miss</MenuItem>
        </TextField>
        <TextField
          fullWidth
          label="Name"
          onKeyDown={blockNonAlphaSpaceKey}
          {...(isNameControlled
            ? { value: resolvedName, onChange: (event) => onNameChange(event.target.value) }
            : { defaultValue: resolvedName })}
          error={normalizeError(nameError).isError}
          helperText={normalizeError(nameError).message}
          InputLabelProps={resolvedName ? { shrink: true } : undefined}
          sx={{ ...entryFieldSx, flex: 10, minWidth: 0, maxWidth: 360 }}
        />
      </Box>
      <Box sx={{ ...fieldCellSx, display: "flex" }}>
        <TextField
          select
          label="S/o"
          value={relationPrefix}
          onChange={(event) =>
            isRelationPrefixControlled
              ? onRelationPrefixChange(event.target.value)
              : setLocalRelationPrefix(event.target.value)
          }
          error={normalizeError(relationPrefixError).isError}
          sx={{ ...entryFieldSx, flex: 2.2, minWidth: 80, mr: "10px" }}
          SelectProps={{
            IconComponent: KeyboardArrowDownIcon,
          }}
          inputProps={{ "aria-label": "Relation prefix", "data-id": "relation-prefix-select" }}
        >
          <MenuItem value="S/o">S/o</MenuItem>
          <MenuItem value="D/o">D/o</MenuItem>
          <MenuItem value="W/o">W/o</MenuItem>
          <MenuItem value="C/o">C/o</MenuItem>
        </TextField>
        <TextField
          fullWidth
          label="Name"
          onKeyDown={blockNonAlphaSpaceKey}
          {...(isRelationNameControlled
            ? { value: resolvedRelationName, onChange: (event) => onRelationNameChange(event.target.value) }
            : { defaultValue: resolvedRelationName })}
          error={normalizeError(relationNameError).isError}
          helperText={normalizeError(relationNameError).message}
          InputLabelProps={resolvedRelationName ? { shrink: true } : undefined}
          sx={{ ...entryFieldSx, flex: 10, minWidth: 0, maxWidth: 360 }}
        />
      </Box>
    </>
  );
}
